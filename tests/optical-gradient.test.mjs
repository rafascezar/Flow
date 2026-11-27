import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../src/gpu/node-drivers.js';
import {fragments} from '../src/gpu/shaders.js';
import {opticalColourSurface} from '../src/optical-colour-surface.js';
test('Optical gradient composition leaves GPU contour shader unchanged',()=>{
 assert.ok(!fragments.optical.includes('vec3 paint='));
 const ramp=fragments.optical.slice(fragments.optical.indexOf('vec3 palette(float t)'),fragments.optical.indexOf('vec3 sourceColour'));
 assert.ok(!ramp.includes('uNodePalette'));
});
test('Optical post colour samples gradient and preserves material alpha; other backends pass through',()=>{
 const calls=[],canvases=[];const old=globalThis.document;
 globalThis.document={createElement(){const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(p){this.pixels=p.data;},drawImage(...args){calls.push([this.globalCompositeOperation,...args]);}};const canvas={getContext:()=>ctx};canvases.push(canvas);return canvas;}};
 const source={},layer={kind:'optical',palette:{modern:true,mode:'linear',angle:0,stops:[{colour:'#ff0000',position:0},{colour:'#0000ff',position:1}]},params:{},shapes:[]};
 try{assert.equal(opticalColourSurface({cpu:true,canvas:source},layer,0,100,100),source);assert.equal(opticalColourSurface({canvas:source},{...layer,kind:'fluid'},0,100,100),source);const result=opticalColourSurface({canvas:source},layer,0,100,100);assert.notEqual(result,source);assert.deepEqual(calls.map(c=>c[0]),[undefined,'multiply','destination-in']);const pixels=canvases[1].getContext().pixels;assert.deepEqual([...pixels.slice(0,4)],[255,0,0,255]);assert.deepEqual([...pixels.slice(127*4,128*4)],[0,0,255,255]);}finally{globalThis.document=old;}
});
