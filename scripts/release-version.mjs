import {createHash} from 'node:crypto';
import {readFile,writeFile,readdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {releaseForFingerprint} from '../src/version.js';

const ignoredDirectories=new Set(['.git','node_modules','dist','.build','.wrangler','__pycache__']);
export async function sourceFingerprint(root){
 const hash=createHash('sha256');
 async function visit(relative=''){
  const entries=(await readdir(resolve(root,relative),{withFileTypes:true})).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
  for(const entry of entries){
   const path=relative?relative+'/'+entry.name:entry.name;
   if(entry.isSymbolicLink()||ignoredDirectories.has(entry.name)||!relative&&['backups','handoff'].includes(entry.name)||entry.name==='.DS_Store'||entry.name.startsWith('.env')||entry.name.startsWith('.dev.vars')||path==='release.json'||path.startsWith('.openai/')&&path!=='.openai/hosting.json')continue;
   if(entry.isDirectory())await visit(path);
   else if(entry.isFile()){
    const bytes=await readFile(resolve(root,path));
    hash.update(JSON.stringify([path,bytes.length])+'\n');hash.update(bytes);
   }
  }
 }
 await visit();return hash.digest('hex');
}
// Persist only a successful release build. Repeating unchanged inputs is idempotent.
// This also works from an unpacked source ZIP without a .git directory.
export async function withReleaseVersion(root,build){
 const path=resolve(root,'release.json'),before=await readFile(path,'utf8');
 const next=releaseForFingerprint(JSON.parse(before),await sourceFingerprint(root));
 await writeFile(path,JSON.stringify(next,null,2)+'\n');
 try{return await build(next);}catch(error){await writeFile(path,before);throw error;}
}
