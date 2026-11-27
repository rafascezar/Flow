import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderDraft} from '../src/render.js';
test('startup draft draws nested material geometry without allocating rendering engines',()=>{
 const calls=[];const ctx=new Proxy({},{get:(_,key)=> (...args)=>calls.push([key,...args]),set:()=>true});
 const shape={points:[[0,0],[20,0],[20,20]],closed:true,fill:true,fillRule:'evenodd'};
 const before=globalThis.document;globalThis.document={createElement(){throw new Error('Draft allocated a rendering engine');}};
 try{renderDraft(ctx,{type:'image',background:'#000',layers:[{kind:'fluid',material:{},shapes:[shape],backgroundImage:{layers:[{shapes:[{...shape,fill:false}]}]}}]});}finally{globalThis.document=before;}
 assert.equal(calls.filter(c=>c[0]==='fill').length,1);assert.equal(calls.filter(c=>c[0]==='stroke').length,1);assert.equal(calls.filter(c=>c[0]==='save').length,calls.filter(c=>c[0]==='restore').length);
});
