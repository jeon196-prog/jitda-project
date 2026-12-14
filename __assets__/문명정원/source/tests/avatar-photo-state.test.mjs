import test from 'node:test';
import assert from 'node:assert/strict';
import DATA from '../lib/game-data.mjs';
import * as E from '../public/game/civ-engine.mjs';

// A generated drawing fixture, never a student's photograph.
const drawing = () => ({version:1,width:64,height:64,palette:['#a77455','#ecc39a'],pixels:Buffer.from(Array.from({length:4096},(_,i)=>i%2)).toString('base64')});
const fresh = () => E.createNation({nickname:'가상 얼굴',nationName:'그림 시험 나라'},DATA);

test('optional face keeps existing nation records unchanged when loaded and defaults to the existing avatar',()=>{
  const old=fresh(); old.legacyNote={nested:['보존',7]};
  const before=structuredClone(old),loaded=E.normalizeNation(old,DATA);
  assert.deepEqual(old,before);assert.deepEqual(loaded,before);
  assert.equal(Object.hasOwn(loaded.avatar,'photoFace'),false);
  assert.equal(E.validateNation(loaded,DATA).ok,true);
  const nullable=structuredClone(old);nullable.avatar.photoFace=null;
  assert.equal(E.validateNation(nullable,DATA).ok,true);
  assert.deepEqual(E.normalizeNation(nullable,DATA),nullable);
});

test('a face persists through JSON reload, is cloned into public profile, and changes no progress or abilities',()=>{
  const nation=fresh();nation.legacyNote='온전한 긴 기록 '.repeat(1000);nation.avatar.legacyAdornment={kept:true};
  const before=structuredClone(nation),face=drawing(),original=structuredClone(face);
  const skills=E.getAvatarProfile(nation,DATA).skills,score=E.getScore(nation,DATA);
  const result=E.setAvatarFace(nation,{face},DATA);assert.equal(result.ok,true);
  assert.deepEqual(nation.avatar.photoFace,original);assert.deepEqual(result.avatarProfile.photoFace,original);
  for(const [key,value]of Object.entries(before))if(!['avatar','activity','lastActive'].includes(key))assert.deepEqual(nation[key],value,key);
  const expectedAvatar={...before.avatar,photoFace:original};assert.deepEqual(nation.avatar,expectedAvatar);
  assert.deepEqual(E.getAvatarProfile(nation,DATA).skills,skills);assert.deepEqual(E.getScore(nation,DATA),score);
  face.palette[0]='#ffffff';result.avatarProfile.photoFace.palette[0]='#000000';
  assert.deepEqual(nation.avatar.photoFace,original,'caller and returned profile cannot mutate the saved drawing');
  const reloaded=E.normalizeNation(JSON.parse(JSON.stringify(nation)),DATA);
  assert.equal(E.validateNation(reloaded,DATA).ok,true);assert.deepEqual(reloaded,nation);
});

test('customization, cosmetics, and removal retain prior avatar appearance and gameplay state',()=>{
  const nation=fresh(),before=structuredClone(nation);
  assert.equal(E.setAvatarFace(nation,{face:drawing()},DATA).ok,true);
  assert.equal(E.customizeAvatar(nation,{hair:'chestnut',outfitColor:'sky'},DATA).ok,true);
  assert.deepEqual(nation.avatar.photoFace,drawing());
  assert.equal(E.setAvatarFace(nation,{face:null},DATA).ok,true);
  assert.equal(Object.hasOwn(nation.avatar,'photoFace'),false);
  assert.equal(nation.avatar.hair,'chestnut');assert.equal(nation.avatar.outfitColor,'sky');
  for(const key of ['resources','mastered','attempts','buildings','characters','treasures','exhibits','cosmetics','cosmeticStudy','era','landLevel'])assert.deepEqual(nation[key],before[key],key);
  assert.equal(E.setAvatarFace(nation,{face:null},DATA).ok,true,'removal can be retried without charging');
  assert.equal(E.validateNation(nation,DATA).ok,true);
});

test('malformed images, originals, arbitrary metadata and custom-avatar injection are rejected atomically',()=>{
  const nation=fresh();assert.equal(E.setAvatarFace(nation,{face:drawing()},DATA).ok,true);
  const bad=[undefined,'data:image/jpeg;base64,/9j/',{},[],{...drawing(),version:2},{...drawing(),width:512},{...drawing(),palette:['#a77455']},{...drawing(),pixels:'AAAA'},{...drawing(),name:'original.jpg'},{...drawing(),exif:{latitude:37}},{...drawing(),originalPhoto:'private'}];
  for(const face of bad){const before=structuredClone(nation);assert.equal(E.setAvatarFace(nation,{face},DATA).ok,false);assert.deepEqual(nation,before);}
  const before=structuredClone(nation);
  assert.equal(E.customizeAvatar(nation,{photoFace:drawing()},DATA).ok,false);assert.deepEqual(nation,before);
  for(const value of bad.filter(value=>value!==undefined)){const corrupt=structuredClone(nation);corrupt.avatar.photoFace=value;assert.equal(E.validateNation(corrupt,DATA).ok,false);}
});
