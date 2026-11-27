import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cleanStops,sampleColour,sampleColourOpacity,hasStopOpacity,nativeColour} from '../src/colour.js';
import {newNode,cleanGraph,evaluate} from '../src/model.js';
test('gradient stop alpha is validated, interpolated and retained in saved nodes',()=>{
 const stops=cleanStops([{colour:'#ff0000',position:0,opacity:0},{colour:'#0000ff',position:1,opacity:1}]);const palette={modern:true,mode:'linear',angle:0,stops,colors:['#ff0000','#0000ff']};assert.equal(hasStopOpacity(palette),true);assert.equal(sampleColourOpacity(palette,{position:[0,540]}),0);assert.ok(Math.abs(sampleColourOpacity(palette,{position:[960,540]})-.5)<.003);assert.equal(sampleColourOpacity(palette,{position:[1920,540]}),1);assert.throws(()=>cleanStops([{colour:'#fff000',position:0,opacity:2},{colour:'#fff000',position:1}]));const node=newNode('colour',{x:0,y:0},'c');Object.assign(node.data.params,{mode:'linear',stops});const g=cleanGraph({version:1,nodes:[node],edges:[],preview:'c',duration:6});assert.deepEqual(evaluate(g).value.stops,stops);
});
test('angular and diamond gradient modes evaluate actual distinct spatial coordinates',()=>{
 for(const mode of ['angular','diamond']){const n=newNode('colour',{x:0,y:0},'c');n.data.params.mode=mode;const p=nativeColour(n.data.params);assert.notDeepEqual(sampleColour(p,{position:mode==='angular'?[1920,540]:[960,540]}),sampleColour(p,{position:[960,1080]}));const g=cleanGraph({version:1,nodes:[n],edges:[],preview:'c',duration:6});assert.equal(g.nodes[0].data.params.mode,mode);}
});
