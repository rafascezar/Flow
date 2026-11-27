import {test} from 'node:test';
import assert from 'node:assert/strict';
import {starter,createHistory} from '../src/model.js';
import {copyNodeIntoGraph} from '../src/node-copy.js';
test('node copies preserve independent data, leave original position and wiring, and undo atomically',()=>{
 const g=starter(),source=g.nodes.find(n=>n.id==='circle1'),before=structuredClone(g),h=createHistory(g),next=copyNodeIntoGraph(g,source,{x:500,y:600}),copy=next.nodes.at(-1);h.record(next);assert.notEqual(copy.id,source.id);assert.deepEqual(copy.position,{x:500,y:600});assert.deepEqual(copy.data.params,source.data.params);assert.deepEqual(next.edges,g.edges);copy.data.params.radius=42;assert.notEqual(source.data.params.radius,42);assert.deepEqual(g,before);assert.deepEqual(h.undo(),g);
});
