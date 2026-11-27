import {evaluate,W,H} from './model.js';
import {renderArt,renderDraft,prepareAssets} from './render.js';
import {RenderSession} from './gpu-renderer.js';
import {graphHasText,loadTextFonts} from './text.js';
const yieldFrame=()=>new Promise(resolve=>setTimeout(resolve,0));
let queue=Promise.resolve();
// One short-lived render session at a time; never mount live editors in cards.
export function queueThumbnail(task){const next=queue.catch(()=>{}).then(task);queue=next.catch(()=>{});return next;}
function hasEdgeEmitter(graph){
 return graph.nodes.some(node=>node.data.kind==='edgeEmitter'||
  (node.data.kind==='group'&&node.data.graph&&hasEdgeEmitter(node.data.graph)));
}

export async function renderProjectThumbnail(record,signal){
 const graph=structuredClone(record.document);
 // Card previews use a small simulation grid; the saved graph stays untouched.
 for(const node of graph.nodes)if(node.data.kind==='fluid')node.data.params.resolution=64;
 if(graphHasText(graph))await loadTextFonts();
 const time=Math.min(2,Math.max(.75,Number(record.time)||0));
 const targets=[graph.preview,...graph.nodes.filter(n=>n.data.kind==='output').map(n=>n.id),...graph.nodes.map(n=>n.id).reverse()];
 let value=null;for(const id of new Set(targets)){if(!id)continue;const result=evaluate(graph,id,time);if(!result.error&&result.value&&['shape','image'].includes(result.value.type)){value=result.value;break;}}
 const canvas=document.createElement('canvas');canvas.width=320;canvas.height=180;const ctx=canvas.getContext('2d');ctx.scale(320/W,180/H);
 if(!value){ctx.fillStyle='#101218';ctx.fillRect(0,0,W,H);return canvas.toDataURL('image/webp',.75);}
 if(hasEdgeEmitter(graph)){
  try{if(signal?.aborted)return null;renderDraft(ctx,value,time);return canvas.toDataURL('image/webp',.75);}
  finally{canvas.width=canvas.height=1;}
 }
 await prepareAssets(value);const session=new RenderSession();
 try{for(let i=0;i<24;i++){if(signal?.aborted)return null;renderArt(ctx,value,time,{preview:true,session});if([...session.statuses.values()].every(s=>s.ready))break;await yieldFrame();}return canvas.toDataURL('image/webp',.75);}finally{session.dispose();canvas.width=canvas.height=1;}
}
