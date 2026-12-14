import {rebirthBadgeHTML} from './rebirth-art.mjs';
import {gameIcon} from './game-icons.mjs';
import {avatarSVG,npcAvatarOptions} from './avatar-art.mjs';
import {avatarOptions} from './avatar-ui.mjs';
import {treasureSVG} from './artifact-art.mjs';
import {earnedScenarioRewards} from './scenario-world.mjs';
import {getAvatarProfile,getProgress,getDailyTasks,getScore,getGridSize} from './civ-engine.mjs';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=v=>Math.round(Number(v)||0).toLocaleString('ko-KR');
const button=(label,action,cls='',attrs='')=>`<button type="button" class="${cls}" data-action="${action}" ${attrs}>${label}</button>`;
const tools=[
  ['build','build','건설','마을에 새로운 풍경을 놓아요','B'],
  ['characters','people','인물','역사 속 인물과 마을 사람들','C'],
  ['learn','explore','역사 탐험','배움으로 다음 시대의 문을 열어요','Q'],
  ['treasures','treasure','보물','유물을 발견하고 나만의 전시대를 꾸며요','T'],
  ['market','market','장터','친구와 교역하고 선물을 나눠요','M'],
  ['shop','avatar','꾸미기 상점','시대의 옷과 장식, 함께 걷는 동물',''],
  ['growth','notebook','도시 발전','재료와 배움으로 마을을 발전시켜요','D'],
  ['notebook','notebook','성장수첩','오늘의 의뢰와 마을 성장 목표','J'],
  ['atlas','atlas','문명 지도','우리 교실의 나라를 한눈에 봐요','G'],
  ['scenarios','flag','시나리오','새로운 역사 원정의 잠금을 열어요',''],
  ['class','class','우리 학급','친구의 나라에 놀러 가요',''],
  ['museum','museum','역사 도감','시대의 이야기와 배움의 기록',''],
  ['rebirth','flag','문명 계승','새 나라의 전통과 나만의 역사관','']
];
const panelNames={rebirth:['flag','문명 계승 · 역사관'],shop:['avatar','꾸미기 상점'],growth:['village','나의 도시 발전'],atlas:['atlas','우리 교실 문명 지도'],scenarios:['flag','시나리오 원정'],build:['build','건설 공방'],characters:['people','인물 두루마리'],treasures:['treasure','보물 보관함'],market:['market','우리 마을 장터'],notebook:['notebook','나의 성장수첩'],class:['class','우리 학급'],museum:['museum','역사 도감'],avatar:['avatar','나의 탐험가']};

export function gameTitleHTML(data){
  const playful=data.questions.filter(q=>q.learningTrack==='playful').length;
  const questionsLabel=playful?`총 ${data.questions.length}문항 · 역사 ${data.questions.length-playful} / 쉬어가기 ${playful}`:`한국사 ${data.questions.length}문항`;
  return `<main class="title-screen"><div class="title-scenery" aria-hidden="true"></div><div class="title-vignette" aria-hidden="true"></div><div class="title-top"><span class="title-edition">배움으로 만드는 나의 역사</span><div>${button(gameIcon('sound',26),'sound','title-round','aria-label="소리와 움직임 설정"')}${button(gameIcon('help',26),'help','title-round','aria-label="게임 안내"')}</div></div><section class="title-intro"><div class="title-mark">${gameIcon('village',74)}</div><p class="title-overline">나의 작은 나라, 우리의 긴 이야기</p><h1>문명<span>정원</span></h1><p class="title-tagline">역사를 발견하는 순간,<br>새로운 문명이 자라납니다.</p><div class="title-divider"><i></i><span>✦</span><i></i></div><div class="title-play-menu"><p class="title-start-caption">선생님, 우리 교실의 역사 정원을 열어 주세요.</p>${button(gameIcon('class',40)+'<span><strong>새 학급 만들기</strong><small>학급 이름과 관리 번호를 정하고 학생 초대 코드를 받아요</small></span><b>›</b>','create-room','title-play primary title-create-class')}<div class="title-secondary title-entry-options">${button(gameIcon('compass',20)+' 미리보기','preview','title-menu-link')}${button(gameIcon('people',20)+' 학생 입장','join','title-menu-link')}</div><div class="title-secondary title-teacher-option">${button('기존 학급 관리','teacher-login')}${button('게임 안내','help')}</div></div><p class="title-worlds">고조선부터 현대까지 <span>✦</span> 여덟 시대의 역사 탐험</p></section><aside class="title-caption"><span>역사를 배우고 · 마을을 꾸미고 · 친구를 만나요</span><strong>오늘은 어떤 나라를 만들까요?</strong></aside><footer class="title-footer"><span>${questionsLabel} · ${data.characters.length}명의 인물 · ${data.treasures.length}종의 보물</span><span>건국 전승과 역사 기록을 구분하며 배워요</span></footer></main>`;
}

