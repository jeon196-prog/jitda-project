import {COSMETIC_ITEMS,getCosmetics,getCosmeticItem,shopItemStatus,getCosmeticStudyProgress} from './cosmetic-shop.mjs';
import {cosmeticItemSVG} from './cosmetic-art.mjs';
import {avatarSVG} from './avatar-art.mjs';
import {avatarOptions} from './avatar-ui.mjs';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const names={outfit:'의상',accessory:'장신구',pet:'동행 동물'};
const button=(label,action,attributes='',style='')=>`<button type="button" class="btn ${style}" data-action="${action}" ${attributes}>${label}</button>`;
const count=value=>Number.isFinite(value)?value:Array.isArray(value)?value.length:0;

export function cosmeticPriceHTML(item,data,nation,{compare=false}={}){
  return `<div class="cosmetic-price" aria-label="구입에 필요한 재료">${Object.entries(item.cost).map(([key,amount])=>{const resource=data.resources[key],have=nation.resources?.[key]||0;return `<span class="${have<amount?'is-short':''}"><i aria-hidden="true">${resource?.icon||'◆'}</i><span>${esc(resource?.name||key)}<strong>${amount.toLocaleString('ko-KR')}</strong>${compare?`<small>보유 ${have.toLocaleString('ko-KR')} → ${Math.max(0,have-amount).toLocaleString('ko-KR')}</small>`:''}</span></span>`;}).join('')}</div>`;
}

export function cosmeticPurchaseHTML({item,data,nation,busy=false}){
  const state=shopItemStatus(nation,item,data);
  return `<div class="cosmetic-purchase"><div class="cosmetic-purchase-art">${cosmeticItemSVG(item,{size:190})}</div><span class="badge">${esc(data.eras.find(e=>e.id===item.era)?.name)} · ${names[item.slot]}</span><p>${esc(item.description)}</p>${cosmeticPriceHTML(item,data,nation,{compare:true})}<div class="info-note">재료를 사용해 내 옷장에 영구 보관해요. 구입한 뒤 착용하거나 다른 물건으로 갈아입을 수 있어요. 능력치와 학습 보상은 그대로예요.</div>${!state.canBuy?`<p class="cosmetic-lock-note">${esc(state.reason)}</p>`:''}<div class="btn-row">${button('조금 더 둘러보기','close','','quiet')}${button(busy?'구입하는 중…':'이 재료로 구입하기','cosmetic-confirm',`data-id="${esc(item.id)}" ${busy||!state.canBuy?'disabled':''}`,'primary')}</div></div>`;
}

function equippedHTML(nation){
  const wardrobe=getCosmetics(nation);
  return `<div class="cosmetic-equipped-heading"><strong>함께 착용하는 3칸</strong><p>옷·장신구·동물은 각각 하나씩 함께 착용할 수 있어요.</p></div><div class="cosmetic-equipped" aria-label="현재 착용한 의상·장신구·동물">${Object.entries(names).map(([slot,name])=>{const item=getCosmeticItem(wardrobe.equipped[slot]);return `<article data-equipped-slot="${slot}"><span class="cosmetic-slot-art">${item?cosmeticItemSVG(item,{size:60}):`<span aria-hidden="true">${slot==='outfit'?'衣':slot==='pet'?'♧':'◇'}</span>`}</span><div><small>${name}</small><strong>${item?esc(item.name):slot==='outfit'?'기본 복장':'선택 안 함'}</strong></div>${item?button('해제','cosmetic-unequip',`data-slot="${slot}" aria-label="${esc(item.name)} 해제"`,'quiet small'):''}</article>`;}).join('')}</div>`;
}

