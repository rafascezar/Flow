import {test} from 'node:test';
import assert from 'node:assert/strict';
import {starter,newNode,evaluate,cleanGraph,connect} from '../src/model.js';
import {sampleColour,cleanStops} from '../src/colour.js';
const context={position:[960,540],time:0};
test('Colour is shared by Optical and Fluid, preserves opacity and overrides local defaults',()=>{
 let g=starter();g.edges=g.edges.filter(e=>!(e.target==='optical1'&&e.targetHandle==='palette'));const c=newNode('colour',{x:0,y:0},'colour1');c.data.params.colour='#ff3300';c.data.params.opacity=.4;const f=newNode('fluid',{x:0,y:0},'fluid1');g.nodes.push(c,f);g=connect(g,{source:'copy1',target:'fluid1',targetHandle:'shape'});for(const target of ['optical1','fluid1']){g=connect(g,{source:c.id,target,targetHandle:'palette'});const layer=evaluate(g,target).value.layers[0];assert.deepEqual(sampleColour(layer.palette,context),[255,51,0]);assert.equal(layer.opacity,.4);}assert.equal(evaluate(cleanGraph(g)).error,null);
});
test('new renderers are neutral while old unconnected blue palettes survive migration',()=>{
 const g=starter();g.edges=g.edges.filter(e=>!(e.target==='optical1'&&e.targetHandle==='palette'));let layer=evaluate(g).value.layers[0];assert.deepEqual(sampleColour(layer.palette,context),[255,255,255]);const n=g.nodes.find(n=>n.id==='optical1');delete n.data.params.localColour;delete n.data.params.localOpacity;delete n.data.params.legacyPalette;delete n.data.params.colourSource;const old=cleanGraph(g);layer=evaluate(old).value.layers[0];assert.deepEqual(layer.palette.colors,['#071678','#147aff','#cbf8ff']);assert.equal(old.nodes.find(n=>n.id==='optical1').data.params.legacyPalette,true);
});
test('positioned stops, interpolation, repeat and field/value mappings share one sampler',()=>{
 const p={colors:['#000000','#000000','#000000'],stops:cleanStops([{colour:'#ffffff',position:1},{colour:'#ff0000',position:.25},{colour:'#000000',position:0}]),mapping:{type:'signal',value:.25}};assert.deepEqual(sampleColour(p,context),[255,0,0]);p.mapping={type:'signal',value:1.25};assert.deepEqual(sampleColour({...p,repeat:'repeat'},context),[255,0,0]);assert.deepEqual(sampleColour({...p,repeat:'clamp'},context),[255,255,255]);assert.deepEqual(sampleColour({...p,repeat:'mirror'},context),[255,170,170]);
 assert.throws(()=>cleanStops([{colour:'url(evil)',position:0},{colour:'#ffffff',position:1}]));assert.throws(()=>cleanStops(Array(17).fill({colour:'#ffffff',position:0})));
});
test('editable gradient stops round-trip and unsorted stop edits evaluate in position order',()=>{
 const g=starter(),n=newNode('palette',{x:0,y:0},'gradient2');n.data.params.stops=[{colour:'#ffffff',position:1},{colour:'#ff0000',position:.5},{colour:'#000000',position:0}];g.nodes.push(n);const value=evaluate(g,n.id).value;assert.deepEqual(value.stops.map(s=>s.position),[0,.5,1]);assert.deepEqual(cleanGraph(g).nodes.find(n=>n.id==='gradient2').data.params.stops,value.stops);
});