export function resourceKeys(data,nation){return [...new Set(['wood','grain',...data.eras.filter(e=>e.id<=(nation?.era??0)).map(e=>e.currency),'summon','excavation'])];}
export function resourceSlotsHTML(data,nation,all=false){
  if(!nation)return '';
  return resourceKeys(data,nation).map(r=>button(`<span class="hud-resource-icon">${gameIcon(r,32)}</span><span class="hud-resource-copy"><small>${esc(data.resources[r]?.name)}</small><strong>${fmt(nation.resources[r])}</strong></span>`,'resources',all?'resource-full':'hud-resource',`aria-label="${esc(data.resources[r]?.name)} ${fmt(nation.resources[r])}개, 재료 보관함 보기"`)).join('');
}

export function gameTopHTML({data,nation,shownNation,mode,session}){
  const n=nation||shownNation,era=data.eras.find(e=>e.id===(n?.era??0)),level=n?(n.avatarProfile||getAvatarProfile(n,data)).level:1;
  const profile=n?avatarSVG(avatarOptions(n,data),58):gameIcon('class',44);
  return `<header class="game-hud"><div class="hud-profile">${button(profile,nation?'avatar':'home','hud-avatar',`aria-label="${nation?'내 캐릭터 꾸미기':'우리 학급'}"`)}${button(`<span class="hud-era">${esc(mode==='teacher'&&!n?'선생님의 교실':era?.name)} <i>·</i> ${n?'문명 '+(n.era+1):'함께 자람'}</span><strong>${esc(n?.nationName||session?.room?.name||'문명정원')}</strong><span class="hud-player">${n?'Lv.'+level+' '+esc(n.nickname||'탐험가'):'우리 교실의 역사 정원'}</span>`,'home','hud-name','title="내 나라로 돌아가기"')}</div><div class="hud-inventory" aria-label="보유 자원">${resourceSlotsHTML(data,nation)}</div><div class="hud-utilities">${button(gameIcon('atlas',26),'nav','hud-round','data-view="atlas" aria-label="전체 문명 지도" title="문명 지도 (G)"')}${button(gameIcon('sound',26),'sound','hud-round','aria-label="소리와 움직임 설정" title="소리와 움직임"')}${button(gameIcon('expand',26),'fullscreen','hud-round fullscreen-button','aria-label="전체 화면 전환" title="전체 화면"')}${button(gameIcon('settings',27),'settings','hud-round','aria-label="설정과 저장" title="설정과 저장"')}</div></header>`;
}

export function gameDockHTML({view,mode,visiting}){
  const list=tools.filter(([id])=>mode!=='teacher'||['class','museum','treasures','market','atlas','scenarios'].includes(id));
  return `<nav class="game-dock" aria-label="게임 도구 모음"><div class="dock-sill" aria-hidden="true"></div>${list.map(([id,ic,label,tip,key])=>button(`<span class="tool-medallion">${gameIcon(ic,46)}${key?`<kbd>${key}</kbd>`:''}</span><span class="tool-name">${label}</span><span class="tool-tooltip">${tip}</span>`,'nav',`game-tool tool-${id} ${['notebook','class','museum','atlas','scenarios','shop','rebirth'].includes(id)?'tool-secondary':''} ${view===id&&!visiting?'active':''}`,`data-view="${id}" aria-label="${label}" ${view===id&&!visiting?'aria-current="page"':''} title="${label}${key?' ('+key+')':''}"`)).join('')}${button(`<span class="tool-medallion">${gameIcon('notebook',43)}</span><span class="tool-name">더 보기</span>`,'quick-menu','game-tool tool-more','aria-label="전체 게임 메뉴"')}</nav>`;
}

export function gameQuickMenuHTML(mode){
  return `<div class="quick-menu-grid">${[['garden','village','내 나라'],...tools.map(([a,b,c])=>[a,b,c]),['avatar','avatar','내 캐릭터']].filter(([id])=>mode!=='teacher'||['class','museum','treasures','market','atlas','scenarios'].includes(id)).map(([id,ic,label])=>button(gameIcon(ic,44)+`<strong>${label}</strong>`,'nav','quick-menu-item',`data-view="${id}"`)).join('')}</div>`;
}