export function cosmeticShopHTML({data,nation,era='unlocked',category='all',ownedOnly=false,previewId=null,previewItems={},busy=false}){
  if(!nation)return '<div class="empty-box">내 나라에서 꾸미기 상점을 열어 주세요.</div>';
  const wardrobe=getCosmetics(nation),progress=getCosmeticStudyProgress(nation,data);
  const days=count(progress.days??progress.studyDays),questions=count(progress.questions??progress.distinctQuestions??nation.mastered);
  const look=avatarOptions(nation,data),previews={};
  const selections=previewItems&&typeof previewItems==='object'&&!Array.isArray(previewItems)?previewItems:{};
  const legacy=getCosmeticItem(previewId);
  if(legacy&&!Object.hasOwn(selections,legacy.slot))previews[legacy.slot]=legacy;
  for(const slot of Object.keys(names)){
    const item=getCosmeticItem(selections[slot]);
    if(item?.slot===slot)previews[slot]=item;
  }
  const selectedPreviews=Object.entries(previews),hasPreview=selectedPreviews.length>0;
  if(hasPreview)look.cosmetics={...look.cosmetics,...Object.fromEntries(selectedPreviews.map(([slot,item])=>[slot,item.id]))};
  const selectedEra=era==='all'||era==='unlocked'||data.eras.some(e=>e.id===Number(era))?era:'unlocked';
  const inSelectedEra=item=>selectedEra==='all'||(selectedEra==='unlocked'?item.era<=nation.era:item.era===Number(selectedEra));
  const items=COSMETIC_ITEMS.filter(item=>inSelectedEra(item)&&(category==='all'||item.slot===category)&&(!ownedOnly||wardrobe.owned.includes(item.id)));
  const unlocked=COSMETIC_ITEMS.filter(item=>item.era<=nation.era),nextEra=data.eras.find(e=>e.id>nation.era);
  const slotCounts=list=>Object.entries(names).map(([slot,name])=>`<span>${name} <strong>${list.filter(item=>item.slot===slot).length}${slot==='outfit'?'벌':slot==='pet'?'마리':'개'}</strong></span>`).join('');
  const previewChips=hasPreview?`<div class="cosmetic-preview-combination" aria-label="저장하지 않은 미리 보기 조합">${Object.keys(names).filter(slot=>previews[slot]).map(slot=>`<div class="cosmetic-preview-chip" data-preview-slot="${slot}"><span>${names[slot]}: <strong>${esc(previews[slot].name)}</strong></span>${button('×','cosmetic-preview-clear',`data-slot="${slot}" aria-label="${names[slot]} 미리 보기 지우기"`,'quiet small')}</div>`).join('')}</div>`:'';
  return `<section class="section-screen cosmetic-shop-screen"><header class="cosmetic-heading"><div><div class="eyebrow">열심히 배운 나에게 주는 선물</div><h1>문명 의상실</h1><p>옷 한 벌, 작은 장식, 함께 걷는 친구.<br>역사를 배우며 모은 재료로 나만의 모습을 만들어요.</p></div><span class="cosmetic-shop-seal" aria-hidden="true">衣<span>문명<br>의상실</span></span></header>
  <div class="cosmetic-shop-layout"><aside class="cosmetic-fitting"><div class="cosmetic-fitting-sign">${hasPreview?'함께 입어 보고 골라요':'오늘의 내 모습'}</div><div class="cosmetic-fitting-stage">${avatarSVG(look,235)}<span class="cosmetic-fitting-floor"></span></div><h2>${esc(nation.nickname)}</h2><p class="cosmetic-preview-label">${hasPreview?'구입 전 미리 보기 · 아직 저장하지 않았어요':'지금 착용한 모습이에요'}</p>${previewChips}${hasPreview?button('현재 모습으로 돌아가기','cosmetic-preview-reset','','quiet small'):''}${equippedHTML(nation)}<p class="cosmetic-pure-note">꾸미기 전용 · 능력치 변화 없음</p>${button('기본 모습·보물 장비 꾸미기','avatar','','soft full')}</aside>
  <div class="cosmetic-shelves"><div class="cosmetic-learning-receipt"><span class="cosmetic-receipt-icon" aria-hidden="true">✓</span><div><strong>차곡차곡 쌓인 나의 배움</strong><p>학습일 <b>${days}일</b> <i>·</i> 서로 다른 정답 <b>${questions}개</b></p><small>하루 서로 다른 문제 3개를 맞히면 학습일이 쌓여요. 쉬었다 와도 사라지지 않아요.</small></div>${button('역사 탐험','nav','data-view="learn"','quiet small')}</div>
  <section class="cosmetic-unlock-summary" aria-label="시대가 자라며 쌓이는 꾸미기 물건"><div><h2>지금까지 열린 나의 의상실</h2><p>이전 시대의 물건도 계속 구입하고 착용할 수 있어요.</p></div><div class="cosmetic-unlock-counts">${slotCounts(unlocked)}</div>${nextEra?`<p class="cosmetic-next-unlock">다음 ${esc(nextEra.name)}에 더 열려요 <span>${slotCounts(COSMETIC_ITEMS.filter(item=>item.era===nextEra.id))}</span></p>`:'<p class="cosmetic-next-unlock">모든 시대의 꾸미기 물건이 열렸어요.</p>'}</section>
  <div class="cosmetic-mode-switch" aria-label="상점과 보관함"><button type="button" data-action="cosmetic-owned" data-owned="false" aria-pressed="${!ownedOnly}" class="${!ownedOnly?'active':''}">상점 둘러보기 <span>${COSMETIC_ITEMS.length}</span></button><button type="button" data-action="cosmetic-owned" data-owned="true" aria-pressed="${ownedOnly}" class="${ownedOnly?'active':''}">내 옷장 <span>${wardrobe.owned.length}</span></button></div>
  <div class="cosmetic-era-tabs" aria-label="물건의 시대"><button type="button" data-action="cosmetic-era" data-era="unlocked" aria-pressed="${selectedEra==='unlocked'}" class="${selectedEra==='unlocked'?'active':''}">지금 열린 시대</button><button type="button" data-action="cosmetic-era" data-era="all" aria-pressed="${selectedEra==='all'}" class="${selectedEra==='all'?'active':''}">전체 시대</button>${data.eras.map(e=>`<button type="button" data-action="cosmetic-era" data-era="${e.id}" class="${Number(selectedEra)===e.id&&selectedEra!=='all'&&selectedEra!=='unlocked'?'active':''}" aria-pressed="${Number(selectedEra)===e.id&&selectedEra!=='all'&&selectedEra!=='unlocked'}">${esc(e.name)}${e.id>nation.era?' <span aria-label="아직 도착하지 않은 시대">◇</span>':''}</button>`).join('')}</div>
  <div class="cosmetic-category-tabs" aria-label="물건 종류">${[['all','모두'],...Object.entries(names)].map(([id,label])=>`<button type="button" data-action="cosmetic-category" data-category="${id}" aria-pressed="${id===category}" class="${id===category?'active':''}">${label}</button>`).join('')}<span>${items.length}가지</span></div>
  <div class="cosmetic-products">${items.map(item=>{const status=shopItemStatus(nation,item,data),req=item.requirements||{};return `<article class="cosmetic-product ${status.equipped?'is-equipped':''} ${!status.eraUnlocked?'is-future':''} ${previews[item.slot]?.id===item.id?'is-preview':''}"><button type="button" class="cosmetic-product-art" data-action="cosmetic-preview" data-id="${esc(item.id)}" aria-label="${esc(item.name)} 미리 보기">${cosmeticItemSVG(item,{size:168})}<span>${status.equipped?'착용 중':status.owned?'내 옷장':'미리 보기'}</span></button><div class="cosmetic-product-body"><div class="cosmetic-product-kind">${esc(data.eras.find(e=>e.id===item.era)?.name)} <span>·</span> ${names[item.slot]}</div><h3>${esc(item.name)}</h3><p>${esc(item.description)}</p>${!status.owned?cosmeticPriceHTML(item,data,nation):'<div class="cosmetic-owned-note">내 옷장에 영구 보관 중</div>'}${!status.owned?`<div class="cosmetic-study-requirement"><span>학습일 ${req.days??0}일</span><span>서로 다른 정답 ${req.questions??0}개</span></div>`:''}<p class="cosmetic-product-status">${status.equipped?'마을과 친구 방문에서도 이 모습으로 보여요.':status.owned?'자유롭게 갈아입을 수 있어요.':status.canBuy?'정성껏 모은 재료로 구입할 수 있어요.':esc(status.reason)}</p>${status.owned?button(status.equipped?'착용 중':item.slot==='pet'?'함께 산책하기':'착용하기','cosmetic-equip',`data-id="${esc(item.id)}" data-slot="${item.slot}" ${busy||status.equipped?'disabled':''}`,'primary full'):button(status.canBuy?'구입하기':!status.eraUnlocked?'이 시대에서 만나요':'차근차근 준비 중','cosmetic-buy',`data-id="${esc(item.id)}" ${busy||!status.canBuy?'disabled':''}`,'primary full')}</div></article>`;}).join('')||`<div class="cosmetic-empty"><strong>${ownedOnly?'아직 이 칸의 물건은 없어요':'이 조건의 물건이 없어요'}</strong><p>다른 시대나 종류를 둘러보세요.</p>${button('전체 물건 보기','cosmetic-all','','soft')}</div>`}</div><p class="cosmetic-history-note">옷과 장식은 각 시대의 복식·유물에서 영감을 받은 창작 게임 디자인이에요. 동물의 색과 무늬는 꾸미기용이며, 그 시대에 처음 등장한 품종을 뜻하지 않아요.</p></div></div></section>`;
}
