import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import DATA from '../public/game/game-data.mjs';
import {createNation} from '../public/game/civ-engine.mjs';
import {avatarGlyph,avatarSVG,npcAvatarOptions,crowdHTML} from '../public/game/avatar-art.mjs';
import {characterCardHTML,charactersScreenHTML} from '../public/game/discovery-ui.mjs';
import {villageResidentsHTML} from '../public/game/village-ui.mjs';
import {HISTORICAL_PORTRAITS,historicalPortraitInfo,historicalIllustrationNote,historicalPortraitCrop,historicalBodyGlyph} from '../public/game/historical-portraits.mjs';

const person=id=>DATA.characters.find(character=>character.id===id);
const own=(nation,id)=>nation.characters.push({id,level:2,copies:3});

test('photo and later-portrait references are distinguished and image paths are allowlisted',()=>{
  const kim=historicalPortraitInfo(person('kimgu')),sejong=historicalPortraitInfo(person('sejong'));
  assert.equal(kim.referenceType,'photograph');
  assert.match(historicalIllustrationNote(person('kimgu')),/남아 있는 사진/);
  assert.equal(sejong.referenceType,'later-portrait');assert.equal(sejong.referenceYear,1973);
  assert.match(historicalIllustrationNote(person('sejong')),/1973.*후대 표준영정/);
  assert.match(historicalIllustrationNote(person('sejong')),/확인된 얼굴은 아니/);
  for(const id of ['constructor','__proto__','not-real']){
    assert.equal(historicalPortraitInfo({id}),null);
    assert.equal(historicalPortraitCrop({id}),'');assert.equal(historicalBodyGlyph({id}),'');
  }
  assert.ok(Object.isFrozen(HISTORICAL_PORTRAITS));
  assert.ok(Object.isFrozen(sejong.portraitCrop));
  const malicious={...person('kimgu'),name:'김구 <그림>',asset:'javascript:alert(1)'};
  const drawing=avatarSVG(npcAvatarOptions(malicious));
  assert.match(drawing,/김구 &lt;그림&gt;/);assert.ok(drawing.includes(kim.asset));
  assert.doesNotMatch(drawing,/javascript:|김구 <그림>/);
});

test('every collected identity has an individual enlarged bust and a feet-anchored village body',()=>{
  assert.deepEqual(Object.keys(HISTORICAL_PORTRAITS).sort(),DATA.characters.map(c=>c.id).sort());
  assert.equal(new Set(Object.values(HISTORICAL_PORTRAITS).map(info=>info.asset)).size,48);
  for(const {id} of DATA.characters){
    const c=person(id),info=historicalPortraitInfo(c),options=npcAvatarOptions(c,{level:2});
    const before=structuredClone(options),portrait=avatarSVG(options),body=avatarGlyph({...options,walking:true});
    assert.ok(portrait.includes(info.asset));assert.ok(body.includes(info.asset));
    assert.match(portrait,/historical-character-portrait/);
    const crop=info.portraitCrop;
    assert.ok(portrait.includes(`viewBox="${crop.x} ${crop.y} ${crop.width} ${crop.height}"`));
    assert.match(portrait,/style="width:76px;height:91\.2px;overflow:hidden"/,'nested crop is protected from thumbnail svg sizing rules');
    assert.match(body,/historical-character-body/);assert.match(body,/avatar-walking/);assert.match(body,/avatar-bob/);
    assert.equal(info.bodyBox.y+info.bodyBox.height,0);
    if(c.rarity==='legendary'){assert.match(body,/v9-npc-ground-sigil/);assert.match(body,/v9-npc-halo/);}
    assert.doesNotMatch(body,/M-13-34Q-22-31-24-10/,'the old SVG cape must not overlay the new full-body picture');
    assert.doesNotMatch(body,/avatar-costume|avatar-face|npc-facial-hair/,'the generic SVG person is fully replaced');
    assert.deepEqual(options,before);
  }
});

