import {contourFor, pointOnContour, wrap} from './path-contour.js';

function random(seed, index) {
 let bits = Math.imul(seed ^ (index + 1), 0x9e3779b1);
 bits = Math.imul(bits ^ (bits >>> 16), 0x85ebca6b);
 return ((bits ^ (bits >>> 13)) >>> 0) / 0x100000000;
}

function presetStarts(contour, count) {
 if (contour.presets?.[count]) return contour.presets[count];
 const {shape, segments, length} = contour;
 let starts = Array.from({length:count}, (_, i) => i * length / (shape.closed ? count : count - 1));
 if (shape.closed) {
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const [x, y] of shape.points) {
   left = Math.min(left, x);
   right = Math.max(right, x);
   top = Math.min(top, y);
   bottom = Math.max(bottom, y);
  }
  const corners = [[left, top], [right, top], [right, bottom], [left, bottom]].map(([x, y]) => {
   let nearest = Infinity, distance = 0;
   for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    const size = (segments[i + 1]?.start ?? length) - segment.start;
    const dx = x - segment.x, dy = y - segment.y;
    const along = Math.max(0, Math.min(size, dx * segment.tx + dy * segment.ty));
    const gap = (dx - along * segment.tx) ** 2 + (dy - along * segment.ty) ** 2;
    if (gap < nearest) {
     nearest = gap;
     distance = segment.start + along;
    }
   }
   return wrap(distance, length);
  }).sort((a, b) => a - b);
  if (corners.every((start, i) => wrap(corners[(i + 1) % 4] - start, length) > length * 1e-6)) {
   starts = count === 4 ? corners : corners.flatMap((start, i) =>
    [start, wrap(start + wrap(corners[(i + 1) % 4] - start, length) / 2, length)]);
  }
 }
 (contour.presets ??= {})[count] = starts;
 return starts;
}

export function emitEdges(shapes, params, at, time, context, id) {
 const paths = shapes.map(contourFor).filter(Boolean);
 if (!paths.length) return [];
 const length = paths.reduce((sum, path) => sum + path.length, 0);
 const presetCount = params.distribution === 'corners' ? 4 : params.distribution === 'cornersAndSides' ? 8 : 0;
 const primary = presetCount ? paths.reduce((longest, path) => path.length > longest.length ? path : longest) : null;
 const starts = primary ? presetStarts(primary, presetCount) : null;
 const count = starts?.length ?? Math.round(params.count);
 const output = [];
 let pathIndex = 0, pathStart = 0;
 for (let i = 0; i < count; i++) {
  const distance = starts ? starts[i] : (i + random(Math.round(params.seed), i)) * length / count;
  while (!starts && pathIndex + 1 < paths.length && distance >= pathStart + paths[pathIndex].length) {
   pathStart += paths[pathIndex++].length;
  }
  const contour = primary ?? paths[pathIndex];
  const start = distance - pathStart;
  const birth = pointOnContour(contour, start);
  const instance = id + context.instance + '/particle/' + i;
  const sample = {...context, time, position: birth.position, u: birth.u,
   index: context.index * count + i, count: context.count * count, instance};
  const life = at('lifetime', sample);
  const age = wrap(time + (starts ? 0 : (i + 0.5) * life / count), life);
  const stickTime = life * at('stick', sample) / 100;
  const followSpeed = at('followSpeed', sample);
  const launchSpeed = at('launchSpeed', sample);
  const angle = at('direction', sample) * Math.PI / 200;
  const release = pointOnContour(contour, start + followSpeed * stickTime);
  const launch = release.tangent.map((component, axis) =>
   component * Math.cos(angle) + release.normal[axis] * Math.sin(angle));
  const positionAt = elapsed => elapsed <= stickTime
   ? pointOnContour(contour, start + followSpeed * elapsed).position
   : release.position.map((coordinate, axis) => coordinate + launch[axis] * launchSpeed * (elapsed - stickTime));
  const position = positionAt(age);
  const width = at('width', sample);
  const shape = {closed:false, fill:false, origin:position, width, opacity:contour.shape.opacity ?? 1,
   colour:contour.shape.colour, copy:sample.index, count:sample.count, instance, objectInstance:instance};

  if (params.mode !== 'particles') {
   const from = Math.max(0, age - at('trailLength', sample));
   const attachedEnd = Math.min(stickTime, age);
   const points = from < attachedEnd
    ? Array.from({length:17}, (_, step) => positionAt(from + (attachedEnd - from) * step / 16))
    : [positionAt(from)];
   if (age > attachedEnd) points.push(position);
   if (points.some(([x,y]) => x !== points[0][0] || y !== points[0][1])) {
    output.push({...shape, points, instance:instance + '/trail'});
   }
  }
  if (params.mode !== 'trails') {
   // A short, rounded stroke stays visible through vector and Optical rendering.
   const [x, y] = position;
   output.push({...shape, points:[[x - 0.1, y], [x + 0.1, y]], instance:instance + '/head'});
  }
 }
 return output;
}
