import {wirePreview} from './wire-preview.js';
import {createFlickDetector} from './flick.js';
import React,{memo,useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {ReactFlow,Background,BackgroundVariant,useNodesInitialized,useReactFlow,BaseEdge,EdgeLabelRenderer,getBezierPath,applyNodeChanges} from '@xyflow/react';
import {Plus,Unplug} from 'lucide-react';
import {nodeDefinition,REGISTRY,TYPES,validateConnection,canInsertOnEdge} from './model.js';
import {EffectNode} from './ui.jsx';
const nodeTypes={effect:EffectNode};
const Wire=memo(function Wire(props){const [path,cx,cy]=getBezierPath(props);return <><BaseEdge id={props.id} path={path} markerStart={props.markerStart} markerEnd={props.markerEnd} style={{...props.style,strokeWidth:props.data.preview?2:props.selected?2.4:1.4}} interactionWidth={props.data.preview?0:20}/>{props.selected&&!props.data.preview&&<EdgeLabelRenderer><div className="wire-actions nodrag nopan" style={{transform:`translate(-50%,-50%) translate(${cx}px,${cy}px)`}}><button onClick={()=>props.data.insert(props.id)} title="Insert a node on this wire"><Plus size={13}/>Insert</button><button onClick={()=>props.data.disconnect(props.id)} title="Unplug this connection"><Unplug size={13}/></button></div></EdgeLabelRenderer>}</>;});
const edgeTypes={wire:Wire},fitOptions={padding:.12,minZoom:.35,maxZoom:1},proOptions={hideAttribution:false};
export default memo(function GraphView({initialView,graph,selected,selectedEdge,openGroup,preview,openAdd,disconnect,selectNode,selectEdge,clearSelection,moveNode,duplicateDragged,insertDragged,shakeNode,connectPorts,notify,setGraphStatus}){
 const initialized=useNodesInitialized(),flow=useReactFlow(),restored=useRef(false);
 useEffect(()=>{if(!initialized||restored.current)return;restored.current=true;const frame=requestAnimationFrame(()=>{if(initialView)flow.setViewport(initialView);else flow.fitView({padding:.15,maxZoom:1});});return()=>cancelAnimationFrame(frame);},[initialized,flow,initialView]);
 const altCopy=useRef(null),[copyOrigin,setCopyOrigin]=useState(null);
 const shake=useRef(createFlickDetector()),shaken=useRef(false);
 const root=useRef(),candidate=useRef(null),[suggested,setSuggested]=useState(null),[dragId,setDragId]=useState(null);
 const [nodes,setNodes]=useState([]),dataCache=useRef(new Map()),edgeCache=useRef(new Map());
 // Retain measured dimensions and every unaffected object while dragging. Document
 // positions are committed only on drop, without invalidating evaluation inputs.
 useEffect(()=>{setNodes(previous=>{const prior=new Map(previous.map(n=>[n.id,n]));return graph.nodes.map(n=>{
  const incoming=graph.edges.filter(e=>e.target===n.id),bound=incoming.filter(e=>e.targetHandle.startsWith('param:')).map(e=>e.targetHandle.slice(6)),error=!n.data.bypassed&&nodeDefinition(n).inputs.some(p=>p.required&&!incoming.some(e=>e.targetHandle===p.id));
  const signature=bound.join('|')+':'+error+':'+(n.id===graph.preview),old=dataCache.current.get(n.id);
  let data;if(old&&old.source===n.data&&old.signature===signature&&old.preview===preview)data=old.value;else{data={...n.data,onPreview:preview,preview:n.id===graph.preview,bound,error};dataCache.current.set(n.id,{source:n.data,signature,preview,value:data});}
  const p=prior.get(n.id),isSelected=n.id===selected;
  if(p&&p.data===data&&p.selected===isSelected&&p.position.x===n.position.x&&p.position.y===n.position.y)return p;
  return {...p,...n,data,selected:isSelected};
 });});const ids=new Set(graph.nodes.map(n=>n.id));for(const id of dataCache.current.keys())if(!ids.has(id))dataCache.current.delete(id);},[graph.nodes,graph.edges,graph.preview,selected,preview]);
 const baseEdges=useMemo(()=>{const definitions=new Map(graph.nodes.map(n=>[n.id,nodeDefinition(n)])),ids=new Set();const result=graph.edges.map(e=>{ids.add(e.id);const selected=e.id===selectedEdge,color=TYPES[definitions.get(e.source)?.out]||'#777',old=edgeCache.current.get(e.id);if(old&&old.source===e&&old.suggested===(suggested===e.id)&&old.selected===selected&&old.color===color&&old.insert===openAdd&&old.disconnect===disconnect)return old.value;const value={...e,type:'wire',selected,style:{stroke:color},data:{insert:openAdd,disconnect,suggested:suggested===e.id}};edgeCache.current.set(e.id,{source:e,suggested:suggested===e.id,selected,color,insert:openAdd,disconnect,value});return value;});for(const id of edgeCache.current.keys())if(!ids.has(id))edgeCache.current.delete(id);return result;},[graph.edges,graph.nodes,selectedEdge,openAdd,disconnect,suggested]);
 const edges=useMemo(()=>{
  const plan=wirePreview(graph,dragId,suggested),removed=new Set(plan.removed);
  return [...baseEdges.map(edge=>copyOrigin?{...edge,source:edge.source===copyOrigin.originalId?copyOrigin.id:edge.source,target:edge.target===copyOrigin.originalId?copyOrigin.id:edge.target}:removed.has(edge.id)?{...edge,selected:false,style:{...edge.style,opacity:.16}}:edge),...plan.added.map(edge=>({...edge,type:'wire',selectable:false,focusable:false,reconnectable:false,style:{stroke:TYPES[nodeDefinition(graph.nodes.find(n=>n.id===edge.source)).out],strokeDasharray:'6 4',pointerEvents:'none'},data:{preview:true}}))];
 },[baseEdges,graph,dragId,suggested,copyOrigin]);
 const onNodesChange=useCallback(changes=>setNodes(ns=>applyNodeChanges(changes,ns)),[]);
 const onNodeClick=useCallback((e,n)=>selectNode(n.id),[selectNode]);
 const onEdgeClick=useCallback((e,edge)=>selectEdge(edge.id),[selectEdge]);
 const findCandidate=useCallback(n=>{
  const element=[...root.current.querySelectorAll('.react-flow__node')].find(el=>el.dataset.id===n.id);if(!element)return null;
  const rect=element.getBoundingClientRect();let best=null,distance=Infinity;
  for(const edgeElement of root.current.querySelectorAll('.react-flow__edge')){
   const id=edgeElement.dataset.id;if(!canInsertOnEdge(graph,id,n))continue;
   const path=edgeElement.querySelector('.react-flow__edge-path'),matrix=path?.getScreenCTM();if(!matrix)continue;
   const length=path.getTotalLength();
   for(let i=0;i<=32;i++){const point=path.getPointAtLength(length*i/32),x=matrix.a*point.x+matrix.c*point.y+matrix.e,y=matrix.b*point.x+matrix.d*point.y+matrix.f;if(x<rect.left-8||x>rect.right+8||y<rect.top-8||y>rect.bottom+8)continue;const d=Math.hypot(x-(rect.left+rect.right)/2,y-(rect.top+rect.bottom)/2);if(d<distance){best=id;distance=d;}}
  }return best;
 },[graph]);
 const onNodeDrag=useCallback((e,n)=>{if(altCopy.current)return;if(shaken.current)return;if(graph.edges.some(edge=>edge.source===n.id||edge.target===n.id)&&shake.current.push(e.clientX,e.clientY,performance.now())){shaken.current=true;candidate.current=null;setSuggested(null);return;}const id=findCandidate(n);if(candidate.current!==id){candidate.current=id;setSuggested(id);setGraphStatus(id?'Release to insert '+n.data.label+' into this connection.':'Drag a compatible node onto a wire to insert.');}},[findCandidate,setGraphStatus,shakeNode,graph.edges]);
 const onNodeDragStop=useCallback((e,n)=>{setDragId(null);if(altCopy.current){altCopy.current=null;setCopyOrigin(null);duplicateDragged(n.id,n.position);return;}if(shaken.current){shaken.current=false;shakeNode(n.id,n.position);return;}const id=findCandidate(n);candidate.current=null;setSuggested(null);if(id)insertDragged(n.id,n.position,id);else moveNode(n.id,n.position);setGraphStatus('Drag a compatible node onto a wire to insert.');},[moveNode,duplicateDragged,insertDragged,findCandidate,setGraphStatus,shakeNode]);
 const onEdgesChange=useCallback(changes=>{for(const c of changes)if(c.type==='remove')disconnect(c.id);},[disconnect]);
 const onConnect=useCallback(c=>connectPorts(c),[connectPorts]);
 const onReconnect=useCallback((old,c)=>connectPorts(c,old.id),[connectPorts]);
 const isValidConnection=useCallback(c=>!validateConnection(graph,c),[graph]);
 const onConnectStart=useCallback(()=>setGraphStatus('Connect matching types. Existing inputs are replaced safely.'),[setGraphStatus]);
 const onConnectEnd=useCallback((event,state)=>{if(!state.isValid&&state.toNode&&state.fromNode){const msg=validateConnection(graph,{source:state.fromNode.id,target:state.toNode.id,targetHandle:state.toHandle?.id});setGraphStatus(msg||'Choose a compatible input.');if(msg)notify(msg,'error');}else setGraphStatus('Drag a node, or double-click a wire to insert.');},[graph,setGraphStatus,notify]);
 const onEdgeDoubleClick=useCallback((e,edge)=>{e.preventDefault();openAdd(edge.id);},[openAdd]);
 return <div ref={root} style={{width:'100%',height:'100%'}}><ReactFlow nodes={copyOrigin?[...nodes,copyOrigin]:nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes} fitView fitViewOptions={fitOptions} minZoom={.15} maxZoom={2} onNodeDoubleClick={(e,n)=>{if(n.data.kind==='group')openGroup(n.id);}} onNodeClick={onNodeClick} onEdgeClick={onEdgeClick} onPaneClick={clearSelection} onNodesChange={onNodesChange} onNodeDragStart={(e,n)=>{if(e.altKey){const source=graph.nodes.find(node=>node.id===n.id);altCopy.current=n.id;setCopyOrigin({...source,id:'copy-origin-'+n.id,originalId:n.id,data:n.data,selected:false,draggable:false,selectable:false,style:{pointerEvents:'none'}});setDragId(null);return;}altCopy.current=null;setDragId(n.id);shaken.current=false;shake.current.reset();shake.current.push(e.clientX,e.clientY,performance.now());}} onNodeDrag={onNodeDrag} onNodeDragStop={onNodeDragStop} onEdgesChange={onEdgesChange} onConnect={onConnect} isValidConnection={isValidConnection} onReconnect={onReconnect} edgesReconnectable onConnectStart={onConnectStart} onConnectEnd={onConnectEnd} onEdgeDoubleClick={onEdgeDoubleClick} connectionRadius={24} deleteKeyCode={null} colorMode="dark" proOptions={proOptions} preventScrolling selectionOnDrag={false} nodesFocusable edgesFocusable><Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#ffffff13"/></ReactFlow></div>;
});
