const contours = new WeakMap();
export const wrap = (value, length) => ((value % length) + length) % length;

export function contourFor(shape) {
 if (contours.has(shape)) return contours.get(shape);
 const segments = [];
 let length = 0, area = 0;
 const points = shape.points;
 const count = shape.closed ? points.length : points.length - 1;
 for (let i = 0; i < count; i++) {
  const [x, y] = points[i];
  const [nextX, nextY] = points[(i + 1) % points.length];
  const dx = nextX - x, dy = nextY - y;
  const size = Math.hypot(dx, dy);
  if (!size) continue;
  segments.push({x, y, tx: dx / size, ty: dy / size, start: length});
  length += size;
  area += x * nextY - nextX * y;
 }
 const contour = length ? {shape, segments, length, normalSide: shape.closed && area < 0 ? -1 : 1} : null;
 contours.set(shape, contour);
 return contour;
}

export function pointOnContour(contour, distance) {
 const {shape, length, segments, normalSide} = contour;
 const phase = wrap(distance, shape.closed ? length : length * 2);
 const backwards = !shape.closed && phase >= length;
 const at = backwards ? 2 * length - phase : phase;
 let low = 0, high = segments.length;
 while (low + 1 < high) {
  const middle = (low + high) >> 1;
  if (segments[middle].start <= at) low = middle;
  else high = middle;
 }
 const {x, y, tx, ty, start} = segments[low];
 return {
  position: [x + tx * (at - start), y + ty * (at - start)],
  tangent: backwards ? [-tx, -ty] : [tx, ty],
  normal: [ty * normalSide, -tx * normalSide],
  u: at / length,
 };
}

export function longestContour(shapes) {
 let longest = null;
 for (const shape of shapes) {
  const contour = contourFor(shape);
  if (contour && (!longest || contour.length > longest.length)) longest = contour;
 }
 return longest;
}
