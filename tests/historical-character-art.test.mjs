import test from 'node:test';
import assert from 'node:assert/strict';
import DATA from '../public/game/game-data.mjs';
import {createNation} from '../public/game/civ-engine.mjs';
import {avatarGlyph,avatarSVG,npcAvatarOptions,crowdHTML} from '../public/game/avatar-art.mjs';
import {historicalPortraitInfo} from '../public/game/historical-portraits.mjs';

test('all 32 historical identities use a consistent illustrated complexion and dark hair instead of arbitrary hash colouring',()=>{
  const before=structuredClone(DATA.characters);
  for(const character of DATA.characters.slice(0,32)){
    const look=npcAvatarOptions(character,{level:2});
    assert.equal(look.skin,'sand',character.id);assert.equal(look.hair,'ink',character.id);
    assert.equal(look.hairStyle,['seondeok','saimdang','yugwansun'].includes(character.id)?'tied':'short');
    const portrait=historicalPortraitInfo(character);
    if(portrait)assert.ok(avatarSVG(look).includes(portrait.referenceLabel));
    else assert.match(avatarSVG(look),/시대에서 영감을 받은 게임 복장/);
  }
  assert.deepEqual(DATA.characters,before);
});

test('five representative roles use independent assets and distinguish reference types',()=>{
  const glyph=id=>avatarGlyph(npcAvatarOptions(DATA.characters.find(c=>c.id===id)));
  const sejong=glyph('sejong');assert.match(sejong,/historical-character-body/);assert.match(sejong,/sejong-likeness-v1\.png/);assert.match(sejong,/data-reference-type="later-portrait"/);
  const scientist=glyph('jangyeongsil');assert.match(scientist,/jangyeongsil-likeness-v1\.webp/);assert.match(scientist,/data-reference-type="historical-imagination"/);
  const admiral=glyph('yisunshin');assert.match(admiral,/yisunshin-likeness-v1\.webp/);assert.match(admiral,/data-reference-type="later-portrait"/);
  const student=glyph('yugwansun');assert.match(student,/yugwansun-likeness-v1\.webp/);assert.match(student,/data-reference-type="photograph"/);
  const leader=glyph('kimgu');assert.match(leader,/historical-character-body/);assert.match(leader,/kimgu-likeness-v1\.png/);assert.match(leader,/data-reference-type="photograph"/);assert.match(leader,/data-era="7"/);assert.match(leader,/v9-npc-halo/);
  assert.equal(new Set([sejong,scientist,admiral,student,leader]).size,5);
  for(const drawing of [sejong,scientist,admiral,student,leader])assert.doesNotMatch(drawing,/NaN|undefined|실제 초상|얼굴 복원/);
});

test('the explorer retains their chosen colours and hair and fictional citizens retain their established variety',()=>{
  const player=avatarGlyph({isPlayer:true,era:7,skin:'cocoa',hair:'brown',hairStyle:'tied'});
  assert.match(player,/#925e43/);assert.match(player,/#946a44/);assert.match(player,/avatar-player-ring/);assert.doesNotMatch(player,/npc-student-braid/);
  const fictional=DATA.characters.slice(32).map(c=>npcAvatarOptions(c));
  assert.ok(new Set(fictional.map(c=>c.skin)).size>1);
  assert.ok(new Set(fictional.map(c=>c.hair)).size>1);
});

test('Sejong and Jeongjo have separate original royal illustrations without a generic SVG costume overlay',()=>{
  const sejong=avatarGlyph(npcAvatarOptions(DATA.characters.find(c=>c.id==='sejong')));
  assert.match(sejong,/sejong-likeness-v1\.png/);
  assert.doesNotMatch(sejong,/avatar-costume|npc-facial-hair/);
  const jeongjo=avatarGlyph(npcAvatarOptions(DATA.characters.find(c=>c.id==='jeongjo')));
  assert.match(jeongjo,/jeongjo-likeness-v1\.webp/);
  assert.doesNotMatch(jeongjo,/avatar-costume|npc-facial-hair/);
});

test('historical art updates preserve ownership selection, walking, rare effects, and the saved nation',()=>{
  const nation=createNation({nickname:'가상 탐험가',nationName:'시험 나라',startEra:7},DATA);
  nation.characters.push({id:'kimgu',copies:1,level:1},{id:'yugwansun',copies:1,level:1});
  nation.villageCharacterIds=['kimgu'];const before=structuredClone(nation);
  const html=crowdHTML(nation,DATA);assert.match(html,/v9-crowd-legendary/);assert.match(html,/전설 · 김구/);assert.match(html,/offset-path:path\('/);
  assert.equal((html.match(/class="crowd-home"/g)||[]).length,2);assert.ok(!html.includes('유관순'));
  assert.deepEqual(nation,before);
});
