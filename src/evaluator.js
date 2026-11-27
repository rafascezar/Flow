import {longestContour,pointOnContour} from './path-contour.js';
import {emitEdges} from './edge-emitter.js';
import {textPaths} from './text.js';
import {cleanStops,nativeColour} from './colour.js';
import {primitiveGeometry,parameterVisible} from './primitives.js';
import {DEFAULT_PATH,samplePaths} from './extended.js';
import {countMetric} from './performance.js';
import {ROOT_CONTEXT,fieldSample,sampleSignal,signalFunction,signalDomain,signalUses,shapeContext,pathCoordinates} from './signals.js';
import {W,H,clamp,nodeDefinition,nativeTransforms,CANVAS_PARAMS} from './node-schema.js';

export const renderTimelines=new WeakMap();

function bounds(shapes){let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;for(const shape of shapes)for(const [x,y]of shape.points){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);}return Number.isFinite(left)?[(left+right)/2,(top+bottom)/2]:[W/2,H/2];}
function transformShapes(shapes,{x=0,y=0,scale=1,rotation=0},origin=bounds(shapes)){
 const a=rotation*Math.PI/180,c=Math.cos(a),sn=Math.sin(a);
 const point=([px,py])=>{const dx=(px-origin[0])*scale,dy=(py-origin[1])*scale;return [origin[0]+dx*c-dy*sn+x,origin[1]+dx*sn+dy*c+y];};
 return shapes.map(s=>({...s,width:s.width*scale,widthScale:(s.widthScale||1)*scale,origin:point(s.origin||origin),points:s.points.map(point)}));
}
function trimShape(s,start,end,offset){
 let span=(end-start)/100;if(span<0)span+=1;if(Math.abs(end-start)>=100)span=1;if(span<.00001)return {...s,points:[],closed:false};
 if(span>=.99999)return s;
 const pts=s.closed?[...s.points,s.points[0]]:s.points,dist=[0];for(let i=1;i<pts.length;i++)dist.push(dist.at(-1)+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));const len=dist.at(-1)||1;
 const at=t=>{const d=((t%1+1)%1)*len;let j=1;while(j<dist.length-1&&dist[j]<d)j++;const f=(d-dist[j-1])/(dist[j]-dist[j-1]||1);return [pts[j-1][0]+(pts[j][0]-pts[j-1][0])*f,pts[j-1][1]+(pts[j][1]-pts[j-1][1])*f];};
 const n=Math.max(12,Math.ceil(s.points.length*span));return {...s,points:Array.from({length:n+1},(_,i)=>at(start/100+offset/360+span*i/n)),closed:false};
}
function resampleShape(shape,spacing){
 if(shape.points.length<2)return shape;const points=shape.closed?[...shape.points,shape.points[0]]:shape.points,dist=[0];
 for(let i=1;i<points.length;i++)dist.push(dist.at(-1)+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
 const length=dist.at(-1),segments=Math.max(2,Math.ceil(length/spacing));if(segments>4096)throw new Error('Resample limit: increase Point spacing (4096 points per path).');
 let j=1;const result=Array.from({length:segments+(shape.closed?0:1)},(_,i)=>{const d=i/segments*length;while(j<dist.length-1&&dist[j]<d)j++;const a=points[j-1],b=points[j],t=(d-dist[j-1])/(dist[j]-dist[j-1]||1);return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];});return {...shape,points:result};
}
export const fieldAt=fieldSample;
const parameterLayouts = new WeakMap();

function parameterLayout(definition) {
 let layout = parameterLayouts.get(definition);
 if (!layout) {
  const fields = Object.entries(definition.params);
  const defaults = Object.fromEntries(fields.map(([key, field]) => [key, field.value]));
  layout = {fields, defaults};
  parameterLayouts.set(definition, layout);
 }
 return layout;
}

