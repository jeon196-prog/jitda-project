import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import DATA from '../lib/game-data.mjs';
import {createNation,normalizeNation,buyCosmetic,equipCosmetic,getAvatarProfile} from '../public/game/civ-engine.mjs';
import {cosmeticShopHTML,cosmeticPurchaseHTML} from '../public/game/cosmetic-shop-ui.mjs';
import {COSMETIC_ITEMS,getCosmeticItem} from '../public/game/cosmetic-shop.mjs';
import {avatarScreenHTML} from '../public/game/avatar-ui.mjs';
import {photoFacePngDataUrl} from '../public/game/photo-face.mjs';

function learner(){
  const n=createNation({nickname:'가상 <탐험가>',nationName:'의상 시험',startEra:7},DATA);
  n.mastered=DATA.questions.slice(0,24).map(q=>q.id);
  n.attempts=Object.fromEntries(n.mastered.map((id,i)=>[id,{count:1,correct:1,wrong:0,lastRewardDay:`2026-10-${String(10+i%7).padStart(2,'0')}`} ]));
  for(const key of ['cosmeticVersion','cosmetics','cosmeticStudy'])delete n[key];
  Object.keys(n.resources).forEach(k=>n.resources[k]=5000);
  return normalizeNation(n,DATA);
}
const productCount=html=>(html.match(/class="cosmetic-product /g)||[]).length;
const fitting=html=>html.match(/<div class="cosmetic-fitting-stage">([\s\S]*?)<span class="cosmetic-fitting-floor">/)?.[1]||'';

test('shop and preview are read only and expose the actual study and price requirements',()=>{
  const n=learner(),before=structuredClone(n),html=cosmeticShopHTML({data:DATA,nation:n,era:7,previewId:'e7-outfit'});
  assert.deepEqual(n,before);
  assert.match(html,/학습일 <b>7일/);assert.match(html,/서로 다른 정답 <b>24개/);
  assert.match(html,/860/);assert.match(html,/학습일 6일/);assert.match(html,/서로 다른 정답 22개/);
  assert.match(html,/가상 &lt;탐험가&gt;/);assert.doesNotMatch(html,/>가상 <탐험가>/);
  assert.match(html,/data-action="cosmetic-buy" data-id="e7-outfit"/);
});

test('unearned wealth cannot open buy buttons and future eras cannot be bought',()=>{
  const n=createNation({nickname:'가상 신규',nationName:'신규 나라'},DATA);n.resources.wood=99999;n.resources.grain=99999;
  const html=cosmeticShopHTML({data:DATA,nation:n,era:0});
  assert.equal((html.match(/data-action="cosmetic-buy"[^>]+disabled/g)||[]).length,COSMETIC_ITEMS.filter(item=>item.era===0).length);
  assert.match(cosmeticShopHTML({data:DATA,nation:n,era:7}),/이 시대에서 만나요/);
  const modal=cosmeticPurchaseHTML({item:getCosmeticItem('e7-outfit'),data:DATA,nation:n});
  assert.match(modal,/data-action="cosmetic-confirm"[^>]+disabled/);
});

test('owned wardrobe and real outfit appearance follow purchase, equip and unequip',()=>{
  const n=learner();assert.equal(buyCosmetic(n,{itemId:'e7-outfit'},DATA).ok,true);
  assert.equal(equipCosmetic(n,{itemId:'e7-outfit',slot:'outfit'},DATA).ok,true);
  const html=cosmeticShopHTML({data:DATA,nation:n,era:'all',ownedOnly:true});
  assert.equal((html.match(/class="cosmetic-product /g)||[]).length,1);
  assert.match(html,/is-equipped/);assert.match(html,/내 옷장에 영구 보관 중/);
  assert.doesNotMatch(html,/data-action="cosmetic-buy"/);
  assert.match(avatarScreenHTML({data:DATA,nation:n,draft:n.avatar}),/상점 의상을 해제하면/);
  assert.equal(equipCosmetic(n,{itemId:null,slot:'outfit'},DATA).ok,true);
  assert.equal(getAvatarProfile(n,DATA).cosmetics.outfit,null);
});

test('purchase confirmation displays the server catalog costs and does not buy the preview',()=>{
  const n=learner(),before=structuredClone(n),item=getCosmeticItem('e7-pet');
  const html=cosmeticPurchaseHTML({item,data:DATA,nation:n});
  assert.match(html,/보유 5,000 → 3,810/);assert.match(html,/data-id="e7-pet"/);
  assert.deepEqual(n,before);
});

test('integrated local routes connect shop, wardrobe, demo transactions and animation CSS',()=>{
  const app=fs.readFileSync(new URL('../public/game/app.mjs',import.meta.url),'utf8');
  const chrome=fs.readFileSync(new URL('../public/game/game-chrome.mjs',import.meta.url),'utf8');
  const page=fs.readFileSync(new URL('../public/game/index.html',import.meta.url),'utf8');
  assert.match(app,/view==='shop'\?cosmeticShopHTML/);
  assert.match(app,/case'buyCosmetic':result=E.buyCosmetic/);assert.match(app,/case'equipCosmetic':result=E.equipCosmetic/);
  assert.match(app,/cosmeticBusy\|\|actionBusy/);assert.match(chrome,/shop:\['avatar','꾸미기 상점'\]/);
  assert.match(page,/href="walking-art.css"/);assert.match(page,/href="cosmetic-shop.css"/);
});

test('the default shelf accumulates all unlocked eras and displays the next wardrobe growth',()=>{
  const n=learner();
  let previous=0;
  for(const era of DATA.eras){
    n.era=era.id;const before=structuredClone(n),html=cosmeticShopHTML({data:DATA,nation:n});
    const opened=COSMETIC_ITEMS.filter(item=>item.era<=era.id);
    assert.equal(productCount(html),opened.length);assert.ok(opened.length>previous);previous=opened.length;
    assert.match(html,/data-era="unlocked" aria-pressed="true" class="active">지금 열린 시대/);
    for(const item of COSMETIC_ITEMS){
      const visible=html.includes(`data-action="cosmetic-preview" data-id="${item.id}"`);
      assert.equal(visible,item.era<=era.id,`${item.id} cumulative era ${era.id}`);
    }
    for(const slot of ['outfit','accessory','pet']){
      const name={outfit:'의상',accessory:'장신구',pet:'동행 동물'}[slot],unit={outfit:'벌',accessory:'개',pet:'마리'}[slot];
      assert.ok(html.includes(`${name} <strong>${opened.filter(item=>item.slot===slot).length}${unit}</strong>`));
    }
    assert.match(html,/이전 시대의 물건도 계속 구입하고 착용할 수 있어요/);
    if(era.id<7)assert.ok(html.includes(`다음 ${DATA.eras.find(e=>e.id===era.id+1).name}에 더 열려요`));
    else assert.match(html,/모든 시대의 꾸미기 물건이 열렸어요/);
    assert.deepEqual(n,before);
  }
});

test('all-era previews retain future purchase locks and individual-era and category filters',()=>{
  const n=learner();n.era=2;
  const all=cosmeticShopHTML({data:DATA,nation:n,era:'all'});
  assert.equal(productCount(all),COSMETIC_ITEMS.length);
  for(const item of COSMETIC_ITEMS.filter(item=>item.era>n.era)){
    assert.match(all,new RegExp(`data-action="cosmetic-buy" data-id="${item.id}"[^>]*disabled`));
  }
  assert.match(all,/이 시대에서 만나요/);
  for(const slot of ['outfit','accessory','pet']){
    const selected=cosmeticShopHTML({data:DATA,nation:n,era:1,category:slot});
    assert.equal(productCount(selected),COSMETIC_ITEMS.filter(item=>item.era===1&&item.slot===slot).length);
    const cumulative=cosmeticShopHTML({data:DATA,nation:n,category:slot});
    assert.equal(productCount(cumulative),COSMETIC_ITEMS.filter(item=>item.era<=2&&item.slot===slot).length);
  }
  assert.equal(productCount(cosmeticShopHTML({data:DATA,nation:n,era:'unknown'})),COSMETIC_ITEMS.filter(item=>item.era<=2).length);
});

test('outfit, accessory and pet previews combine independently with the saved photo face',()=>{
  const n=learner();
  n.avatar.photoFace={version:1,width:64,height:64,palette:['#d8aa88'],pixels:Buffer.alloc(4096,0).toString('base64')};
  n.cosmetics={owned:['e0-outfit','e0-accessory','e0-pet'],equipped:{outfit:'e0-outfit',accessory:'e0-accessory',pet:'e0-pet'}};
  const previewItems={outfit:'e6-outfit',accessory:'e5-accessory',pet:'e7-pet'},before=structuredClone(n),selectionBefore=structuredClone(previewItems);
  const html=cosmeticShopHTML({data:DATA,nation:n,previewItems,previewId:'e7-pet'}),stage=fitting(html);
  assert.equal((html.match(/data-preview-slot=/g)||[]).length,3);
  for(const [slot,id] of Object.entries(previewItems)){
    assert.ok(stage.includes(`data-cosmetic-style="${getCosmeticItem(id).style}"`));
    assert.ok(html.includes(`data-action="cosmetic-preview-clear" data-slot="${slot}"`));
    assert.ok(html.includes(getCosmeticItem(id).name));
  }
  assert.ok(stage.includes(photoFacePngDataUrl(n.avatar.photoFace)));
  assert.match(stage,/avatar-cosmetic-outfit/);assert.match(stage,/avatar-cosmetic-accessory/);assert.match(stage,/avatar-preview-companion/);
  assert.match(html,/구입 전 미리 보기 · 아직 저장하지 않았어요/);
  assert.match(html,/옷·장신구·동물은 각각 하나씩 함께 착용할 수 있어요/);
  for(const slot of ['outfit','accessory','pet'])assert.ok(html.includes(`data-equipped-slot="${slot}"`));
  assert.deepEqual(n,before);assert.deepEqual(previewItems,selectionBefore);
});

test('clearing one preview restores only that equipped slot and invalid choices cannot cross slots',()=>{
  const n=learner();n.cosmetics={owned:['e0-outfit','e0-accessory','e0-pet'],equipped:{outfit:'e0-outfit',accessory:'e0-accessory',pet:'e0-pet'}};
  const before=structuredClone(n),normal=cosmeticShopHTML({data:DATA,nation:n});
  const afterClear=cosmeticShopHTML({data:DATA,nation:n,previewId:'e6-outfit',previewItems:{outfit:null,accessory:'e5-accessory',pet:'e7-pet'}});
  const stage=fitting(afterClear);
  for(const id of ['e0-outfit','e5-accessory','e7-pet'])assert.ok(stage.includes(`data-cosmetic-style="${getCosmeticItem(id).style}"`));
  assert.doesNotMatch(afterClear,/data-preview-slot="outfit"/);
  assert.match(afterClear,/data-preview-slot="accessory"/);assert.match(afterClear,/data-preview-slot="pet"/);
  assert.equal(fitting(cosmeticShopHTML({data:DATA,nation:n,previewItems:{outfit:'e5-accessory',accessory:'e7-pet',pet:'javascript:alert(1)'}})),fitting(normal));
  const legacy=cosmeticShopHTML({data:DATA,nation:n,previewId:'e6-outfit'});
  assert.ok(fitting(legacy).includes(`data-cosmetic-style="${getCosmeticItem('e6-outfit').style}"`));
  assert.match(legacy,/data-preview-slot="outfit"/);assert.deepEqual(n,before);
});

test('wardrobe filters keep owned earlier-era items and current slots remain separate from previews',()=>{
  const n=learner();n.era=4;
  const owned=COSMETIC_ITEMS.filter(item=>item.era<=3&&['outfit','accessory','pet'].includes(item.slot)).slice(-8);
  n.cosmetics={owned:owned.map(item=>item.id),equipped:{outfit:null,accessory:null,pet:null}};
  const html=cosmeticShopHTML({data:DATA,nation:n,ownedOnly:true,previewItems:{outfit:'e4-outfit',accessory:'e4-accessory'}});
  assert.equal(productCount(html),owned.length);assert.doesNotMatch(html,/data-action="cosmetic-buy"/);
  assert.match(html,/data-action="cosmetic-preview-reset"/);assert.match(html,/기본 복장/);
  const css=fs.readFileSync(new URL('../public/game/cosmetic-shop.css',import.meta.url),'utf8');
  assert.match(css,/\.cosmetic-products\s*\{[^}]*repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css,/\.cosmetic-preview-chip \.btn\s*\{[^}]*min-height:44px/);
});
