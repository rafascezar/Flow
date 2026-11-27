import {test} from 'node:test';
import assert from 'node:assert/strict';
import {REGISTRY} from '../src/model.js';
import {ICONS} from '../src/node-icons.js';
test('every visible node has a distinct icon and legacy nodes retain valid icons',()=>{
 const seen=new Map();for(const [kind,definition] of Object.entries(REGISTRY)){const icon=ICONS[definition.icon];assert.ok(icon,kind+' needs an icon');if(definition.hidden)continue;assert.ok(!seen.has(icon),kind+' shares an icon with '+seen.get(icon));seen.set(icon,kind);}assert.equal(seen.size,Object.values(REGISTRY).filter(d=>!d.hidden).length);
});
