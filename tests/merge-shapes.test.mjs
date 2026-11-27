import test from 'node:test';
import assert from 'node:assert/strict';
import {newNode,connect,evaluate,cleanGraph} from '../src/model.js';

function fixture() {
 const nodes=[newNode('shapes',undefined,'source'),newNode('edgeEmitter',undefined,'emitter'),
  newNode('mergeShapes',undefined,'merge'),newNode('optical',undefined,'light'),newNode('output',undefined,'out')];
 nodes[1].data.params.distribution='corners';
 let graph={version:1,nodes,edges:[],preview:'out',duration:6};
 for(const [source,target,targetHandle] of [
  ['source','emitter','shape'],['source','merge','a'],['emitter','merge','b'],
  ['merge','light','shape'],['light','out','image'],
 ]) graph=connect(graph,{source,target,targetHandle});
 return graph;
}

test('Merge Shapes passes the source and animated trails to a single renderer',()=>{
 const graph=cleanGraph(fixture());
 const direct=evaluate(graph,'source',1).value.shapes[0];
 const result=evaluate(graph,'out',1);
 assert.equal(result.error,null);
 assert.equal(result.animated,true);
 const [original,...particles]=result.value.layers[0].shapes;
 assert.deepEqual(original.points,direct.points);
 assert.deepEqual(original.colour,direct.colour);
 assert.ok(particles.length>=4);
 assert.ok(particles.every(path=>!path.closed));
 assert.notDeepEqual(evaluate(graph,'out',1.5).value,result.value);
});

test('Merge Shapes preserves separate identities and bypass passes through A',()=>{
 let graph=fixture();
 graph={...graph,edges:graph.edges.filter(edge=>!(edge.target==='merge'&&edge.targetHandle==='b'))};
 graph=connect(graph,{source:'source',target:'merge',targetHandle:'b'});
 const [a,b]=evaluate(graph,'merge').value.shapes;
 assert.deepEqual(a.points,b.points);
 assert.notEqual(a.instance,b.instance);
 assert.notEqual(a.objectInstance,b.objectInstance);
 graph.nodes.find(node=>node.id==='merge').data.bypassed=true;
 assert.deepEqual(evaluate(graph,'merge').value,evaluate(graph,'source').value);
});
