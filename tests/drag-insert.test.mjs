import {test} from 'node:test';
import assert from 'node:assert/strict';
import {starter,newNode,insertOnEdge,canInsertOnEdge,evaluate,createHistory} from '../src/model.js';
test('inserting an existing modifier preserves its optional drivers and is one undo step',()=>{
 const g=starter(),n=newNode('outline',{x:200,y:200},'insert'),edge=g.edges.find(e=>e.target==='deform1'&&e.targetHandle==='shape');g.nodes.push(n);const history=createHistory(g),moved={...n,position:{x:800,y:100}};
 assert.equal(canInsertOnEdge(g,edge.id,moved),true);const next=insertOnEdge(g,edge.id,moved);history.record(next);assert.equal(next.nodes.length,g.nodes.length);assert.equal(next.edges.length,g.edges.length+1);assert.equal(next.nodes.filter(n=>n.id==='insert').length,1);assert.equal(next.edges.find(e=>e.target==='deform1'&&e.targetHandle==='shape').source,'insert');assert.equal(evaluate(next).error,null);assert.deepEqual(history.undo(),g);assert.deepEqual(history.redo(),next);
 assert.equal(canInsertOnEdge(next,next.edges[0].id,moved),false);assert.equal(canInsertOnEdge(g,edge.id,newNode('palette')),false);
});
