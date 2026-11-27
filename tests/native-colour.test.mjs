import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newNode,connect,evaluate,cleanGraph,REGISTRY} from '../src/model.js';
import {sampleColour} from '../src/colour.js';
const ctx={position:[960,540],time:0,index:0};
function graph(){const nodes=['shapes','outline','displace','optical','output','colour'].map(kind=>newNode(kind,{x:0,y:0},kind));let g={version:1,name:'Paint',nodes,edges:[],preview:'output',duration:6};for(const [source,target,handle]of [['shapes','outline','shape'],['outline','displace','shape'],['displace','optical','shape'],['optical','output','image']])g=connect(g,{source,target,targetHandle:handle});return g;}
test('native fill colour survives Outline and Displace and is inherited by Optical',()=>{
 const g=graph();g.nodes.find(n=>n.id==='shapes').data.params.fillColour='#ff0000';let layer=evaluate(g).value.layers[0];assert.deepEqual(sampleColour(layer.palette,ctx),[255,0,0]);assert.equal(layer.shapes[0].fill,false);assert.equal(layer.shapes[0].width,48);assert.equal(evaluate(cleanGraph(g)).error,null);
 g.nodes.find(n=>n.id==='outline').data.params.overrideColour=true;g.nodes.find(n=>n.id==='outline').data.params.strokeColour='#00ff00';layer=evaluate(g).value.layers[0];assert.deepEqual(sampleColour(layer.palette,ctx),[0,255,0]);
});
test('connected Colour replaces native paint and renderer override takes precedence',()=>{
 let g=graph();g.nodes.find(n=>n.id==='colour').data.params.colour='#0000ff';g=connect(g,{source:'colour',target:'shapes',targetHandle:'fillColour'});assert.deepEqual(sampleColour(evaluate(g).value.layers[0].palette,ctx),[0,0,255]);g.nodes.find(n=>n.id==='optical').data.params.colourSource='local';g.nodes.find(n=>n.id==='optical').data.params.localColour='#ffffff';assert.deepEqual(sampleColour(evaluate(g).value.layers[0].palette,ctx),[255,255,255]);g=connect(g,{source:'colour',target:'optical',targetHandle:'palette'});assert.deepEqual(sampleColour(evaluate(g).value.layers[0].palette,ctx),[0,0,255]);
});
test('unified Colour supports solid, linear and radial gradients and preserves saved stop data',()=>{
 let g=graph(),n=g.nodes.find(n=>n.id==='colour');assert.equal(REGISTRY.palette.hidden,true);n.data.params.mode='radial';n.data.params.stops=[{colour:'#000000',position:0},{colour:'#ffffff',position:1}];let c=evaluate(g,'colour').value;assert.deepEqual(sampleColour(c,ctx),[0,0,0]);assert.deepEqual(sampleColour(c,{...ctx,position:[1920,540]}),[255,255,255]);n.data.params.mode='linear';n.data.params.angle=0;c=evaluate(g,'colour').value;assert.deepEqual(sampleColour(c,{...ctx,position:[0,540]}),[0,0,0]);assert.deepEqual(sampleColour(c,{...ctx,position:[1920,540]}),[255,255,255]);assert.deepEqual(cleanGraph(g).nodes.find(n=>n.id==='colour').data.params.stops,n.data.params.stops);
});
