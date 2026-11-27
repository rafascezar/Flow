import test from 'node:test';
import assert from 'node:assert/strict';
import {featureStudy} from '../src/examples.js';
import {queueThumbnail,renderProjectThumbnail} from '../src/project-thumbnails.js';
test('thumbnail renders are serial and a failed preview does not block later projects',async()=>{
 let release;const gate=new Promise(resolve=>release=resolve),events=[];
 const first=queueThumbnail(async()=>{events.push('first');await gate;throw new Error('Cannot render this project');});
 const rejected=assert.rejects(first,/Cannot render/);
 const second=queueThumbnail(async()=>{events.push('second');return 'thumbnail';});
 await new Promise(resolve=>setTimeout(resolve,0));assert.deepEqual(events,['first']);release();await rejected;assert.equal(await second,'thumbnail');assert.deepEqual(events,['first','second']);
});

test('Edge Emitter thumbnails draw geometry without starting a graphics engine',async()=>{
 const graph=featureStudy('edgeEmitter');
 let allocations=0,strokes=0;
 const ctx=new Proxy({},{get:(_,key)=>()=>{if(key==='stroke')strokes++;},set:()=>true});
 const savedDocument=globalThis.document;
 globalThis.document={createElement(){
  assert.equal(++allocations,1);
  return {getContext:()=>ctx,toDataURL:()=>'data:image/webp;test'};
 }};
 try{
  assert.equal(await renderProjectThumbnail({document:graph,time:1}),'data:image/webp;test');
  assert.ok(strokes>0);
 }finally{
  if(savedDocument===undefined)delete globalThis.document;
  else globalThis.document=savedDocument;
 }
});
