import {normalizeText} from './text.js';
import {cleanStops} from './colour.js';
import {DEFAULT_PATH,cleanPaths} from './extended.js';
import {REGISTRY,TYPES,clamp,nodeDefinition,nativeTransforms} from './node-schema.js';
import {evaluate} from './evaluator.js';

export {W,H,TYPES,clamp,REGISTRY,CATEGORIES,nodeDefinition} from './node-schema.js';
export {createEvaluator,evaluate,fieldAt,renderTimelines} from './evaluator.js';

export function canvasTransformState(graph,id){const node=graph.nodes.find(n=>n.id===id);if(!node||nodeDefinition(node).out!=='shape')throw new Error('Select geometry to transform.');if(node.data.bypassed)throw new Error('Enable this node before editing its transform.');const native=nativeTransforms.has(node.data.kind),keys=native?{x:'x',y:'y',scale:'scale',rotation:'rotation'}:{x:'canvasX',y:'canvasY',scale:'canvasScale',rotation:'canvasRotation'},definition=nodeDefinition(node),params={},limits={};for(const [name,key]of Object.entries(keys)){params[name]=node.data.params[key]??definition.params[key].value;limits[name]=[definition.params[key].min,definition.params[key].max];}const driven=Object.keys(keys).filter(name=>graph.edges.some(e=>e.target===id&&e.targetHandle==='param:'+keys[name]));return {id,params,keys,limits,driven};}
export function updateCanvasTransform(graph,id,patch){const state=canvasTransformState(graph,id),values={};for(const [name,value]of Object.entries(patch)){if(!state.keys[name]||!Number.isFinite(value))throw new Error('Invalid transform value.');if(state.driven.includes(name))throw new Error('Disconnect this driven transform value before dragging it.');values[state.keys[name]]=clamp(value,...state.limits[name]);}return {...graph,nodes:graph.nodes.map(n=>n.id===id?{...n,data:{...n.data,params:{...n.data.params,...values}}}:n)};}

