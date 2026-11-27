import React,{useRef} from 'react';
import {W,H,nodeDefinition,evaluate,clamp} from './model.js';
export function geometryBounds(shapes){let x=Infinity,y=Infinity,r=-Infinity,b=-Infinity;for(const s of shapes)for(const p of s.points){x=Math.min(x,p[0]);y=Math.min(y,p[1]);r=Math.max(r,p[0]);b=Math.max(b,p[1]);}return Number.isFinite(x)?{x,y,w:r-x,h:b-y,c:[(x+r)/2,(y+b)/2]}:null;}
export default function CanvasOverlay({graph,node,time,size,scale,offset,onBeginTransform,onTransform,onPaths,commit,onEditText}){
 const drag=useRef(null);if(!node||nodeDefinition(node).out!=='shape')return null;
 const result=evaluate(graph,node.id,time);if(!result.value)return null;const bounds=geometryBounds(result.value.shapes);if(!bounds)return null;
 const world=e=>{const r=e.currentTarget.ownerSVGElement?.getBoundingClientRect()||e.currentTarget.getBoundingClientRect();return [(e.clientX-r.left-offset.x)/scale,(e.clientY-r.top-offset.y)/scale];};
 const pivot=['shapes','path','svg','text'].includes(node.data.kind)?result.value.shapes[0]?.origin||bounds.c:bounds.c;
 const point=p=>[offset.x+p[0]*scale,offset.y+p[1]*scale],top=point([bounds.c[0],bounds.y]),centre=point(pivot),left=offset.x+bounds.x*scale,up=offset.y+bounds.y*scale;
 const start=(e,kind)=>{if(e.button!==0)return;e.preventDefault();e.stopPropagation();const edit=onBeginTransform(node.id,kind);if(!edit)return;drag.current={kind,start:world(e),bounds:{...bounds,c:pivot},edit};e.currentTarget.setPointerCapture(e.pointerId);};
 const move=e=>{const d=drag.current;if(!d)return;const p=world(e);
 const {id,params,limits}=d.edit,c=d.bounds.c;let patch;if(d.kind==='move')patch={x:clamp(params.x+p[0]-d.start[0],...limits.x),y:clamp(params.y+p[1]-d.start[1],...limits.y)};if(d.kind==='scale'){const factor=Math.hypot(p[0]-c[0],p[1]-c[1])/Math.max(1,Math.hypot(d.start[0]-c[0],d.start[1]-c[1]));patch={scale:clamp(params.scale*factor,...limits.scale)};}if(d.kind==='rotate'){const angle=(Math.atan2(p[1]-c[1],p[0]-c[0])-Math.atan2(d.start[1]-c[1],d.start[0]-c[0]))*180/Math.PI;patch={rotation:clamp(params.rotation+angle,...limits.rotation)};}if(patch)onTransform(id,patch);};
 const end=e=>{if(drag.current){drag.current=null;commit();}};
 return <><svg className="gizmo shape-gizmo" width={size.w} height={size.h} aria-label="Shape transform handles" onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
 <rect x={left} y={up} width={Math.max(2,bounds.w*scale)} height={Math.max(2,bounds.h*scale)} className="shape-box" onDoubleClick={node.data.kind==='text'?e=>{e.preventDefault();e.stopPropagation();onEditText(node.id);}:undefined} onPointerDown={e=>start(e,'move')}/><line x1={top[0]} y1={top[1]} x2={top[0]} y2={top[1]-28} className="gizmo-line"/>
 <circle cx={top[0]} cy={top[1]-28} r="6" className="gizmo-handle" role="button" aria-label="Rotate shape" onPointerDown={e=>start(e,'rotate')}/>
 {[[bounds.x,bounds.y],[bounds.x+bounds.w,bounds.y],[bounds.x+bounds.w,bounds.y+bounds.h],[bounds.x,bounds.y+bounds.h]].map((p,i)=>{const q=point(p);return <rect key={i} x={q[0]-4} y={q[1]-4} width="8" height="8" className="gizmo-handle" role="button" aria-label={'Scale shape '+(i+1)} onPointerDown={e=>start(e,'scale')}/>;})}<circle cx={centre[0]} cy={centre[1]} r="6" className="gizmo-centre" role="button" aria-label="Move shape" onPointerDown={e=>start(e,'move')}/><text x={left} y={up-12}>{node.data.label}</text>

 </svg></>;
}
