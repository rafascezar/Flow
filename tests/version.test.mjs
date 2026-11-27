import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {formatVersion,releaseForFingerprint} from '../src/version.js';
import {sourceFingerprint,withReleaseVersion} from '../scripts/release-version.mjs';

test('Flow releases start at 2.0 and advance as 2.01, 2.02 without consuming unchanged builds',()=>{
 const a='a'.repeat(64),b='b'.repeat(64),c='c'.repeat(64);
 const initial=releaseForFingerprint({major:2,revision:0,fingerprint:null},a);
 assert.equal(formatVersion(initial),'2.0');assert.deepEqual(releaseForFingerprint(initial,a),initial);
 const second=releaseForFingerprint(initial,b);assert.equal(formatVersion(second),'2.01');
 assert.deepEqual(releaseForFingerprint(second,b),second);
 assert.equal(formatVersion(releaseForFingerprint(second,c)),'2.02');
 assert.equal(formatVersion({major:2,revision:9}),'2.09');assert.equal(formatVersion({major:2,revision:10}),'2.10');
 assert.throws(()=>formatVersion({major:2,revision:-1}));
});

test('release fingerprints ignore generated output, dependencies, secrets and their own state',async()=>{
 const root=await mkdtemp(join(tmpdir(),'flow-fingerprint-'));
 try{
  await mkdir(join(root,'src'));await writeFile(join(root,'src/app.js'),'source');
  const original=await sourceFingerprint(root);
  for(const dir of ['dist','node_modules','.git','.build']){await mkdir(join(root,dir));await writeFile(join(root,dir,'generated'),'ignored');}
  await writeFile(join(root,'release.json'),'generated state');await writeFile(join(root,'.env'),'private local settings');
  assert.equal(await sourceFingerprint(root),original);
  await writeFile(join(root,'src/app.js'),'changed source');assert.notEqual(await sourceFingerprint(root),original);
  const changed=await sourceFingerprint(root);
  await mkdir(join(root,'docs/handoff'),{recursive:true});await writeFile(join(root,'docs/handoff/release.md'),'release guidance');
  assert.notEqual(await sourceFingerprint(root),changed);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('only successful changed-source builds persist the next release and failed builds roll back',async()=>{
 const root=await mkdtemp(join(tmpdir(),'flow-release-'));
 try{
  const path=join(root,'release.json');await writeFile(path,JSON.stringify({major:2,revision:0,fingerprint:null}));
  await writeFile(join(root,'app.js'),'first');
  await withReleaseVersion(root,async version=>assert.equal(formatVersion(version),'2.0'));
  const initial=await readFile(path,'utf8');
  await writeFile(join(root,'app.js'),'second');
  await assert.rejects(withReleaseVersion(root,async version=>{assert.equal(formatVersion(version),'2.01');throw new Error('Build failed');}));
  assert.equal(await readFile(path,'utf8'),initial);
  await withReleaseVersion(root,async version=>assert.equal(formatVersion(version),'2.01'));
  const second=await readFile(path,'utf8');
  await withReleaseVersion(root,async version=>assert.equal(formatVersion(version),'2.01'));
  assert.equal(await readFile(path,'utf8'),second);
 }finally{await rm(root,{recursive:true,force:true});}
});
