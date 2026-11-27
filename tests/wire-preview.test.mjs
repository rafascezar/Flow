import {test} from 'node:test';
import assert from 'node:assert/strict';
import {starter,newNode} from '../src/model.js';
import {wirePreview} from '../src/wire-preview.js';
test('insertion preview shows both proposed wires without changing the document',()=>{
 const g=starter(),node=newNode('outline',{x:0,y:0},'loose');g.nodes.push(node);const before=JSON.stringify(g),edge=g.edges.find(e=>e.target==='deform1'&&e.targetHandle==='shape'),p=wirePreview(g,node.id,edge.id);assert.deepEqual(p.removed,[edge.id]);assert.equal(p.added.length,2);assert.ok(p.added.some(e=>e.source===edge.source&&e.target===node.id));assert.ok(p.added.some(e=>e.source===node.id&&e.target===edge.target));assert.equal(JSON.stringify(g),before);
});
test('shake preview marks all detached wires and previews the surviving bypass connection',()=>{
 const g=starter(),p=wirePreview(g,'deform1',null,true);assert.equal(p.removed.length,g.edges.filter(e=>e.source==='deform1'||e.target==='deform1').length);assert.equal(p.added.length,1);assert.equal(p.added[0].source,'copy1');assert.equal(p.added[0].target,'optical1');assert.equal(wirePreview(g,null,null).added.length,0);
});
