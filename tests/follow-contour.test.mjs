import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanGraph,connect,createEvaluator,newNode} from '../src/model.js';

test('Follow Contour attaches a chosen point and reproduces motion after seeking',()=>{
 const stamp=newNode('shapes',undefined,'stamp');
 Object.assign(stamp.data.params,{x:500,y:500,radius:80});
 const guide=newNode('shapes',undefined,'guide');
 Object.assign(guide.data.params,{x:1000,y:500,radius:200});
 const follower=newNode('followContour',undefined,'follow');
 Object.assign(follower.data.params,{count:4,anchor:25,speed:25});
 let graph={version:1,name:'Follow test',nodes:[stamp,guide,follower],edges:[],preview:'follow',duration:5};
 for(const source of ['stamp','guide'])graph=connect(graph,{source,target:'follow',targetHandle:source==='stamp'?'shape':'guide'});
 graph=cleanGraph(JSON.parse(JSON.stringify(graph)));
 const evaluator=createEvaluator();
 const read=time=>evaluator.evaluate(graph,graph.preview,time);
 const first=read(0);
 assert.equal(first.error,null);
 assert.equal(first.animated,true);
 assert.equal(first.value.shapes.length,4);
 const route=evaluator.evaluate(graph,'guide',0).value.shapes[0].points[0];
 assert.ok(first.value.shapes[0].points.some(([x,y])=>Math.hypot(x-route[0],y-route[1])<1));
 assert.notDeepEqual(first.value,read(.5).value);
 assert.deepEqual(first.value,read(0).value);
});
