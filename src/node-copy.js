import {newNode} from './model.js';
export function copyNodeIntoGraph(graph,source,position){
 if(!source)return graph;if(graph.nodes.length>=60)throw new Error('This graph supports up to 60 nodes.');
 const copy=newNode(source.data.kind,position||{x:source.position.x+45,y:source.position.y+60});copy.data=structuredClone(source.data);copy.data.label=(source.data.label+' copy').slice(0,60);
 return {...graph,nodes:[...graph.nodes,copy]};
}
