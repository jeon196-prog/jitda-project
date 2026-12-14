import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import DATA from '../public/game/game-data.mjs';
import {createNation,getAvatarProfile} from '../public/game/civ-engine.mjs';
import {COSMETIC_ITEMS,getCosmeticItem} from '../public/game/cosmetic-shop.mjs';
import {cosmeticItemSVG,cosmeticOutfitGlyph,cosmeticAccessoryGlyph,cosmeticPetGlyph,COSMETIC_ART_STYLES} from '../public/game/cosmetic-art.mjs';
import {avatarGlyph,avatarSVG,crowdHTML,npcAvatarOptions} from '../public/game/avatar-art.mjs';

test('all era shop items have separate finite original vector illustrations without saved URLs',()=>{
  assert.equal(COSMETIC_ITEMS.length,84);
  const drawings=new Set();
  for(const item of COSMETIC_ITEMS){
    const before=structuredClone(item),art=cosmeticItemSVG(item);
    assert.match(art,/<svg class="cosmetic-item-art/);
    assert.ok(art.includes(item.name));assert.ok(art.includes(item.style));
    assert.doesNotMatch(art,/<image|href=|<script|<foreignObject|NaN|Infinity|undefined/);
    assert.deepEqual(item,before);drawings.add(art);
  }
  assert.equal(drawings.size,84);
  for(const bad of [null,{slot:'constructor',style:'x'},{slot:'outfit',style:'constructor'},{slot:'pet',style:'<script>'}]){
    assert.equal(cosmeticItemSVG(bad),'');assert.equal(cosmeticOutfitGlyph(bad),'');
    assert.equal(cosmeticAccessoryGlyph(bad),'');assert.equal(cosmeticPetGlyph(bad),'');
  }
  assert.doesNotMatch(cosmeticItemSVG({...getCosmeticItem('e0-pet'),name:'<img onerror="x">'},{size:Infinity}),/<img|Infinity/);
});

const geometry=art=>[...art.matchAll(/<(path|ellipse|circle|rect|polygon)\b([^>]*)>/g)].map(([,tag,attrs])=>[tag,...[...attrs.matchAll(/\b(d|cx|cy|r|rx|ry|x|y|width|height|points|transform)="([^"]*)"/g)].map(([,key,value])=>`${key}:${value}`)]).map(row=>row.join('|')).join(';');
test('44 clothes, 16 ornaments and 24 pets use different geometry rather than names or recolors only',()=>{
  for(const [slot,glyph,count]of [['outfit',cosmeticOutfitGlyph,44],['accessory',cosmeticAccessoryGlyph,16],['pet',cosmeticPetGlyph,24]]){
    const items=COSMETIC_ITEMS.filter(item=>item.slot===slot),shapes=items.map(item=>geometry(glyph(item)));
    assert.equal(items.length,count);assert.equal(COSMETIC_ART_STYLES[slot].length,count);
    assert.equal(new Set(shapes).size,count,`${slot}: duplicates must not be hidden by style IDs, colors or labels`);
    for(const item of items)assert.match(glyph(item),new RegExp(`data-cosmetic-style="${item.style}"`));
  }
  const species=new Set(COSMETIC_ITEMS.filter(item=>item.slot==='pet').map(item=>cosmeticPetGlyph(item).match(/data-species="([^"]+)"/)[1]));
  assert.deepEqual([...species].sort(),['cat','chick','dog','duck','hamster','hedgehog','rabbit','sparrow','squirrel','turtle']);
  for(const item of COSMETIC_ITEMS.filter(item=>item.slot==='pet')){
    const art=cosmeticPetGlyph(item,{walking:true});assert.match(art,/companion-leg-rear/);assert.match(art,/companion-leg-front/);assert.match(art,/companion-tail/);assert.match(art,/companion-body/);assert.match(art,/companion-bright-eyes/);
  }
});

test('every new wearable uses the same glyph in its shop illustration, player preview and village appearance',()=>{
  for(const item of COSMETIC_ITEMS.slice(24)){
    const options={isPlayer:true,era:7,currentEra:7,cosmetics:{[item.slot]:item.id}},shop=cosmeticItemSVG(item),preview=avatarSVG(options),village=avatarGlyph(options);
    const glyph=({outfit:cosmeticOutfitGlyph,accessory:cosmeticAccessoryGlyph,pet:cosmeticPetGlyph})[item.slot](item);
    assert.ok(shop.includes(glyph),`${item.id} shop`);assert.ok(preview.includes(glyph),`${item.id} preview`);
    if(item.slot!=='pet')assert.ok(village.includes(glyph),`${item.id} village`);
  }
});

test('purchased outfit changes its silhouette while treasure equipment and identity remain visible',()=>{
  const base={era:7,currentEra:7,isPlayer:true,skin:'cocoa',hair:'chestnut',hairStyle:'tied',level:7,equipment:{hand:DATA.treasures.find(t=>t.id==='treasure-bipa'),head:{id:'treasure-silla-crown'}}};
  const original=avatarGlyph(base),drawings=new Set();
  for(let era=0;era<8;era++){
    const options={...base,cosmetics:{outfit:`e${era}-outfit`,accessory:`e${era}-accessory`,pet:`e${era}-pet`}},before=structuredClone(options);
    const art=avatarGlyph(options),preview=avatarSVG(options);
    assert.match(art,/avatar-cosmetic-outfit/);assert.match(art,/avatar-cosmetic-accessory/);
    assert.match(art,/avatar-face/);assert.match(art,/avatar-crown/);assert.match(art,/bronze-dagger/);
    assert.match(preview,/avatar-preview-companion/);assert.match(preview,/cosmetic-companion/);
    assert.doesNotMatch(art,/NaN|Infinity|undefined/);assert.deepEqual(options,before);drawings.add(art);
  }
  assert.equal(drawings.size,8);assert.equal(avatarGlyph({...base,cosmetics:{outfit:null,accessory:null,pet:null}}),original);
  const person=DATA.characters.find(c=>c.id==='sejong'),npc=npcAvatarOptions(person);
  assert.equal(avatarGlyph({...npc,cosmetics:{outfit:'e0-outfit',accessory:'e0-accessory',pet:'e0-pet'}}),avatarGlyph(npc),'shop items must not dress collected historical people');
});

test('a companion follows the player clock only, preserves visits and leaves nation records unchanged',()=>{
  const nation=createNation({nickname:'가상 <탐험가>',nationName:'동행 시험'},DATA);
  nation.cosmetics={owned:['e0-pet','e0-outfit','e0-accessory'],equipped:{outfit:'e0-outfit',accessory:'e0-accessory',pet:'e0-pet'}};
  const before=structuredClone(nation),profile={...getAvatarProfile(nation,DATA),cosmetics:{...nation.cosmetics.equipped}};
  const html=crowdHTML(nation,DATA,{profile,interactive:false,paused:true});
  assert.equal((html.match(/crowd-companion/g)||[]).length,1);
  assert.match(html,/data-owner="avatar" data-follow-delay="1\.15"/);
  assert.match(html,/companion-walking/);assert.match(html,/가상 &lt;탐험가&gt;/);
  assert.match(html,/avatar-cosmetic-outfit/);assert.match(html,/avatar-cosmetic-accessory/);
  assert.doesNotMatch(html,/data-action=|tabindex=|requestAnimationFrame|setInterval|NaN|Infinity/);
  assert.deepEqual(nation,before);
  const without=crowdHTML(nation,DATA,{profile:{...profile,cosmetics:{outfit:null,accessory:null,pet:null}}});
  assert.doesNotMatch(without,/crowd-companion|avatar-cosmetic-outfit|avatar-cosmetic-accessory/);
  const css=readFileSync(new URL('../public/game/avatar.css',import.meta.url),'utf8');
  assert.match(css,/crowd-home:focus-within \.crowd-companion/);
  assert.match(css,/prefers-reduced-motion:reduce[\s\S]*companion-leg[\s\S]*animation:none!important/);
  assert.match(css,/village-motion\.paused \.companion-body/);
});

test('village painting walks use independent lower-body crops while static collections retain the original body',()=>{
  for(const person of DATA.characters){
    const options=npcAvatarOptions(person),still=avatarGlyph(options),walk=avatarGlyph({...options,walking:true});
    assert.match(still,/historical-character-body/);assert.doesNotMatch(still,/historical-walking-body/);
    assert.match(walk,/historical-walking-body/);assert.match(walk,/walking-raster-left/);assert.match(walk,/walking-raster-right/);
    assert.doesNotMatch(walk,/NaN|Infinity|undefined/);
  }
});