test('new likeness images remain absent until collection and village selection remains independent',()=>{
  const nation=createNation({nickname:'가상 탐험가',nationName:'그림 시험',startEra:7},DATA);
  nation.characters=[];nation.villageCharacterIds=[];
  let before=structuredClone(nation);
  const absent=charactersScreenHTML({data:DATA,nation})+villageResidentsHTML({data:DATA,nation})+crowdHTML(nation,DATA);
  for(const {id} of DATA.characters){
    assert.equal(characterCardHTML({data:DATA,nation,id}),'');
    assert.ok(!absent.includes(historicalPortraitInfo(person(id)).asset));
  }
  assert.deepEqual(nation,before);
  own(nation,'kimgu');own(nation,'sejong');nation.villageCharacterIds=['kimgu'];before=structuredClone(nation);
  assert.ok(characterCardHTML({data:DATA,nation,id:'kimgu'}).includes(HISTORICAL_PORTRAITS.kimgu.asset));
  assert.ok(characterCardHTML({data:DATA,nation,id:'sejong'}).includes(HISTORICAL_PORTRAITS.sejong.asset));
  const village=crowdHTML(nation,DATA,{interactive:false,paused:true});
  assert.ok(village.includes(HISTORICAL_PORTRAITS.kimgu.asset));
  assert.ok(!village.includes(HISTORICAL_PORTRAITS.sejong.asset));
  assert.match(village,/전설 · 김구/);assert.match(village,/crowd-paused/);assert.match(village,/offset-path:path\('/);
  assert.doesNotMatch(village,/data-action=|tabindex=/);
  assert.deepEqual(nation,before);
});

test('player customisation and owned equipment keep their SVG renderer; fictional people remain distinct',()=>{
  const bipa=DATA.treasures.find(item=>item.id==='treasure-bipa'),crown=DATA.treasures.find(item=>item.id==='treasure-silla-crown');
  const options={isPlayer:true,name:'나의 탐험가',era:7,skin:'cocoa',hair:'brown',hairStyle:'tied',equipment:{hand:bipa,head:crown}};
  const before=structuredClone(options),drawing=avatarSVG(options),glyph=avatarGlyph(options);
  for(const html of [drawing,glyph]){
    assert.match(html,/#925e43/);assert.match(html,/#946a44/);
    assert.match(html,/avatar-player-ring/);assert.match(html,/avatar-crown/);assert.match(html,/data-kind="bronze-dagger"/);
    assert.doesNotMatch(html,/historical-character|<image|v9-npc-halo/);
  }
  assert.deepEqual(options,before);
  const fictional=avatarSVG(npcAvatarOptions(person('cit-garam')));
  assert.match(fictional,/historical-character-portrait/);assert.match(fictional,/마을의 창작 주민/);
  assert.ok(fictional.includes(HISTORICAL_PORTRAITS['cit-garam'].asset));
});

test('all 48 allowlisted images are complete alpha-capable portrait assets, including compressed WebP delivery',()=>{
  const manifest=JSON.parse(readFileSync(new URL('../docs/character-illustrations-v9-assets.json',import.meta.url),'utf8'));
  assert.equal(manifest.assets.length,46);
  for(const {asset} of Object.values(HISTORICAL_PORTRAITS)){
    const image=readFileSync(new URL('../public'+asset,import.meta.url));
    let width,height;
    if(asset.endsWith('.png')){
      assert.deepEqual(image.subarray(0,8),Buffer.from([137,80,78,71,13,10,26,10]),asset);
      width=image.readUInt32BE(16);height=image.readUInt32BE(20);
      assert.ok([4,6].includes(image[25]),asset+' needs an alpha channel');
      assert.ok(image.subarray(-12).includes(Buffer.from('IEND')),asset+' must have a complete PNG footer');
    }else{
      assert.equal(image.toString('ascii',0,4),'RIFF',asset);
      assert.equal(image.toString('ascii',8,16),'WEBPVP8X',asset);
      assert.equal(image.readUInt32LE(4)+8,image.length,asset+' complete RIFF payload');
      assert.ok(image[20]&0x10,asset+' alpha flag');
      width=image.readUIntLE(24,3)+1;height=image.readUIntLE(27,3)+1;
      const record=manifest.assets.find(record=>record.asset==='public'+asset);
      assert.ok(record,asset+' reproducible prompt and provenance record');
      assert.equal(createHash('sha256').update(image).digest('hex'),record.sha256,asset+' selected bytes');
      assert.ok(record.clearPixels>100000&&record.solidPixels>100000,asset+' decoded alpha inspection');
      assert.ok(record.prompt&&record.originalInspected);
    }
    assert.ok(width>=512&&height>=768,asset+' must remain legible when enlarged');
    assert.ok(Math.abs(width/height-2/3)<.015,asset+' must match the normalised portrait canvas');
  }
});
