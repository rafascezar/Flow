import {test} from 'node:test';
import assert from 'node:assert/strict';
import {starter,newNode,evaluate,REGISTRY,cleanGraph,connect} from '../src/model.js';
import {sampleSignal} from '../src/signals.js';
test('Wave and Displace reproduce legacy Deform at arbitrary times with the same mask',()=>{
 const graph=starter(),legacy=structuredClone(graph),n=legacy.nodes.find(n=>n.id==='deform1');n.data=newNode('deform').data;legacy.edges=legacy.edges.filter(e=>e.source!=='wave1');
 for(const t of [0,.73,4.21]){const a=evaluate(graph,'deform1',t),b=evaluate(legacy,'deform1',t);assert.equal(a.error,null);assert.equal(b.error,null);for(let i=0;i<a.value.shapes.length;i++)for(let j=0;j<a.value.shapes[i].points.length;j++)for(let k=0;k<2;k++)assert.ok(Math.abs(a.value.shapes[i].points[j][k]-b.value.shapes[i].points[j][k])<1e-8);}
 assert.equal(REGISTRY.deform.hidden,true);assert.equal(graph.nodes.find(n=>n.id==='deform1').data.kind,'displace');assert.equal(evaluate(cleanGraph(legacy)).error,null);
});
test('Wave supports all sampling domains, waveforms, shared consumers and explicit time',()=>{
 let g=starter();for(const domain of ['spatial','path','copy','uniform'])for(const wave of ['sine','triangle','square','sawtooth']){const n=g.nodes.find(n=>n.id==='wave1');n.data.params={...n.data.params,domain,wave,min:-2,max:3};const value=evaluate(g,'wave1',.4).value;assert.ok(value.contexts.includes(domain));for(const context of [{position:[100,200],u:.1,index:1,time:0},{position:[600,700],u:.8,index:4,time:2}]){const v=sampleSignal(value,context);assert.ok(v>=-2&&v<=3);}}
 const wave=g.nodes.find(n=>n.id==='wave1');wave.data.params.domain='spatial';wave.data.params.wave='sine';
 const time=newNode('time',{x:0,y:0},'time1');time.data.params.speed=0;g.nodes.push(time);g=connect(g,{source:'time1',target:'wave1',targetHandle:'time'});g=connect(g,{source:'wave1',target:'palette1',targetHandle:'value'});assert.deepEqual(evaluate(g,'wave1',0).value.value,evaluate(g,'wave1',3).value.value);assert.equal(evaluate(g).error,null);assert.equal(evaluate(cleanGraph(g)).error,null);
});