function minimap(n){
  const size=getGridSize(n),rects=n.buildings.map(b=>`<rect x="${b.x*6+3}" y="${b.y*6+3}" width="4.5" height="4.5" rx="1" fill="#f5dca4"/>`).join('');
  return `<div class="mini-map"><span class="mini-map-compass">北</span>${button(`<svg viewBox="-6 -6 ${size*6+12} ${size*6+12}" aria-hidden="true"><rect x="0" y="0" width="${size*6}" height="${size*6}" rx="4" fill="#6c9368" stroke="#bfd0a0" stroke-width="2"/>${rects}<path d="M${size*3-3} ${size*3}h6m-3-3v6" stroke="#fff6d4" stroke-width="1.5"/></svg>`,'zoom-reset','','aria-label="미니맵: 지도 전체 보기"')}<span>${size} × ${size} <i>·</i> ${size*size}칸</span></div>`;
}

export function gameWorldHUD({data,learningData,nation,visiting,mode,viewerId=null,questExpanded=true,zoom=1,showGrid=false,buildingChoice=null,movingUid=null}){
  const n=visiting?.nation||nation;if(!n)return '';
  const own=!visiting,p=own?getProgress(n,learningData):null,era=data.eras.find(e=>e.id===n.era),score=visiting?.score||getScore(n,data),daily=own?getDailyTasks(n,learningData):[],ready=daily.filter(t=>t.completed&&!t.claimed).length;
  const staff=data.characters.find(c=>c.id===n.activeCharacterId),staffOwned=n.characters.find(c=>c.id===staff?.id),staffArt=staff?avatarSVG(npcAvatarOptions(staff,staffOwned),58):n.activeCharacterId==='avatar'?avatarSVG(avatarOptions(n,data),58):gameIcon('build',42);
  const slots=Array.from({length:3},(_,i)=>data.treasures.find(t=>t.id===n.exhibits?.[i]));
  const target=buildingChoice?data.buildings.find(b=>b.id===buildingChoice):null;
  const latestTitle=earnedScenarioRewards(n).at(-1);
  return `<div class="world-hud"><div class="world-title-plaque"><span>${mode==='demo'?'고조선 체험 정원':own?'나의 역사 정원':'친구의 역사 정원'}</span><h1>${esc(n.nationName)}</h1>${rebirthBadgeHTML(n)}${latestTitle?button(gameIcon('flag',17)+esc(latestTitle.title),'scenario-rewards','world-scenario-title','aria-label="역사 원정 칭호와 기념 깃발 보기"'):''}<div><b>${n.buildings.length}</b>개의 풍경 <i>·</i> 성장 <b>${fmt(score.growth)}</b></div>${own?button('이름 바꾸기','rename','plaque-rename','aria-label="나라 이름 바꾸기"'):''}</div>
  <aside class="quest-scroll ${questExpanded?'is-open':''}" aria-label="현재 시대 성장 목표">${button(`<span class="quest-seal">${gameIcon('notebook',34)}</span><span><small>${own?'다음 시대를 향한 여정':'친구가 만든 역사 정원'}</small><strong>${esc(era.name)}</strong></span><b class="quest-fold">${questExpanded?'−':'＋'}</b>`,'toggle-quest','quest-scroll-head',`aria-expanded="${questExpanded}"`)}<div class="quest-scroll-body">${own?`<div class="quest-learning"><span>역사 탐험</span><strong>${p.eraCorrect} <small>/ ${p.required}</small></strong></div><div class="quest-meter"><span style="width:${Math.min(100,p.eraProgress)}%"></span></div><div class="quest-check ${p.eraBuildingCount>=p.requiredBuildings?'done':''}"><b>${p.eraBuildingCount>=p.requiredBuildings?'✓':'◇'}</b> 건물·장식 <strong>${Math.min(p.eraBuildingCount,p.requiredBuildings)} / ${p.requiredBuildings}종</strong></div><div class="quest-check ${p.eraTreasureCount>=p.requiredTreasures?'done':''}"><b>${p.eraTreasureCount>=p.requiredTreasures?'✓':'◇'}</b> 시대의 보물 <strong>${Math.min(p.eraTreasureCount,p.requiredTreasures)} / ${p.requiredTreasures}종</strong></div>${own?button(`${p.canAdvance&&!p.isFinalEra?'다음 시대 열기':'역사 탐험 시작'} <span>›</span>`,p.canAdvance&&!p.isFinalEra?'advance':'learn','quest-start'):button('이 시대 이야기 읽기','era-story','quest-start',`data-era="${n.era}"`)}${own?button(`<span>${gameIcon('gift',20)} 오늘의 의뢰</span><b>${ready?ready+'개 보상 받기':'성장수첩 ›'}</b>`,'nav','quest-daily',`data-view="notebook"`):''}`:`<div class="friend-world-facts"><p>친구가 만든 <strong>${n.buildings.length}개의 풍경</strong>과 <strong>${n.characters.length}명의 인물</strong>을 만나 보세요.</p></div>${button('이 시대 이야기 읽기','era-story','quest-start',`data-era="${n.era}"`)}`}</div></aside>
  <div class="world-camera">${button(gameIcon('plus',25),'zoom-in','hud-round','aria-label="지도 확대" title="지도 확대"')}<span class="zoom-readout">${Math.round(zoom*100)}%</span>${button(gameIcon('minus',25),'zoom-out','hud-round','aria-label="지도 축소" title="지도 축소"')}${button(gameIcon('home',24),'zoom-reset','hud-round','aria-label="지도 크기 초기화" title="전체 지도"')}${button(gameIcon('expand',23),'toggle-grid',`hud-round ${showGrid?'active':''}`,`aria-label="건설 격자 ${showGrid?'숨기기':'보기'}" aria-pressed="${showGrid}" title="건설 격자"`)}</div>
  <div class="world-bottom-left">${button(`<span class="companion-art">${staffArt}</span><span><small>${own?'함께 건설하는 인물':'이 나라의 인물'}</small><strong>${esc(staff?.name|| (n.activeCharacterId==='avatar'?n.nickname:'기본 건설단'))}</strong></span><b>›</b>`,own?'staff':'era-story','companion-plaque',own?'':`data-era="${n.era}"`)}<div class="world-trophy-shelf"><span>${own?'나의 보물 전시대':'친구의 보물 전시대'}</span><div>${button('마을에서 보기 ↗','view-exhibition','world-exhibit-link','aria-label="마을 전시마당 보기"')}${slots.map((t,i)=>button(t?treasureSVG(t.kind,39):gameIcon('plus',24),t?'treasure-info':own?'exhibit-picker':'exhibition','trophy-slot',t?`data-id="${t.id}" ${own?'':'data-read-only="true"'} aria-label="전시된 보물 ${esc(t.name)}"`:`${own?'data-slot="'+i+'"':''} aria-label="보물 전시대 ${i+1}"`)).join('')}</div>${button(gameIcon('treasure',16)+'<span>보물 효과</span>','treasure-effects','world-treasure-effects','aria-label="현재 보물 효과 보기"')}</div></div>
  <div class="world-bottom-right">${minimap(n)}${button(gameIcon('leaf',19)+'<span>화면 감상</span>','hide-hud','quiet-world-button','aria-label="도구 모음 숨기고 마을 감상"')}</div>
  <div class="world-instruction">${buildingChoice||movingUid?`${gameIcon('build',24)}<span><strong>${movingUid?'건물 옮기기':esc(target?.name)+' 건설'}</strong> · 빈 땅을 누르면 놓여요</span>${button('취소','cancel-placement','placement-cancel')}`:`<span class="instruction-dot"></span><span>건물을 눌러 살펴보기 <i>·</i> 확대 후 드래그로 이동</span>`}</div>
  ${visiting?`<div class="visit-ribbon"><span>${esc(visiting.player.nickname)}의 나라를 구경하고 있어요</span>${button('문명 지도','nav','visit-return','data-view="atlas"')}${button('내 나라로','leave-visit','visit-return')}${button('지난 나라 역사관','rebirth-history-list','visit-return',`data-player-id="${esc(visiting.player.id)}"`)}${mode==='class'&&viewerId!==visiting.player.id?button('선물 보내기','gift-visit','visit-gift')+button('응원하기','visit-cheer','visit-gift'):''}</div>`:''}</div>`;
}

