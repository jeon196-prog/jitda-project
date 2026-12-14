import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import DATA from '../lib/game-data.mjs';
import * as engine from '../public/game/civ-engine.mjs';

const source=readFileSync(new URL('../public/game/app.mjs',import.meta.url),'utf8');
const ast=ts.createSourceFile('app.mjs',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
const functions=['destroyPhotoFaceEditor','openPhotoFaceEditor','removePhotoFace'].map(name=>{
  const fn=ast.statements.find(node=>ts.isFunctionDeclaration(node)&&node.name?.text===name);
  assert.ok(fn,name);return fn.getText(ast);
}).join('\n');
const face={version:1,width:64,height:64,palette:['#e8b290'],pixels:Buffer.alloc(4096).toString('base64')};
function deferred(){let resolve;const promise=new Promise(yes=>resolve=yes);return {promise,resolve};}
function setup(){
  const calls=[],messages=[];let mounted=null,destroyed=0,renders=0;
  const marker={},pending=deferred();
  const state=engine.createNation({nickname:'가상 탐험가',nationName:'얼굴 시험'},DATA);
  const context={mode:'class',session:{token:'first',playerId:'student-a'},nation:state,visiting:null,actionBusy:false,studentAccess:'open',quiz:{},avatarDraft:{...state.avatar,hair:'brown'},photoFaceEditor:null,
    dialog:{open:false,close(){this.open=false;}},modalBody:{querySelector:()=>marker,contains:value=>value===marker},
    photoFaceEditorHTML:()=>'<section id="photo-face-editor"></section>',openModal(){context.dialog.open=true;},
    currentData:()=>DATA,avatarOptions:(nation,data,draft)=>({...draft,name:nation.nickname}),
    mountPhotoFaceEditor(options){mounted=options;return {destroy(){destroyed++;}};},
    change(type,payload){calls.push({type,payload});return pending.promise;},
    notify:message=>messages.push(message),render(){renders++;}
  };
  vm.createContext(context);vm.runInContext(functions,context);
  return {context,calls,messages,pending,get mounted(){return mounted;},get destroyed(){return destroyed;},get renders(){return renders;}};
}

test('photo editor changes nothing until explicit save; cancel releases image resources',()=>{
  const h=setup(),before=structuredClone(h.context.nation);
  h.context.openPhotoFaceEditor();
  assert.deepEqual(h.context.nation,before);assert.equal(h.calls.length,0);
  assert.equal(h.mounted.getAvatarOptions().hair,'brown','fitting uses the current draft clothes/hair');
  h.mounted.onCancel();assert.equal(h.destroyed,1);assert.equal(h.context.dialog.open,false);
  h.context.destroyPhotoFaceEditor();assert.equal(h.destroyed,1,'cleanup is idempotent');
});

test('explicit save passes the bounded face only and preserves unfinished appearance choices',async()=>{
  const h=setup();h.context.openPhotoFaceEditor();
  const saving=h.mounted.onSave(face);
  assert.equal(h.calls[0].type,'setAvatarFace');assert.equal(h.calls[0].payload.face,face);
  assert.equal(Object.keys(h.calls[0].payload).join(','),'face');
  assert.equal(engine.setAvatarFace(h.context.nation,{face},DATA).ok,true);
  h.pending.resolve({ok:true});assert.equal(await saving,true);
  assert.equal(h.context.avatarDraft.hair,'brown');assert.deepEqual(h.context.avatarDraft.photoFace,face);
  assert.equal(h.destroyed,1);assert.equal(h.context.dialog.open,false);
});

test('a failed save keeps the crop editor available for retry and leaves the draft unchanged',async()=>{
  const h=setup();h.context.openPhotoFaceEditor();const before=structuredClone(h.context.avatarDraft);
  const saving=h.mounted.onSave(face);h.pending.resolve(null);
  assert.equal(await saving,false);assert.deepEqual(h.context.avatarDraft,before);
  assert.equal(h.context.dialog.open,true);assert.equal(h.destroyed,0);
});

test('late face saves cannot update another student, a paused account, or a closed dialog',async()=>{
  for(const transition of [h=>{h.context.session={token:'second',playerId:'student-b'};},h=>{h.context.studentAccess='paused';},h=>{h.context.dialog.close();}]){
    const h=setup();h.context.openPhotoFaceEditor();const before=structuredClone(h.context.avatarDraft);
    const saving=h.mounted.onSave(face);transition(h);h.pending.resolve({ok:true});
    assert.equal(await saving,false);assert.deepEqual(h.context.avatarDraft,before);assert.equal(h.messages.length,0);
  }
});

test('default face restore only removes photo appearance and cannot clear another account draft',async()=>{
  const h=setup();engine.setAvatarFace(h.context.nation,{face},DATA);h.context.avatarDraft.photoFace=face;
  const restoring=h.context.removePhotoFace();
  assert.equal(h.calls[0].type,'setAvatarFace');assert.equal(h.calls[0].payload.face,null);
  engine.setAvatarFace(h.context.nation,{face:null},DATA);h.pending.resolve({ok:true});await restoring;
  assert.equal(h.context.avatarDraft.photoFace,undefined);assert.equal(h.context.avatarDraft.hair,'brown');
  const other=setup();other.context.avatarDraft.photoFace=face;
  const late=other.context.removePhotoFace();other.context.session={token:'second',playerId:'student-b'};other.pending.resolve({ok:true});await late;
  assert.equal(other.context.avatarDraft.photoFace,face);assert.equal(other.messages.length,0);
});

test('visitors, teachers, pending operations and paused sessions cannot open the editor',()=>{
  for(const change of [h=>h.context.mode='teacher',h=>h.context.visiting={},h=>h.context.actionBusy=true,h=>h.context.studentAccess='paused',h=>h.context.nation=null]){
    const h=setup();change(h);h.context.openPhotoFaceEditor();assert.equal(h.mounted,null);assert.equal(h.calls.length,0);
  }
});
