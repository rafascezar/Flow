import test from 'node:test';
import assert from 'node:assert/strict';
import {emitEdges} from '../src/edge-emitter.js';
import {createEvaluator, evaluate, cleanGraph} from '../src/model.js';
import {featureStudy} from '../src/examples.js';

const context = {index:0,count:1,instance:''};
const line = {closed:false,points:[[0,0],[1000,0]],opacity:1};
function emit(overrides, time = 0) {
 const params = {count:1,mode:'both',seed:7,lifetime:2,stick:0,direction:100,
  followSpeed:100,launchSpeed:50,trailLength:2,width:5,...overrides};
 return emitEdges([line],params,key => params[key],time,context,'emitter');
}

test('Edge Emitter releases along the tangent or normal and can stay on the edge', () => {
 const birth = emit({}, -1)[0].origin;
 const normal = emit({}, 0).at(-1).origin;
 const tangent = emit({direction:0}, 0).at(-1).origin;
 assert.deepEqual(normal, [birth[0],-50]);
 assert.deepEqual(tangent, [birth[0]+50,0]);
 assert.equal(emit({stick:100},0).at(-1).origin[1],0);
 const [trail] = emit({stick:25},0);
 assert.equal(trail.points[0][1],0);
 assert.equal(trail.points.at(-2)[1],0);
 assert.equal(trail.points.at(-1)[1],-25);
});

test('Edge Emitter supports both output modes, bounded paths and empty geometry', () => {
 assert.equal(emit({mode:'particles'}).length,1);
 assert.equal(emit({mode:'trails'}).length,1);
 assert.ok(emit({count:64}).length<=128);
 assert.deepEqual(emitEdges([{closed:false,points:[[1,1],[1,1]]}],{},()=>0,0,context,'empty'),[]);
});

test('Edge Emitter survives graph import and reproduces Optical output after seeking', () => {
 const graph = cleanGraph(JSON.parse(JSON.stringify(featureStudy('edgeEmitter'))));
 const evaluator = createEvaluator();
 const first = evaluator.evaluate(graph,graph.preview,0.5);
 assert.equal(first.error,null);
 assert.equal(first.animated,true);
 assert.ok(first.value.layers[0].shapes.length>0);
 assert.notDeepEqual(evaluator.evaluate(graph,graph.preview,1.25).value,first.value);
 assert.deepEqual(evaluator.evaluate(graph,graph.preview,0.5).value,first.value);
 assert.deepEqual(evaluate(graph,graph.preview,0.5).value,first.value);
});

test('corner presets synchronize four corner particles and four edge midpoints', () => {
 const shape={closed:true,points:[[0,0],[100,0],[100,60],[0,60]]};
 const run=(distribution,time)=>{
  const params={distribution,count:1,mode:'particles',seed:42,lifetime:2,stick:100,
   direction:0,followSpeed:10,launchSpeed:0,trailLength:1,width:4};
  return emitEdges([shape],params,key=>params[key],time,context,'emitter').map(part=>part.origin);
 };
 assert.deepEqual(run('corners',0),shape.points);
 assert.deepEqual(run('cornersAndSides',0),[[0,0],[50,0],[100,0],[100,30],[100,60],[50,60],[0,60],[0,30]]);
 assert.deepEqual(run('corners',1),[[10,0],[100,10],[90,60],[0,50]]);
});
