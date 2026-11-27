import test from 'node:test';import assert from 'node:assert/strict';
import {CPUEngine} from '../src/cpu-renderer.js';import {featureStudy} from '../src/examples.js';import {createEvaluator,evaluate,newNode} from '../src/model.js';
import {RenderSession} from '../src/gpu-renderer.js';
function setup(){const engine=new CPUEngine({}),w=64,h=36,data=new Float32Array(w*h);engine.configure(16/9,w);for(let y=0;y<h;y++)for(let x=0;x<w;x++)data[y*w+x]=Math.hypot((x+.5)/w*16/9-8/9,(y+.5)/h-.5)-.13;engine.setSource({width:w,height:h,data},true);engine.nodeLayer=evaluate(featureStudy('fluid')).value.layers[0];return engine;}
test('fallback fluid advects dye and velocity, and reset/replay is deterministic',()=>{const e=setup(),settings=e.nodeLayer.params;for(let i=0;i<60;i++)e.step(settings,1/60);assert.ok(e.dye.some(v=>v>.01));assert.ok(e.vx.some(v=>Math.abs(v)>.01));const dye=e.dye.slice(),vx=e.vx.slice();e.reset();for(let i=0;i<60;i++)e.step(settings,1/60);assert.deepEqual(e.dye,dye);assert.deepEqual(e.vx,vx);});
test('fluid seed, direction, lifetime and emission change the simulated result',()=>{const base=setup(),changed=setup(),a=base.nodeLayer.params,b={...a,seed:323,direction:'upward'};changed.nodeLayer={...changed.nodeLayer,params:{...b,emission:5,lifetime:.3}};for(let i=0;i<30;i++){base.step(a,1/60);changed.step(b,1/60);}assert.notDeepEqual(base.dye,changed.dye);assert.notDeepEqual(base.vx,changed.vx);assert.ok(changed.dye.every(Number.isFinite));});

test('Fluid keeps cached steps after disconnected edits and replays after a solver edit',()=>{
 const graph=featureStudy('fluid');
 const extra=newNode('shapes',{x:0,y:0},'disconnected');
 graph.nodes=[...graph.nodes,extra];
 const fluid=graph.nodes.find(node=>node.data.kind==='fluid');
 const session=new RenderSession();
 const calls={resets:0,steps:0};
 const engine={
  cpu:true,base:()=>({}),
  reset(){calls.resets++;},
  step(){calls.steps++;},
 };
 const evaluator=createEvaluator();
 const entry={engine,evaluator:createEvaluator(),resolution:Number(fluid.data.params.resolution)||256,step:0};
 session.entry=()=>entry;
 session.source=()=>{};
 const at=(document,time)=>{
  const result=evaluator.evaluate(document,document.preview,time);
  assert.equal(result.error,null);
  return result.value.layers.find(layer=>layer.kind==='fluid');
 };
 const draw=(document,time,options={})=>session.drawFrame(null,at(document,time),time,{
  preview:true,skipRender:true,...options,
 });
 const edit=(document,node,key,value)=>({...document,nodes:document.nodes.map(item=>
  item.id===node.id?{...item,data:{...item.data,params:{...item.data.params,[key]:value}}}:item
 )});

 assert.equal(draw(graph,4.5,{maxSteps:Infinity}).frame,270);
 Object.assign(calls,{resets:0,steps:0});
 const disconnected=edit(graph,extra,'radius',600);
 assert.equal(draw(disconnected,271/60).frame,271);
 assert.deepEqual(calls,{resets:0,steps:1});

 Object.assign(calls,{resets:0,steps:0});
 const connected=edit(disconnected,fluid,'viscosity',0.9);
 assert.equal(draw(connected,272/60).ready,false);
 assert.deepEqual(calls,{resets:1,steps:6});
 assert.equal(draw(connected,272/60,{maxSteps:Infinity}).frame,272);
 assert.deepEqual(calls,{resets:1,steps:272});
});
