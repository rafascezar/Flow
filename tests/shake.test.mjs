import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createFlickDetector} from '../src/flick.js';
import {starter,shakeDisconnect,evaluate,createHistory,insertOnEdge} from '../src/model.js';
test('quick flick requires travel and speed, works in any direction and fires once',()=>{
 const d=createFlickDetector();for(let i=0;i<20;i++)assert.equal(d.push(i*10,0,i*30),false);
 d.reset();d.push(0,0,0);assert.equal(d.push(5,0,30),false);assert.equal(d.push(110,0,60),true);assert.equal(d.push(220,0,100),false);
 d.reset();d.push(0,0,0);assert.equal(d.push(-80,-80,60),true);
 d.reset();d.push(0,0,0);assert.equal(d.push(200,0,500),false);
 d.reset();for(let i=0;i<10;i++)assert.equal(d.push(i%2*30,0,i*30),false);
});
test('shake detaches a modifier, reconnects neighbours and restores everything on undo',()=>{
 const g=starter(),h=createHistory(g),next=shakeDisconnect(g,'deform1',{x:30,y:40});h.record(next);assert.equal(next.edges.some(e=>e.source==='deform1'||e.target==='deform1'),false);assert.equal(next.edges.find(e=>e.target==='optical1'&&e.targetHandle==='shape').source,'copy1');assert.equal(next.nodes.find(n=>n.id==='deform1').data.bypassed,false);assert.equal(evaluate(next).error,null);assert.deepEqual(h.undo(),g);
 const edge=next.edges.find(e=>e.target==='optical1'&&e.targetHandle==='shape'),node=next.nodes.find(n=>n.id==='deform1'),inserted=insertOnEdge(next,edge.id,node);assert.equal(inserted.nodes.find(n=>n.id==='deform1').data.bypassed,false);
});