export function newNode(kind,position={x:0,y:0},id){
 const legacy=['circle','rectangle','triangle'].includes(kind)?kind:null;if(legacy)kind='shapes';
 if(!REGISTRY[kind])throw new Error('Unknown node type');
 const result={id:id||kind+'-'+crypto.randomUUID().slice(0,8),type:'effect',position,data:{kind,label:REGISTRY[kind].name,bypassed:false,params:Object.fromEntries(Object.entries(nodeDefinition({kind}).params).map(([k,p])=>[k,p.value]))}};
 if(kind==='palette')result.data.params.stops=[{colour:'#000000',position:0},{colour:'#ffffff',position:1}];
 if(legacy){Object.assign(result.data.params,Object.fromEntries(Object.entries(REGISTRY[legacy].params).map(([k,p])=>[k,p.value])));result.data.params.shape=legacy==='triangle'?'polygon':legacy;if(legacy==='triangle')result.data.params.sides=3;}
 if(kind==='path'||kind==='svg')result.data.paths=structuredClone(DEFAULT_PATH);
 if(kind==='group'){const source=newNode('circle',{x:0,y:0},'source');result.data.graph={version:1,name:'Group',nodes:[source],edges:[],preview:'source',duration:6};result.data.outputId='source';result.data.outputType='shape';result.data.inputs=[];result.data.exposed=[];}
 return result;
}
export function portType(node,handle){
 if(!node)return null;
 if(handle?.startsWith('param:'))return nodeDefinition(node)?.params[handle.slice(6)]?.type==='number'?'signal':null;
 return nodeDefinition(node)?.inputs.find(i=>i.id===handle)?.type||null;
}
export function compatibleTypes(out,type){return out===type||out==='field'&&type==='signal';}
export function validateConnection(graph,c,ignoreId){
 const from=graph.nodes.find(n=>n.id===c.source),to=graph.nodes.find(n=>n.id===c.target);
 if(!from||!to)return 'Both nodes must exist.';
 if(from.id===to.id)return 'A node cannot feed itself.';
 const type=portType(to,c.targetHandle),out=nodeDefinition(from).out;
 if(!compatibleTypes(out,type))return `${out[0].toUpperCase()+out.slice(1)} cannot connect to ${type||'this input'}.`;
 const seen=new Set(),stack=[to.id];
 while(stack.length){const id=stack.pop();if(id===from.id)return 'That connection would create a cycle.';if(seen.has(id))continue;seen.add(id);for(const e of graph.edges)if(e.id!==ignoreId&&e.source===id)stack.push(e.target);}
 return null;
}
export function connect(graph,c,ignoreId){
 const error=validateConnection(graph,c,ignoreId);if(error)throw new Error(error);
 const edge={id:'edge-'+crypto.randomUUID().slice(0,10),source:c.source,target:c.target,sourceHandle:'out',targetHandle:c.targetHandle};
 return {...graph,edges:[...graph.edges.filter(e=>e.id!==ignoreId&&!(e.target===c.target&&e.targetHandle===c.targetHandle)),edge]};
}
export function insertOnEdge(graph,edgeId,node){
 const edge=graph.edges.find(e=>e.id===edgeId);if(!edge)throw new Error('Connection no longer exists.');
 const primary=nodeDefinition(node).inputs.find(p=>p.required);
 const from=graph.nodes.find(n=>n.id===edge.source),out=nodeDefinition(from).out;
 if(!primary||!compatibleTypes(out,primary.type)||!compatibleTypes(nodeDefinition(node).out,portType(graph.nodes.find(n=>n.id===edge.target),edge.targetHandle)))throw new Error('This node cannot be inserted on that connection.');
 const existing=graph.nodes.some(n=>n.id===node.id);
 if(existing&&(edge.source===node.id||edge.target===node.id||graph.edges.some(e=>e.source===node.id||e.target===node.id&&e.targetHandle===primary.id)))throw new Error('Insert a node with a free main input and output.');
 let result={...graph,nodes:existing?graph.nodes.map(n=>n.id===node.id?{...n,position:node.position,data:{...n.data,bypassed:false}}:n):[...graph.nodes,node],edges:graph.edges.filter(e=>e.id!==edgeId)};
 result=connect(result,{source:edge.source,target:node.id,targetHandle:primary.id});
 return connect(result,{source:node.id,target:edge.target,targetHandle:edge.targetHandle});
}
export function shakeDisconnect(graph,id,position){
 const node=graph.nodes.find(n=>n.id===id);if(!node)return graph;
 const definition=nodeDefinition(node),input=definition.bypass||definition.inputs.find(p=>p.required&&p.type===definition.out)?.id;
 const upstream=graph.edges.find(e=>e.target===id&&e.targetHandle===input),outgoing=graph.edges.filter(e=>e.source===id);
 let result={...graph,nodes:graph.nodes.map(n=>n.id===id?{...n,position:position||n.position,data:{...n.data,bypassed:false}}:n),edges:graph.edges.filter(e=>e.source!==id&&e.target!==id)};
 if(upstream)for(const edge of outgoing){const connection={source:upstream.source,target:edge.target,targetHandle:edge.targetHandle};if(!validateConnection(result,connection))result=connect(result,connection);}
 return result;
}
export function removeGraphNode(graph,id,time=0){
 if(!graph.nodes.some(n=>n.id===id))return graph;
 const incoming=graph.edges.filter(e=>e.target===id).map(e=>e.source),detached=shakeDisconnect(graph,id);
 const result={...detached,nodes:detached.nodes.filter(n=>n.id!==id)};
 // Deleting an unrelated node must never clear an existing preview pin.
 const candidates=[graph.preview,...result.nodes.filter(n=>n.data.kind==='output').map(n=>n.id),...incoming,...[...result.nodes].reverse().filter(n=>['image','shape'].includes(nodeDefinition(n).out)).map(n=>n.id),...result.nodes.map(n=>n.id)];
 result.preview=candidates.find(target=>result.nodes.some(n=>n.id===target)&&!evaluate(result,target,time).error)||result.nodes[0]?.id||null;
 return result;
}
export function canInsertOnEdge(graph,edgeId,node){try{insertOnEdge(graph,edgeId,node);return true;}catch{return false;}}
export function starter(name='Blue glass study'){
 const positions={circle:[0,80],outline:[205,80],trim:[410,80],copy:[615,80],deform:[820,80],optical:[1030,80],output:[1260,80],radial:[620,270],palette:[1030,330],lfo:[210,300],wave:[820,480]};
 const nodes=Object.entries(positions).map(([kind,[x,y]])=>newNode(kind,{x,y},kind+'1'));
 nodes.find(n=>n.id==='palette1').data.params.stops=[];
 const displacement=nodes.find(n=>n.id==='deform1'),replacement=newNode('displace');displacement.data={...replacement.data,params:{...replacement.data.params,amount:54}};
 const edges=[];const wire=(s,t,h)=>edges.push({id:`${s}-${t}-${h}`,source:s+'1',target:t+'1',sourceHandle:'out',targetHandle:h});
 wire('wave','deform','value');wire('circle','outline','shape');wire('outline','trim','shape');wire('trim','copy','shape');wire('copy','deform','shape');wire('deform','optical','shape');wire('palette','optical','palette');wire('radial','deform','mask');wire('radial','optical','field');wire('optical','output','image');
 return {version:1,name,nodes,edges,preview:'output1',duration:6};
}
export function sharedNoiseStudy(){
 const positions={circle:[0,30],outline:[210,30],copy:[420,30],displace:[660,30],optical:[1100,30],output:[1330,30],noise:[210,280],remap:[660,300],palette:[880,440],radial:[440,520]};
 let g={version:1,name:'One Noise · three uses',nodes:Object.entries(positions).map(([kind,[x,y]])=>newNode(kind,{x,y},kind+'1')),edges:[],preview:'output1',duration:12};
 const param=(kind,values)=>Object.assign(g.nodes.find(n=>n.id===kind+'1').data.params,values);
 param('circle',{radius:290,x:700});param('outline',{width:36});param('copy',{count:4,x:150,y:5,scale:.93});param('displace',{amount:210});param('noise',{frequency:1.5,speed:.17});param('remap',{outMin:.05,outMax:1});param('optical',{glow:65,body:.7,speed:0,stretch:0});param('radial',{x:60,y:50,radius:75});
 g.nodes.find(n=>n.id==='remap1').data.label='Glow range';
 for(const [source,target,targetHandle]of [['circle','outline','shape'],['outline','copy','shape'],['copy','displace','shape'],['displace','optical','shape'],['optical','output','image'],['noise','displace','value'],['noise','remap','value'],['remap','optical','param:strength'],['noise','palette','value'],['palette','optical','palette'],['radial','displace','mask']])g=connect(g,{source:source+'1',target:target+'1',targetHandle});
 return g;
}
export function cleanGraph(raw,depth=0){
 if(depth>6)throw new Error('Groups may be nested up to six levels.');
 if(!raw||raw.version!==1||!Array.isArray(raw.nodes)||!Array.isArray(raw.edges)||raw.nodes.length>60||raw.edges.length>160)throw new Error('Choose a Flow project (up to 60 nodes).');
 const ids=new Set();const nodes=raw.nodes.map(n=>{
  if(typeof n.id!=='string'||ids.has(n.id)||!REGISTRY[n.data?.kind])throw new Error('The project contains an invalid node.');ids.add(n.id);
  const out=newNode(n.data.kind,{x:clamp(Number(n.position?.x)||0,-10000,10000),y:clamp(Number(n.position?.y)||0,-10000,10000)},n.id);out.data.label=String(['circle','rectangle','triangle'].includes(n.data.kind)&&n.data.label===REGISTRY[n.data.kind].name?'Shapes':n.data.label||out.data.label).slice(0,60);if((n.data.kind==='optical'&&out.data.label==='Optical')||(n.data.kind==='fluid'&&['Fluid','Fluid Renderer'].includes(out.data.label)))out.data.label=REGISTRY[n.data.kind].name;out.data.bypassed=!!n.data.bypassed;
  if(['path','svg'].includes(n.data.kind))out.data.paths=cleanPaths(n.data.paths||DEFAULT_PATH);if(n.data.kind==='path'){if(out.data.label==='Editable Path')out.data.label='Pen';if(Array.isArray(n.data.pathOrigin)&&n.data.pathOrigin.length===2&&n.data.pathOrigin.every(Number.isFinite))out.data.pathOrigin=n.data.pathOrigin.map(v=>clamp(v,-100000,100000));}
  if(n.data.kind==='bitmap'){if(typeof n.data.image!=='string'||n.data.image.length>5500000||!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(n.data.image))throw new Error('Invalid embedded image.');out.data.image=n.data.image;out.data.aspect=clamp(Number(n.data.aspect)||1,.05,20);}
  if(n.data.kind==='inlet'){out.data.inputId=String(n.data.inputId||'input').slice(0,100);out.data.outputType=Object.keys(TYPES).includes(n.data.outputType)?n.data.outputType:'shape';}
  if(n.data.kind==='group'){out.data.graph=cleanGraph(n.data.graph,depth+1);out.data.outputId=n.data.outputId||out.data.graph.preview;const source=out.data.graph.nodes.find(v=>v.id===out.data.outputId);if(!source)throw new Error('The group needs an output node.');out.data.outputType=nodeDefinition(source).out;out.data.inputs=(n.data.inputs||[]).slice(0,32).map(v=>{if(typeof v.id!=='string'||!Object.keys(TYPES).includes(v.type))throw new Error('Invalid group input.');return {id:v.id.slice(0,100),type:v.type,required:!!v.required,label:String(v.label||v.id).slice(0,60)};});out.data.exposed=(n.data.exposed||[]).slice(0,32).map(e=>{const target=out.data.graph.nodes.find(v=>v.id===e.nodeId),schema=target&&nodeDefinition(target).params?.[e.param];if(!schema||schema.type!=='number')throw new Error('Invalid exposed parameter.');return {key:String(e.key).slice(0,50),nodeId:e.nodeId,param:e.param,label:String(e.label||schema.label).slice(0,60),schema:{...schema}};});}
  for(const [key,def]of Object.entries(nodeDefinition(out).params)){const val=n.data.params?.[key];if(def.type==='text'&&typeof val==='string')out.data.params[key]=normalizeText(val);else if(def.type==='number'&&Number.isFinite(val))out.data.params[key]=clamp(val,def.min,def.max);else if(def.type==='color'&&/^#[a-f0-9]{6}$/i.test(val))out.data.params[key]=val;else if(def.type==='select'&&def.options.includes(val))out.data.params[key]=val;else if(def.type==='boolean'&&typeof val==='boolean')out.data.params[key]=val;else if(def.type==='stops'&&Array.isArray(val)&&val.length)out.data.params[key]=cleanStops(val);}
  if(n.data.kind==='palette')out.data.params.stops=n.data.params?.stops?.length?cleanStops(n.data.params.stops):[];
  if(['optical','fluid'].includes(n.data.kind)&&n.data.params?.legacyPalette===undefined&&n.data.params?.localColour===undefined)out.data.params.legacyPalette=true;
  if(['optical','fluid'].includes(n.data.kind)&&!n.data.params?.colourSource)out.data.params.colourSource='local';
  return out;
 });
 let graph={version:1,name:String(raw.name||'Untitled study').slice(0,80),nodes,edges:[],duration:clamp(Number(raw.duration)||6,1,30),preview:ids.has(raw.preview)?raw.preview:nodes.find(n=>n.data.kind==='output')?.id||nodes.at(-1)?.id};
 for(const e of raw.edges)graph=connect(graph,e);
 return graph;
}
export function createHistory(initial,limit=75){let states=[structuredClone(initial)],index=0;return {record(next){const a=JSON.stringify(states[index]),b=JSON.stringify(next);if(a===b)return;states.splice(index+1);states.push(structuredClone(next));if(states.length>limit)states.shift();index=states.length-1;},undo(){return index>0?structuredClone(states[--index]):null;},redo(){return index<states.length-1?structuredClone(states[++index]):null;},canUndo(){return index>0;},canRedo(){return index<states.length-1;}};}
