import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newNode,evaluate} from '../src/model.js';
import {sampleSignal} from '../src/signals.js';
function descriptor(kind,frequency){const n=newNode(kind,{x:0,y:0},'n');Object.assign(n.data.params,{frequency,speed:0});return evaluate({nodes:[n],edges:[],preview:'n',duration:6,version:1},'n').value;}
test('Noise and Wave spatial frequencies retain the centre sample while changing surrounding detail',()=>{
 for(const kind of ['noise','wave']){const a=descriptor(kind,.5),b=descriptor(kind,3.7);assert.ok(Math.abs(sampleSignal(a,{position:[960,540]})-sampleSignal(b,{position:[960,540]}))<1e-12,kind);assert.notEqual(sampleSignal(a,{position:[300,200]}),sampleSignal(b,{position:[300,200]}));}
});
