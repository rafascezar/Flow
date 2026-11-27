import {sampleSignal} from './signals.js';
const clamp=v=>Math.max(0,Math.min(1,v));
export function cleanStops(stops){if(!Array.isArray(stops)||stops.length<2||stops.length>16)throw new Error('A gradient needs 2–16 colour stops.');return stops.map(s=>{if(!s||!/^#[a-f0-9]{6}$/i.test(s.colour)||!Number.isFinite(s.position)||s.position<0||s.position>1)throw new Error('Invalid gradient stop.');if(s.opacity!==undefined&&(!Number.isFinite(s.opacity)||s.opacity<0||s.opacity>1))throw new Error('Invalid stop opacity.');return {colour:s.colour,position:s.position,...(s.opacity===undefined?{}:{opacity:s.opacity})};}).sort((a,b)=>a.position-b.position);}
export function sampleColour(palette,context,speed=0){
 if(palette.inherited){const shape=palette.inherited.find(s=>s.instance===context.instance&&s.copy===context.index)||palette.inherited.find(s=>s.copy===context.index)||palette.inherited[0];return sampleColour(shape.colour,context,speed);}
 const p=palette,angle=(p.angle??45)*Math.PI/180,pos=context.position||[960,540];
 let t=p.mapping?sampleSignal(p.mapping,context):p.mode==='angular'?((Math.atan2((pos[1]-540)/540,(pos[0]-960)/960)-angle)/(Math.PI*2)+1)%1:p.mode==='diamond'?Math.abs((pos[0]-960)/960*Math.cos(angle)+(pos[1]-540)/540*Math.sin(angle))+Math.abs(-(pos[0]-960)/960*Math.sin(angle)+(pos[1]-540)/540*Math.cos(angle)):p.mode==='radial'?Math.hypot((pos[0]-960)/960,(pos[1]-540)/540):.5+((pos[0]/1920-.5)*Math.cos(angle)+(pos[1]/1080-.5)*Math.sin(angle))/(Math.abs(Math.cos(angle))+Math.abs(Math.sin(angle)));
 t+=p.offsetSource?sampleSignal(p.offsetSource,context):p.offset||0;t+=(context.time||0)*speed;
 t=p.repeat==='repeat'?((t%1)+1)%1:p.repeat==='mirror'?1-Math.abs(((t%2)+2)%2-1):clamp(t);
 const stops=p.stops||p.colors.map((colour,i)=>({colour,position:i/(p.colors.length-1)}));
 let a=stops[0],b=stops.at(-1);if(t<=a.position)b=a;else if(t>=b.position)a=b;else for(let i=1;i<stops.length;i++)if(t<=stops[i].position){a=stops[i-1];b=stops[i];break;}
 let f=b.position===a.position?0:(t-a.position)/(b.position-a.position);if(p.interpolation==='constant')f=0;else if(p.interpolation==='smooth')f=f*f*(3-2*f);
 return [1,3,5].map(k=>Math.round(parseInt(a.colour.slice(k,k+2),16)*(1-f)+parseInt(b.colour.slice(k,k+2),16)*f));
}

export function nativeColour(params,prefix='',mapping=null){
 const key=name=>prefix?(name==='mode'?prefix+'PaintMode':prefix+name[0].toUpperCase()+name.slice(1)):name,mode=params[key('mode')]||'solid',colour=params[key('colour')]||'#ffffff',stops=mode==='solid'?[{colour,position:0},{colour,position:1}]:cleanStops(params[key('stops')]);
 return {type:'palette',modern:true,projection:params[key('projection')]||'canvas',gradientScale:params[key('gradientScale')]??1.85,gradientSmooth:params[key('gradientSmooth')]??.65,colourDrift:params[key('colourDrift')]||0,mode,colors:[colour,colour,colour],stops,angle:params[key('angle')]??0,opacity:params[key('opacity')]??1,offset:params[key('offset')]||0,repeat:params[key('repeat')]||'clamp',interpolation:params[key('interpolation')]||'linear',mapping};
}

const alphaPalettes=new WeakMap();
export function hasStopOpacity(palette){return !!palette&&(palette.inherited?palette.inherited.some(s=>hasStopOpacity(s.colour)):palette.stops?.some(s=>(s.opacity??1)<1));}
export function sampleColourOpacity(palette,context,speed=0){
 if(palette.inherited){const shape=palette.inherited.find(s=>s.instance===context.instance&&s.copy===context.index)||palette.inherited.find(s=>s.copy===context.index)||palette.inherited[0];return sampleColourOpacity(shape.colour,context,speed);}
 if(!hasStopOpacity(palette))return 1;let alpha=alphaPalettes.get(palette);if(!alpha){alpha={...palette,stops:palette.stops.map(s=>{const hex=Math.round((s.opacity??1)*255).toString(16).padStart(2,'0');return {...s,colour:'#'+hex.repeat(3)};})};alphaPalettes.set(palette,alpha);}return sampleColour(alpha,context,speed)[0]/255;
}
