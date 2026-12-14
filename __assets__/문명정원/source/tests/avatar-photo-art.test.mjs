import test from 'node:test';
import assert from 'node:assert/strict';
import DATA from '../public/game/game-data.mjs';
import {createNation,getAvatarProfile} from '../public/game/civ-engine.mjs';
import {avatarGlyph,avatarSVG,crowdHTML,npcAvatarOptions} from '../public/game/avatar-art.mjs';
import {avatarOptions,avatarScreenHTML} from '../public/game/avatar-ui.mjs';
import {gameTopHTML} from '../public/game/game-chrome.mjs';
import {cosmeticShopHTML} from '../public/game/cosmetic-shop-ui.mjs';
import {validatePhotoFace,photoFacePngDataUrl} from '../public/game/photo-face.mjs';

const face=(color='#d8aa88')=>({version:1,width:64,height:64,palette:[color],pixels:Buffer.alloc(4096,0).toString('base64')});
const fresh=()=>createNation({nickname:'가상 얼굴 탐험가',nationName:'얼굴 시험',startEra:7},DATA);
const withoutFace=html=>html.replace(/<g class="avatar-face">[\s\S]*?<\/g>/,'<g class="avatar-face"/>');

test('a valid player photo replaces only the inner face, keeping wardrobe, treasure, level and walk layers',()=>{
  const base={era:7,currentEra:7,isPlayer:true,walking:true,level:9,skin:'cocoa',hair:'brown',hairStyle:'tied',cosmetics:{outfit:'e7-outfit',accessory:'e7-accessory',pet:'e7-pet'},equipment:{hand:DATA.treasures.find(t=>t.id==='treasure-bipa'),head:{id:'treasure-silla-crown'}}};
  const photoFace=face(),options={...base,photoFace},before=structuredClone(options);
  const original=avatarGlyph(base),changed=avatarGlyph(options),png=photoFacePngDataUrl(photoFace);
  assert.equal(validatePhotoFace(photoFace),true);
  assert.ok(changed.includes(`href="${png}"`));
  assert.match(changed,/<svg class="avatar-photo-face" x="-15" y="-70" width="30" height="37"/);
  assert.match(changed,/viewBox="0 0 64 64" preserveAspectRatio="none"/);
  assert.match(changed,/width:30px;height:37px;overflow:hidden;clip-path:ellipse\(50% 50% at 50% 50%\)/);
  assert.doesNotMatch(changed,/clipPath|url\(#|<foreignObject|<script/,'each instance clips independently without shared SVG IDs');
  assert.match(changed,/avatar-cosmetic-outfit/);assert.match(changed,/avatar-cosmetic-accessory/);
  assert.match(changed,/avatar-crown/);assert.match(changed,/bronze-dagger/);assert.match(changed,/avatar-level-pin/);
  assert.equal(withoutFace(changed),withoutFace(original),'all existing body and equipment layers are byte-identical');
  assert.equal((changed.match(/cx="-14.3" cy="-47.5"/g)||[]).length,1,'original left ear remains');
  assert.equal((changed.match(/cx="14.3" cy="-47.5"/g)||[]).length,1,'original right ear remains');
  assert.deepEqual(options,before);
  const decoded=Buffer.from(png.split(',')[1],'base64');
  assert.deepEqual([...decoded.subarray(0,8)],[137,80,78,71,13,10,26,10]);
  assert.equal(decoded.readUInt32BE(16),64);assert.equal(decoded.readUInt32BE(20),64);
});

test('missing, invalid or URL-shaped faces preserve the original drawing without URL or markup injection',()=>{
  const base={isPlayer:true,era:5,currentEra:5},original=avatarGlyph(base);
  for(const invalid of [undefined,null,'https://example.invalid/face.png','data:image/svg+xml,<svg onload="x"/>',{url:'javascript:alert(1)'},{...face(),url:'https://example.invalid/track'},{...face(),pixels:'"><script>alert(1)</script>'},{...face(),palette:['#d8aa88" onload="x']},{...face(),width:128}]){
    const output=avatarGlyph({...base,photoFace:invalid});
    assert.equal(output,original);assert.doesNotMatch(output,/<image|javascript:|example.invalid|onload=|<script/);
  }
});

test('a player face never replaces collected historical portraits or generic NPCs',()=>{
  for(const character of DATA.characters){
    const npc=npcAvatarOptions(character,{level:4});
    assert.equal(avatarSVG({...npc,photoFace:face()}),avatarSVG(npc));
    assert.equal(avatarGlyph({...npc,photoFace:face(),walking:true}),avatarGlyph({...npc,walking:true}));
  }
  for(const npc of [{isPlayer:false,era:0},{isPlayer:true,npc:{id:'fictional-test',name:'가상 주민'},era:0}]){
    assert.equal(avatarGlyph({...npc,photoFace:face()}),avatarGlyph(npc));
  }
});

test('current face follows color and costume drafts while explicit null previews removal',()=>{
  const nation=fresh();nation.avatar.photoFace=face();
  const before=structuredClone(nation),profile=getAvatarProfile(nation,DATA);
  assert.deepEqual(avatarOptions(nation,DATA).photoFace,nation.avatar.photoFace);
  const colorDraft={hair:'chestnut',outfitColor:'coral',outfitEra:5};
  assert.deepEqual(avatarOptions(nation,DATA,colorDraft).photoFace,nation.avatar.photoFace);
  assert.equal(avatarOptions(nation,DATA,colorDraft).era,5);
  const next=face('#d5bbaa');
  assert.deepEqual(avatarOptions(nation,DATA,{...colorDraft,photoFace:next}).photoFace,next);
  const removed=avatarOptions({...nation,avatarProfile:profile},DATA,{...colorDraft,photoFace:null});
  assert.equal(removed.photoFace,null);assert.doesNotMatch(avatarSVG(removed),/avatar-photo-face/);
  assert.deepEqual(nation,before);assert.ok(!Object.hasOwn(colorDraft,'photoFace'));
});

test('HUD, character mirror and shop previews reuse the saved face with no state changes',()=>{
  const nation=fresh();nation.avatar.photoFace=face();
  nation.cosmetics={owned:['e7-outfit','e7-accessory','e7-pet'],equipped:{outfit:'e7-outfit',accessory:'e7-accessory',pet:'e7-pet'}};
  const before=structuredClone(nation);
  for(const html of [avatarSVG(avatarOptions(nation,DATA),65),gameTopHTML({data:DATA,nation,mode:'class',session:{roomName:'가상 학급'}}),avatarScreenHTML({data:DATA,nation}),cosmeticShopHTML({data:DATA,nation,era:7,previewId:'e7-outfit'})]){
    assert.match(html,/avatar-photo-face/);assert.ok(html.includes(photoFacePngDataUrl(nation.avatar.photoFace)));
    assert.match(html,/avatar-cosmetic-outfit/);assert.match(html,/avatar-cosmetic-accessory/);
  }
  assert.deepEqual(nation,before);
});

test('visiting a friend uses their optional profile face, while crowd NPCs keep historical images',()=>{
  const nation=fresh();nation.avatar.photoFace=face('#cbb399');
  nation.characters=[{id:'sejong',level:2,copies:1},{id:'kimgu',level:1,copies:1}];nation.villageCharacterIds=['sejong','kimgu'];
  const profile=getAvatarProfile(nation,DATA),before=structuredClone(nation);
  const visit={...nation,avatarProfile:profile};delete visit.avatar;
  const drawing=avatarSVG(avatarOptions(visit,DATA)),crowd=crowdHTML(visit,DATA,{interactive:false,paused:true});
  assert.ok(drawing.includes(photoFacePngDataUrl(profile.photoFace)));
  assert.equal((crowd.match(/class="avatar-photo-face"/g)||[]).length,1);
  assert.match(crowd,/historical-walking-body/);assert.match(crowd,/crowd-paused/);
  assert.doesNotMatch(crowd,/data-action=|tabindex=/);
  assert.deepEqual(nation,before);
});

test('avatar editor exposes photo choice and removal with original-photo and class visibility explanations',()=>{
  const nation=fresh(),plain=avatarScreenHTML({data:DATA,nation});
  assert.match(plain,/사진으로 내 얼굴 만들기/);assert.match(plain,/data-action="photo-face-open"/);
  assert.match(plain,/이 기기에서 얼굴 부분만 잘라 그림 필터/);
  assert.match(plain,/원본 사진은 서버나 외부 AI 서비스로 보내지 않아요/);
  assert.match(plain,/같은 학급 친구와 선생님이 볼 수 있어요/);
  assert.doesNotMatch(plain,/data-action="photo-face-remove"/);
  nation.avatar.photoFace=face();
  const personal=avatarScreenHTML({data:DATA,nation});
  assert.match(personal,/얼굴 사진 다시 고르기/);assert.match(personal,/data-action="photo-face-remove"/);
  assert.match(personal,/기본 얼굴로 돌아가기/);assert.match(personal,/avatar-photo-face/);
  assert.match(personal,/data-key="hairStyle"/);assert.match(personal,/name="outfitEra"/);
});
