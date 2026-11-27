import {test} from 'node:test';
import assert from 'node:assert/strict';
import {starter,newNode,removeGraphNode,evaluate,createHistory} from '../src/model.js';
test('deleting unrelated nodes retains the preview pin',()=>{
 const g=starter();g.nodes.push(newNode('noise',{x:0,y:0},'unused'));const next=removeGraphNode(g,'unused');assert.equal(next.preview,g.preview);assert.equal(evaluate(next).error,null);
});
test('deleting a chain modifier reconnects neighbours and remains one undo step',()=>{
 const g=starter(),h=createHistory(g),next=removeGraphNode(g,'deform1');h.record(next);assert.equal(next.preview,'output1');assert.equal(next.edges.find(e=>e.target==='optical1'&&e.targetHandle==='shape').source,'copy1');assert.equal(evaluate(next).error,null);assert.deepEqual(h.undo(),g);
});
test('deleting a pinned node recovers to an evaluable remaining image or shape',()=>{
 const g=starter();g.preview='deform1';let next=removeGraphNode(g,'deform1');assert.equal(next.preview,'output1');next=removeGraphNode(next,'output1');assert.ok(next.preview);assert.equal(evaluate(next).error,null);assert.equal(next.preview,'optical1');next=removeGraphNode({version:1,nodes:[newNode('noise',{x:0,y:0},'only')],edges:[],preview:'only',duration:6},'only');assert.equal(next.preview,null);assert.equal(next.nodes.length,0);
});
