import {readFileSync,existsSync,readdirSync,lstatSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,relative,sep,join} from 'node:path';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('.',import.meta.url));
const sums=readFileSync(new URL('SHA256SUMS.txt',import.meta.url),'utf8').trim().split(/\r?\n/);
let count=0;const failed=[],expected=new Set(['SHA256SUMS.txt']);
for(const line of sums){
  const match=/^([a-f0-9]{64})  (.+)$/.exec(line);
  if(!match){failed.push('invalid checksum record');continue;}
  const [,digest,name]=match,path=resolve(root,name),rel=relative(root,path);
  if(rel==='..'||rel.startsWith('..'+sep)||!existsSync(path)||!lstatSync(path).isFile()||lstatSync(path).isSymbolicLink()){
    failed.push(name+': missing/unsafe path');continue;
  }
  expected.add(name);const actual=createHash('sha256').update(readFileSync(path)).digest('hex');
  if(actual!==digest)failed.push(name+': checksum mismatch');count++;
}
function walk(path){for(const item of readdirSync(path,{withFileTypes:true})){
  const child=join(path,item.name),name=relative(root,child).split(sep).join('/');
  if(item.isSymbolicLink()){failed.push(name+': symlink');continue;}
  if(item.isDirectory()){
    if(['.git','node_modules','.local-data','.wrangler','.sites-runtime','qa'].includes(item.name)){
      failed.push(name+': runtime/private directory is not part of the original transfer ZIP');continue;
    }
    walk(child);
  }else if(!expected.has(name))failed.push(name+': extra file');
}}
walk(root);
console.log(JSON.stringify({ok:failed.length===0,verifiedFiles:count,failed},null,2));
if(failed.length)process.exitCode=1;
