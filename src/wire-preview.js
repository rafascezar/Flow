import {insertOnEdge,shakeDisconnect} from './model.js';
const key=e=>[e.source,e.target,e.targetHandle].join(':');
export function wirePreview(graph,nodeId,edgeId,disconnect=false){
 const node=graph.nodes.find(n=>n.id===nodeId);if(!node||(!edgeId&&!disconnect))return {removed:[],added:[]};
 try{const next=disconnect?shakeDisconnect(graph,nodeId):insertOnEdge(graph,edgeId,node),before=new Set(graph.edges.map(key)),after=new Set(next.edges.map(key));return {removed:graph.edges.filter(e=>!after.has(key(e))).map(e=>e.id),added:next.edges.filter(e=>!before.has(key(e))).map(e=>({...e,id:'preview:'+key(e)}))};}catch{return {removed:[],added:[]};}
}
