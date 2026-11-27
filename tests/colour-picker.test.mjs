import {test} from 'node:test';
import assert from 'node:assert/strict';
import {hexToHSV,hsvToHex,cleanSwatches,SWATCHES} from '../src/colour-picker.js';
test('picker colour conversion preserves preset and arbitrary RGB colours',()=>{
 for(const hex of [...SWATCHES,'#000001','#c4c4c4','#123abc','#b7d92f']){const {h,s,v}=hexToHSV(hex);assert.equal(hsvToHex(h,s,v),hex);}
});
test('saved swatches reject unsafe values, deduplicate and cap storage',()=>{
 assert.deepEqual(cleanSwatches(['#FFFFFF','#ffffff','url(foo)',null,'#12ab34']),['#ffffff','#12ab34']);assert.deepEqual(cleanSwatches({}),[]);assert.equal(cleanSwatches(Array.from({length:100},(_,i)=>'#'+i.toString(16).padStart(6,'0'))).length,48);
});