export function createEvaluator(){
 const entries=new Map(),groupEngines=new Map();let previousNodes,previousEdges,map,inputs,contextual;
 return {evaluate(graph,target=graph.preview,time=0,options=typeof graph.evaluationOptions==='function'?graph.evaluationOptions(time):graph.evaluationOptions||{}){
  if(graph.nodes!==previousNodes||graph.edges!==previousEdges){
   previousNodes=graph.nodes;previousEdges=graph.edges;map=new Map(graph.nodes.map(n=>[n.id,n]));inputs=new Map();
   for(const e of graph.edges){if(!inputs.has(e.target))inputs.set(e.target,new Map());inputs.get(e.target).set(e.targetHandle,e);}
   for(const [key,entry]of entries)if(!map.has(entry.nodeId))entries.delete(key);
   const valueContexts=new Map(),valueContext=(id,seen=new Set())=>{if(valueContexts.has(id))return valueContexts.get(id);if(seen.has(id))return false;seen.add(id);const n=map.get(id),kind=n?.data.kind;const v=['radial','linear','box','shapeField'].includes(kind)||['noise','random','wave'].includes(kind)&&n.data.params.domain!=='uniform'||[...(inputs.get(id)?.values()||[])].some(e=>valueContext(e.source,new Set(seen)));valueContexts.set(id,v);return v;};
   contextual=new Map();const walk=(id,seen=new Set())=>{
    if(contextual.has(id))return contextual.get(id);if(seen.has(id))return false;seen.add(id);
    const node=map.get(id),d=nodeDefinition(node);if(!d||d.out!=='shape')return false;
    const edges=[...(inputs.get(id)?.values()||[])],result=node.data.kind==='group'||edges.some(e=>(e.targetHandle.startsWith('param:')||e.targetHandle==='value')&&valueContext(e.source)||nodeDefinition(map.get(e.source))?.out==='shape'&&walk(e.source,new Set(seen)));
    contextual.set(id,result);return result;
   };for(const id of map.keys())walk(id);
  }
  return evaluateGraph(graph,target,time,{entries,map,inputs,contextual,groupEngines,options});
 }};
}
export function evaluate(graph,target=graph.preview,time=0,options=typeof graph.evaluationOptions==='function'?graph.evaluationOptions(time):graph.evaluationOptions||{}){return createEvaluator().evaluate(graph,target,time,options);}
function evaluateGraph(graph,target,time,{entries,map,inputs,contextual,groupEngines,options}){
 const cache=new Map(),local=new Map(),visiting=new Set(),animated=new Map(),root={...ROOT_CONTEXT,...options.context,time},namespace=options.namespace||'',rootGraph=options.rootGraph||graph,rootTarget=options.rootTarget||target,external=options.external||{};
 const get=(id,context=root)=>{
  const key=contextual.get(id)?id+'@'+context.instance+':'+context.index+':'+context.count+':'+context.position.join(','):id;
  if(local.has(key))return local.get(key);const node=map.get(id);if(!node)throw new Error('Select a node to preview.');if(visiting.has(id))throw new Error('Cycle detected.');visiting.add(id);
  const d = nodeDefinition(node);
  const {fields, defaults} = parameterLayout(d);
  const params = {...defaults, ...node.data.params};
  const bindings = {};
  const nodeInputs = inputs.get(id);
  const edgeAt = handle => nodeInputs?.get(handle);
  const read=(h,required=false,ctx=context)=>{const e=edgeAt(h);if(!e){if(required)throw new Error(`${node.data.label}: ${h} input required.`);return null;}return get(e.source,ctx);};
  const finish=out=>{visiting.delete(id);local.set(key,out);cache.set(id,out);return out;};
  if(node.data.bypassed){
   const passthrough=d.bypass||(d.out==='effects'?'effects':null);let out=passthrough?read(passthrough):null;
   if(d.out==='signal'&&d.bypass&&(!out||out.type==='field')){const source=out;out={type:'signal',op:'math',params:{operation:'add',a:params.a??0,b:0},bindings:{},limits:{},inputs:source?{a:source}:{},domain:source?signalDomain(source):'uniform',animated:!!source?.animated};out.value=sampleSignal(out,context);}
   if(!out&&d.out==='shape')out={type:'shape',shapes:[]};
   if(!out&&d.out==='image')out={type:'image',background:params.background||'#111319',layers:[]};
   if(!out&&d.out==='effects')out={type:'effects',items:[]};
   animated.set(id,!!(passthrough&&animated.get(edgeAt(passthrough)?.source)));return finish(out);
  }
  for (const [key, field] of fields) {
   const edge = edgeAt('param:' + key);
   if (!edge || (node.data.kind === 'shapes' && !parameterVisible(field, params))) continue;
   const source = get(edge.source);
   if (source) {
    bindings[key] = source;
    params[key] = clamp(sampleSignal(source, context), field.min, field.max);
   }
  }
  for(const p of d.inputs)if(p.required&&!edgeAt(p.id))throw new Error(`${node.data.label}: ${p.label || p.id} input required.`);
  const dependencyValues=[...(node.data.kind==='inlet'?[external[node.data.inputId]]:[]),...d.inputs.map(port=>read(port.id,port.required)),...Object.values(bindings)];
  const p=params,kind=node.data.kind;
  const changesWithTime=kind==='edgeEmitter'||(kind==='followContour'&&(p.speed!==0||bindings.speed||bindings.position))||(kind==='lfo'&&!edgeAt('time')&&p.frequency!==0&&p.amplitude!==0)||(kind==='time'&&p.speed!==0)||(['noise','wave'].includes(kind)&&!edgeAt('time')&&p.speed!==0&&p.min!==p.max)||(kind==='deform'&&p.speed!==0&&p.amount!==0)||kind==='fluid'||(kind==='lightFan'&&(p.speed!==0||p.horizonSpeed!==0))||(kind==='contourPulse'&&p.frequency!==0)||(kind==='venetian'&&(p.speed!==0||p.timeDisplacement!==0));
  const isAnimated=changesWithTime||(kind==='optical'&&p.speed!==0)||[...(inputs.get(id)?.values()||[])].some(e=>animated.get(e.source));animated.set(id,isAnimated);
  const previous=entries.get(key);
  if(previous&&previous.data===node.data&&(!changesWithTime||previous.time===time)&&!(kind==='group'&&previous.animated&&previous.time!==time)&&dependencyValues.length===previous.dependencies.length&&dependencyValues.every((v,i)=>v===previous.dependencies[i])){countMetric('cache hits');if(kind==='group')animated.set(id,previous.animated||isAnimated);return finish(previous.value);}
  const samplers=Object.fromEntries(Object.entries(bindings).map(([k,v])=>[k,signalFunction(v)]));
  const at=(key,ctx)=>samplers[key]?clamp(samplers[key](ctx),d.params[key].min,d.params[key].max):params[key];
  countMetric('computed nodes');let out;
  if(kind==='shapes'){const shape=primitiveGeometry(p,(key,position,u)=>at(key,{...context,position,u}));out={type:'shape',shapes:[{...shape,copy:context.index,count:context.count,instance:context.instance,objectInstance:namespace+id+context.instance,fillColour:read('fillColour')||nativeColour(p,'fill'),strokeColour:read('strokeColour')||nativeColour(p,'stroke'),colour:(shape.fill?read('fillColour'):read('strokeColour'))||nativeColour(p,shape.fill?'fill':'stroke')}]};}
  else if(kind==='inlet'){out=external[node.data.inputId];if(!out)throw new Error(`${node.data.label}: connect its group input.`);}
  else if(kind==='group'){
   let engine=groupEngines.get(node.data);if(!engine){engine=createEvaluator();groupEngines.set(node.data,engine);if(groupEngines.size>80)groupEngines.delete(groupEngines.keys().next().value);}
   const values=Object.fromEntries(d.inputs.map(port=>[port.id,read(port.id,port.required)]));for(const exposed of node.data.exposed||[])values['param:'+exposed.key]=bindings[exposed.key]||{type:'signal',value:p[exposed.key],domain:'uniform'};
   const result=engine.evaluate(node.data.graph,node.data.outputId,time,{context,external:values,rootGraph,rootTarget,namespace:namespace+id+'/'});if(result.error)throw new Error(node.data.label+': '+result.error);out=result.value;animated.set(id,result.animated||isAnimated);
  }else if(kind==='text'){const {paths}=textPaths(p);out={type:'shape',shapes:transformShapes(samplePaths(paths).map((s,j)=>({...s,fill:p.fillMode==='filled',width:p.fillMode==='outline'?p.strokeWidth:0,fillColour:read('fillColour')||nativeColour(p,'fill'),strokeColour:read('strokeColour')||nativeColour(p,'stroke'),colour:read(p.fillMode==='filled'?'fillColour':'strokeColour')||nativeColour(p,p.fillMode==='filled'?'fill':'stroke'),copy:context.index,count:context.count,instance:namespace+id+'/glyph/'+s.glyph+'/contour/'+j,objectInstance:namespace+id+'/glyph/'+s.glyph})),p,[0,0])};
 }else if(kind==='path'||kind==='svg')out={type:'shape',shapes:transformShapes(samplePaths(node.data.paths||DEFAULT_PATH).map(s=>({...s,...(kind==='path'?{fill:p.fillMode==='original'?s.fill:p.fillMode==='filled'&&s.closed,width:p.fillMode==='original'?s.width:p.fillMode==='outline'||!s.closed?p.strokeWidth:0,fillColour:read('fillColour')||nativeColour(p,'fill'),strokeColour:read('strokeColour')||nativeColour(p,'stroke'),colour:read((p.fillMode==='original'?s.fill:p.fillMode==='filled'&&s.closed)?'fillColour':'strokeColour')||nativeColour(p,(p.fillMode==='original'?s.fill:p.fillMode==='filled'&&s.closed)?'fill':'stroke')}:{}),objectInstance:namespace+id+context.instance})),p,node.data.pathOrigin)};
  else if(kind==='lightFan')out={type:'image',background:p.background,layers:[{id:namespace+id,kind,params:Object.fromEntries(Object.keys(p).map(k=>[k,at(k,context)])),palette:read('palette')||nativeColour({mode:'linear',stops:[{colour:'#e5f6ff',position:0},{colour:'#1363ff',position:.3},{colour:'#010619',position:1}]}),backgroundImage:read('background'),opacity:read('palette')?.opacity??1}]};
  else if(kind==='bitmap')out={type:'image',background:'#070b22',layers:[{kind:'bitmap',id:namespace+id,image:node.data.image,aspect:node.data.aspect||1,params:p,bindings,opacity:1}]};
  else if(kind==='glass')out={type:'material',kind,params:p,bindings,mask:read('mask')};
  else if(d.out==='effects')out={type:'effects',items:[...(read('effects')?.items||[]),{kind,id:namespace+id,params:p,bindings,mask:read('mask'),time:read('time')}]};
  else if(kind==='box')out={type:'field',kind,x:W*p.x/100,y:H*p.y/100,rx:H*p.width/200,ry:H*p.height/200,angle:p.angle,falloff:p.falloff,core:0,strength:p.strength,invert:p.invert};
  else if(kind==='shapeField'){const source=read('shape',true),centre=bounds(source.shapes);out={type:'field',kind,shapes:source.shapes,x:centre[0],y:centre[1],rx:p.reach,ry:p.reach,reach:p.reach,mode:p.mode,strength:p.strength,invert:p.invert,falloff:1,core:0};}
  else if(['circle','rectangle','triangle'].includes(kind)){
   let points=[];
   if(kind==='circle')points=Array.from({length:256},(_,i)=>[p.x+Math.cos(i/256*Math.PI*2)*p.radius,p.y+Math.sin(i/256*Math.PI*2)*p.radius]);
   if(kind==='triangle'){const v=Array.from({length:3},(_,i)=>[p.x+Math.cos(-Math.PI/2+i*Math.PI*2/3)*p.radius,p.y+Math.sin(-Math.PI/2+i*Math.PI*2/3)*p.radius]);for(let j=0;j<3;j++)for(let i=0;i<64;i++){const t=i/64;points.push([v[j][0]*(1-t)+v[(j+1)%3][0]*t,v[j][1]*(1-t)+v[(j+1)%3][1]*t]);}}
   if(kind==='rectangle'){const r=Math.min(p.corner,p.width/2,p.height/2);for(let j=0;j<4;j++){const cx=p.x+([1,-1,-1,1][j])*(p.width/2-r),cy=p.y+([1,1,-1,-1][j])*(p.height/2-r);for(let i=0;i<48;i++){const a=j*Math.PI/2+i/47*Math.PI/2;points.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r]);}}}
   out={type:'shape',shapes:[{points,width:0,fill:true,closed:true,opacity:1,copy:context.index,count:context.count,instance:context.instance,origin:[p.x,p.y]}]};
  }else if(kind==='outline')out={type:'shape',shapes:read('shape',true).shapes.map(s=>({...s,width:at('width',shapeContext(s,time)),widthSource:bindings.width&&signalDomain(bindings.width)!=='uniform'?bindings.width:undefined,widthScale:1,fill:false,colour:read('strokeColour')||(p.overrideColour?nativeColour(p,'stroke'):s.colour||s.strokeColour||nativeColour(p,'stroke'))}))};
  else if (kind === 'followContour') {
   const shapes = read('shape', true).shapes;
   const stamp = longestContour(shapes);
   const guide = longestContour(read('guide', true).shapes);
   const count = Math.round(p.count);
   if (shapes.length * count > 128 || shapes.reduce((sum, shape) => sum + shape.points.length, 0) * count > 65536) {
    throw new Error('Follow Contour limit: reduce copies or simplify the moving geometry.');
   }
   const copies = [];
   if (stamp && guide) {
    const spacing = guide.shape.closed ? 1 / count : 1 / Math.max(1, count - 1);
    const angleOf = ([x, y]) => Math.atan2(y, x) * 180 / Math.PI;
    for (let i = 0; i < count; i++) {
     const location = pointOnContour(guide, guide.length * ((p.position + p.speed * time) / 100 + i * spacing));
     const instance = namespace + id + context.instance + '/follow/' + i;
     const copy = context.index * count + i;
     const total = context.count * count;
     const sample = {...context,time,position:location.position,u:location.u,index:copy,count:total,instance};
     const anchorDistance = stamp.length * at('anchor', sample) / 100;
     const anchor = pointOnContour(stamp, anchorDistance);
     const rotation = at('angle', sample) + (p.orientation === 'fixed' ? 0 :
      angleOf(p.orientation === 'normal' ? location.normal : location.tangent) - angleOf(anchor.tangent));
     const gap = at('gap', sample);
     const [x, y] = location.position.map((coordinate, axis) => coordinate + location.normal[axis] * gap - anchor.position[axis]);
     copies.push(...transformShapes(shapes, {x,y,scale:at('scale',sample),rotation}, anchor.position)
      .map(shape => ({...shape,copy,count:total,instance:instance+'/'+(shape.instance??''),
       objectInstance:instance+'/'+(shape.objectInstance??'')})));
    }
   }
   out = {type:'shape',shapes:copies};
  }
  else if (kind === 'mergeShapes') {
   const first = read('a', true);
   const second = read('b');
   if (!second?.shapes.length) out = first;
   else if (!first.shapes.length) out = second;
   else {
    const count = first.shapes.length + second.shapes.length;
    if (count > 256) throw new Error('Merge Shapes limit: reduce the inputs to 256 paths total.');
    const pointCount = value => value.shapes.reduce((sum, shape) => sum + shape.points.length, 0);
    if (pointCount(first) + pointCount(second) > 65536) {
     throw new Error('Merge Shapes limit: reduce the inputs to 65,536 points total.');
    }
    const branch = (value, port) => {
     const prefix = namespace + id + '/' + port + '/';
     return value.shapes.map(shape => ({
      ...shape, instance:prefix + (shape.instance ?? ''), objectInstance:prefix + (shape.objectInstance ?? ''),
     }));
    };
    out = {type:'shape', shapes:[...branch(first, 'a'), ...branch(second, 'b')]};
   }
  }
  else if(kind==='edgeEmitter')out={type:'shape',shapes:emitEdges(read('shape',true).shapes,p,at,time,context,namespace+id)};
  else if(kind==='trim')out={type:'shape',shapes:read('shape',true).shapes.map(s=>{const c=shapeContext(s,time);return trimShape(s,at('start',c),at('end',c),at('offset',c));})};
  else if(kind==='resample'){
   const shapes=read('shape',true).shapes.map(s=>resampleShape(s,at('spacing',shapeContext(s,time))));if(shapes.reduce((n,s)=>n+s.points.length,0)>65536)throw new Error('Resample limit: increase Point spacing (65536 points total).');out={type:'shape',shapes};
  }else if(kind==='transform'){
   const shapes=read('shape',true).shapes;
   out={type:'shape',shapes:Object.keys(bindings).length?shapes.flatMap(s=>{const c=shapeContext(s,time),p=Object.fromEntries(Object.keys(params).map(k=>[k,at(k,c)]));return transformShapes([s],p);}):transformShapes(shapes,p)};
  }else if(kind==='copy'){
   const shapes=read('shape',true).shapes,c=bounds(shapes),count=Math.round(p.count);
   if(shapes.length*count>128)throw new Error('Copy limit: reduce the count to keep this prototype responsive (128 paths).');
   out={type:'shape',shapes:Array.from({length:count},(_,i)=>{
    const ctx={...context,position:[c[0]+p.x*i,c[1]+p.y*i],index:context.index*count+i,count:context.count*count,instance:context.instance+'/'+id+':'+i};
    const values=Object.fromEntries(Object.keys(p).map(k=>[k,k==='count'?count:at(k,ctx)]));
    ctx.position=[c[0]+values.x*i,c[1]+values.y*i];
    const source=contextual.get(edgeAt('shape').source)?read('shape',true,ctx).shapes:shapes;
    return transformShapes(source,{x:values.x*i,y:values.y*i,scale:values.scale**i,rotation:values.rotation*i},c).map((s,j)=>({...s,copy:ctx.index*source.length+j,count:ctx.count*source.length,instance:ctx.instance+'/'+j,objectInstance:ctx.instance,opacity:s.opacity*values.fade**i}));
   }).flat()};
  }else if(kind==='deform'||kind==='displace'){
   const source=read('shape',true),f=read('mask'),value=kind==='displace'?read('value'):null,sample=signalFunction(value),needsU=signalUses(value,'path')||Object.values(bindings).some(v=>signalUses(v,'path'));
   out={type:'shape',shapes:source.shapes.map(s=>{const c=shapeContext(s,time),u=needsU?pathCoordinates(s):null;return {...s,points:s.points.map((pt,i,arr)=>{
    c.position=pt;c.u=u?u[i]:0;
    const prev=arr[s.closed?(i-1+arr.length)%arr.length:Math.max(0,i-1)],next=arr[s.closed?(i+1)%arr.length:Math.min(arr.length-1,i+1)],dx=next[0]-prev[0],dy=next[1]-prev[1],length=Math.hypot(dx,dy)||1,w=f?fieldAt(f,pt).weight:1;
    const a=kind==='displace'?(value?(sample(c)-at('midpoint',c))*at('amount',c)*w:0):Math.sin((pt[0]+pt[1])*.006*at('frequency',c)+time*at('speed',c)*Math.PI*2)*at('amount',c)*w;
    return p.direction==='x'?[pt[0]+a,pt[1]]:p.direction==='y'?[pt[0],pt[1]+a]:[pt[0]+dy/length*a,pt[1]-dx/length*a];
   })}})};
  }else if(kind==='radial'||kind==='linear')out={type:'field',kind,x:W*p.x/100,y:H*p.y/100,rx:H*p.radius/100,ry:H*p.radius/100*(p.squash||1),falloff:p.falloff,core:p.core||0,strength:p.strength,invert:p.invert,angle:p.angle||0};
  else if(kind==='colour')out=nativeColour(p,'',read('value'));
  else if(kind==='palette')out={type:'palette',modern:!!p.stops?.length,stops:p.stops?.length?cleanStops(p.stops):undefined,colors:[p.a,p.b,p.c],angle:p.angle,repeat:p.repeat,interpolation:p.interpolation,opacity:p.opacity,offset:p.offset,mapping:read('value'),offsetSource:bindings.offset};
  else if(d.out==='signal'){
   const scalarInputs=Object.fromEntries(d.inputs.map(i=>[i.id,read(i.id)]).filter(([,v])=>v)),domains=[...Object.values(scalarInputs),...Object.values(bindings)].map(signalDomain);
   for(const value of [...Object.values(scalarInputs),...Object.values(bindings)])if(value.contexts)domains.push(...value.contexts);if(['noise','random','wave'].includes(kind))domains.push(p.domain);
   const domain=domains.includes('spatial')?'spatial':domains.includes('path')?'path':domains.includes('copy')?'copy':'uniform';
   out={type:'signal',op:kind,params:{...node.data.params},bindings,limits:Object.fromEntries(Object.entries(d.params).filter(([,v])=>v.type==='number').map(([k,v])=>[k,[v.min,v.max]])),inputs:scalarInputs,domain,contexts:[...new Set(domains)],animated:!!isAnimated};out.value=sampleSignal(out,context);
  }else if(kind==='optical'||kind==='fluid'){
   const shape=read('shape',true),palette=read('palette')||(p.colourSource==='inherit'&&shape.shapes.some(s=>s.colour)?{type:'palette',modern:true,colors:['#ffffff','#ffffff','#ffffff'],inherited:shape.shapes.filter(s=>s.colour),offset:0}:p.legacyPalette?{colors:['#071678','#147aff','#cbf8ff'],offset:0}:{type:'palette',modern:true,colors:[p.localColour,p.localColour,p.localColour],stops:[{colour:p.localColour,position:0},{colour:p.localColour,position:1}],offset:0,opacity:p.localOpacity}),field=read('field');
   out={type:'image',background:p.background,layers:[{id:namespace+id,kind,shapes:shape.shapes,palette,field,material:kind==='optical'?read('material'):null,effects:read('effects')?.items||[],backgroundImage:read('background'),geometryAnimated:!!animated.get(edgeAt('shape')?.source),params:p,bindings,opacity:palette.opacity??palette.inherited?.[0]?.colour?.opacity??1}]};
   if(!shape.shapes.length)out.layers=[];
  }else if(kind==='mix'){
   const a=read('a',true),b=read('b');out=b?{type:'image',background:a.background,layers:[...a.layers.map(l=>copyImageLayer(l,l.opacity*(1-p.amount))),...b.layers.map(l=>copyImageLayer(l,l.opacity*p.amount))]}:a;
  }else if(kind==='output')out=read('image',true);
  if(out?.type==='shape'&&!nativeTransforms.has(kind)){
   const active=Object.entries(CANVAS_PARAMS).some(([key,def])=>bindings[key]||p[key]!==def.value);
   if(active){const resolved=c=>({x:at('canvasX',c),y:at('canvasY',c),scale:at('canvasScale',c),rotation:at('canvasRotation',c)}),local=Object.keys(CANVAS_PARAMS).some(key=>bindings[key]);out={...out,shapes:local?out.shapes.flatMap(s=>transformShapes([s],resolved(shapeContext(s,time)))):transformShapes(out.shapes,resolved(context))};}
  }
  if((kind==='optical'||kind==='fluid')&&out?.layers?.[0])renderTimelines.set(out.layers[0],{graph:rootGraph,target:rootTarget,id:namespace+id});
  entries.set(key,{nodeId:id,data:node.data,dependencies:dependencyValues,time,value:out,animated:!!animated.get(id)});return finish(out);
 };
 try{const result=get(target),value=result??(map.get(target)?.data.bypassed?{type:'image',background:'#111319',layers:[]}:null);return {value,cache,animated:!!animated.get(target),error:null};}catch(error){return {value:null,cache,error:error.message};}
}

function copyImageLayer(layer,opacity){const out={...layer,opacity};if(renderTimelines.has(layer))renderTimelines.set(out,renderTimelines.get(layer));return out;}
