import {test} from 'node:test';
import assert from 'node:assert/strict';
import {REGISTRY,newNode,starter,connect,evaluate,cleanGraph,createHistory} from '../src/model.js';
test('every node can be disabled without evaluating missing required inputs, and state survives import',()=>{
 for(const kind of Object.keys(REGISTRY)){const n=newNode(kind,{x:0,y:0},'node');n.data.bypassed=true;if(kind==='bitmap')n.data.image='data:image/png;base64,AA==';const g={version:1,nodes:[n],edges:[],preview:n.id,duration:6};assert.equal(evaluate(g).error,null,kind);assert.equal(cleanGraph(g).nodes[0].data.bypassed,true,kind);}
});
test('disabled signal drivers restore local parameter values without removing wiring',()=>{
 let g=starter();const noise=newNode('noise',{x:0,y:0},'noise');noise.data.bypassed=true;g.nodes.push(noise);const baseline=evaluate(g,'circle1').value;g=connect(g,{source:'noise',target:'circle1',targetHandle:'param:radius'});assert.deepEqual(evaluate(g,'circle1').value,baseline);assert.ok(g.edges.some(e=>e.source==='noise'));const h=createHistory(g);h.record({...g,nodes:g.nodes.map(n=>n.id==='noise'?{...n,data:{...n.data,bypassed:false}}:n)});assert.deepEqual(h.undo(),g);
});
test('disabled effects pass the preceding stack through and ignore their own mask',()=>{
 const a=newNode('spread',{x:0,y:0},'a'),b=newNode('venetian',{x:0,y:0},'b');b.data.bypassed=true;let g={version:1,nodes:[a,b],edges:[],preview:'b',duration:6};g=connect(g,{source:'a',target:'b',targetHandle:'effects'});assert.deepEqual(evaluate(g).value.items.map(e=>e.kind),['spread']);
});
test('disabled shapes and renderers stop contributing while the rest of the graph stays valid',()=>{
 for(const id of ['circle1','optical1','output1']){const g=starter();g.nodes.find(n=>n.id===id).data.bypassed=true;const res=evaluate(g);assert.equal(res.error,null);assert.equal(res.value.layers.length,0);}
});
