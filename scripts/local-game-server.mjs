import http from 'node:http';
import {mkdirSync,readFileSync,existsSync,writeFileSync,statSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createGameHandler} from '../lib/game-server.mjs';
import DATA from '../lib/game-data.mjs';
import {LocalD1} from './local-sqlite.mjs';
import {ensureVirtualClassroom} from './local-preview-seed.mjs';
import {ensureRebirthPreview} from './local-rebirth-seed.mjs';

const projectRoot=fileURLToPath(new URL('../',import.meta.url));
const publicRoot=path.join(projectRoot,'public');
const fixture=process.env.MUNMYEONG_LOCAL_FIXTURE||'default';
if(!['default','rebirth-v11'].includes(fixture))throw new Error('Unknown synthetic local fixture.');
const stateRoot=path.join(projectRoot,'.local-data',fixture==='default'?'':fixture);
mkdirSync(stateRoot,{recursive:true});
const databaseFile=path.join(stateRoot,'map-preview.sqlite');
const markerFile=path.join(stateRoot,'VIRTUAL_DATA_ONLY.txt');
if(existsSync(databaseFile)&&!existsSync(markerFile))throw new Error('Refusing an unmarked SQLite database.');
if(!existsSync(markerFile))writeFileSync(markerFile,'Only synthetic classroom fixtures. No production data or network bindings.\n');
const db=new LocalD1(databaseFile,path.join(projectRoot,'drizzle'));
const student=await (fixture==='rebirth-v11'?ensureRebirthPreview(db):ensureVirtualClassroom(db));
const handle=createGameHandler({db,data:DATA});
const port=Number(process.env.PORT||process.env.MUNMYEONG_LOCAL_PORT||3000);
if(!Number.isInteger(port)||port<1024||port>65535)throw new Error('Invalid local preview port.');
const origin='http://127.0.0.1:'+port;
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.md':'text/plain; charset=utf-8','.py':'text/plain; charset=utf-8'};
const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  try{
    const url=new URL(req.url,origin);
    if(url.pathname==='/__preview-bridge.js'&&req.method==='GET'){
      const bridge=path.join(projectRoot,'__preview-bridge.js');
      if(existsSync(bridge)){
        res.setHeader('Content-Type','text/javascript; charset=utf-8');
        res.end(readFileSync(bridge));return;
      }
    }
    // Optional developer review, kept outside public/ and absent from Site builds.
    const peopleReview=path.join(stateRoot,'people-review.html');
    if(url.pathname==='/__local/people'&&req.method==='GET'&&existsSync(peopleReview)){
      res.setHeader('Content-Type','text/html; charset=utf-8');res.end(readFileSync(peopleReview));return;
    }
    const walkReview=path.join(stateRoot,'walk-review.html');
    if(url.pathname==='/__local/walk'&&req.method==='GET'&&existsSync(walkReview)){
      res.setHeader('Content-Type','text/html; charset=utf-8');res.end(readFileSync(walkReview));return;
    }
    const compatibilityReview=path.join(stateRoot,'browser-compat-review.html');
    if(url.pathname==='/__local/compat'&&req.method==='GET'&&existsSync(compatibilityReview)){
      res.setHeader('Content-Type','text/html; charset=utf-8');res.end(readFileSync(compatibilityReview));return;
    }
    if(url.pathname==='/__local/start'){
      res.setHeader('Content-Type','text/html; charset=utf-8');
      res.end('<!doctype html><html lang="ko"><meta charset="utf-8"><title>문명정원 로컬 개발</title><script>localStorage.setItem("civilization-garden-token",'+JSON.stringify(student.token)+');location.replace("/game/index.html#atlas");</script><p>가상 학급 21명의 기존 게임을 여는 중입니다.</p></html>');return;
    }
    if(url.pathname.startsWith('/api/game/')){
      let bytes=0;const chunks=[];
      for await(const chunk of req){bytes+=chunk.length;if(bytes>16*1024){res.writeHead(413);res.end('Request too large');return;}chunks.push(chunk);}
      const requestOrigin=req.headers.origin||origin;
      const request=new Request(new URL(req.url,requestOrigin),{method:req.method,headers:req.headers,...(chunks.length?{body:Buffer.concat(chunks)}:{})});
      const response=await handle(request);
      // Optional loopback-only latency for testing a session change in flight.
      const responseDelay=Number(process.env.MUNMYEONG_LOCAL_RESPONSE_DELAY_MS||0);
      if(req.method==='POST'&&url.pathname==='/api/game/action'&&responseDelay>0&&responseDelay<=5000)
        await new Promise(resolve=>setTimeout(resolve,responseDelay));
      res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return;
    }
    if(url.pathname==='/'){res.writeHead(302,{Location:'/game/index.html'});res.end();return;}
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return;}
    const file=path.resolve(publicRoot,'.'+decodeURIComponent(url.pathname));
    if(!file.startsWith(publicRoot+path.sep)||!existsSync(file)||!statSync(file).isFile()){res.writeHead(404);res.end('Not found');return;}
    res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
    if(req.method==='HEAD'){res.end();return;}
    res.end(readFileSync(file));
  }catch{
    res.writeHead(500,{'Content-Type':'text/plain; charset=utf-8'});res.end('Local preview request failed.');
  }
});
server.listen(port,'0.0.0.0',()=>console.log('Local: '+origin+'\nVirtual classroom: 21 synthetic students · '+(fixture==='rebirth-v11'?'v11 rebirth review':'development preview')+' · local SQLite only'));
function shutdown(){server.close(()=>{db.close();process.exit(0);});}
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