export function gameWindowHTML(view,content,mode){
  const [ic,label]=panelNames[view]||['museum','역사 도감'];
  return `<div class="game-window-shade" data-action="close-panel" aria-hidden="true"></div><section class="game-window window-${view}" role="region" aria-label="${label}"><header class="game-window-bar"><span class="window-emblem">${gameIcon(ic,34)}</span><div><small>문명정원</small><strong>${label}</strong></div><span class="window-return-hint">${mode==='teacher'?'우리 교실':'내 나라'}로 돌아가기</span>${button(gameIcon('close',23),'close-panel','window-close','aria-label="게임 창 닫기" title="닫기 (Esc)"')}</header><div class="game-window-scroll">${content}</div></section>`;
}

export function gameResourcesHTML(data,nation){
 return `<p>배움과 교역으로 모은 재료예요. 시대가 발전하면 새로운 재료가 열립니다.</p><div class="resource-store">${resourceSlotsHTML(data,nation,true).split('data-action="resources"').join('data-action="resource-keep"')}</div><div class="btn-row"><button class="btn primary" data-action="nav" data-view="market">장터에서 재료 교환하기</button><button class="btn soft" data-action="nav" data-view="growth">도시 발전에 재료 쓰기</button><button class="btn" data-action="close">마을로 돌아가기</button></div>`;
}
