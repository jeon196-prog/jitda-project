import {buildingArt} from './building-art.mjs';
import {territory,random,validate} from './atlas/atlas-core.mjs';
import {fitAtlasCamera,focusAtlasCamera,layoutAtlasLabels} from './atlas/atlas-view.mjs';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const COLORS=['#bd8b58','#669da5','#a383ae','#85964c','#bf7667','#519b8e','#b89a39','#ad7e67','#7d9eb8','#989f5f','#9679a5','#568e80','#bd9568','#a89c6c','#a7727e','#6a9584','#a08fb7','#7d969b','#b18c48','#7f9850','#b4986b'];
const ERAS=['고조선','삼국','통일신라와 발해','고려 전기','고려 후기','조선 전기','조선 후기','근현대'];
let geometry=null,geometryTask=null,geometryError='',terrain='',refresh=null,installed=false;
let selectedId='',classKey='',camera=null,context=null,drag=null,ignoreClickUntil=0;
let cameraMode='initial',viewportSize=null,panelOpen=false,listOpen=false,paintFrame=0,paintLabels=false;
const baseCamera=()=>({x:-40,y:-30,w:1180,h:1410});
const validSlot=slot=>Number.isInteger(slot)&&slot>=0&&slot<21;

/** One static geometry request per page. Loading never changes saved nations. */
function loadGeometry(){
  if(geometryTask)return;
  geometryTask=fetch(new URL('./atlas/data/atlas.json',import.meta.url)).then(response=>{
    if(!response.ok)throw new Error('지도 지형을 불러오지 못했어요.');
    return response.json();
  }).then(data=>{
    if(!Array.isArray(data.slots)||data.slots.length!==21||!Array.isArray(data.cells)||typeof data.land!=='string')throw new Error('지도 지형 자료를 확인해 주세요.');
    geometry=data;terrain=terrainSVG(data);
  }).catch(error=>{geometryError=error.message||'지도 지형을 불러오지 못했어요.';}).finally(()=>refresh?.());
}

function terrainSVG(data){
  const rng=random('garden-atlas-relief-1');
  let relief='';
  for(const chain of data.mountainChains||[])for(let k=0;k<chain.length-1;k++){
    const a=chain[k],b=chain[k+1],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    for(let distance=0;distance<length;distance+=31){
      const t=distance/length,x=a[0]+(b[0]-a[0])*t+(rng()-.5)*20,y=a[1]+(b[1]-a[1])*t;
      relief+=`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><path d="M-12 7 0-16 15 7Z" fill="#8d9b6e"/><path d="M0-16 1 5 15 7Z" fill="#708663"/><path d="M-4-8 0-16 5-7" stroke="#e9e0ba" fill="none"/><path d="M19 14V2M13 8 19-5 26 8Z" stroke="#557c61" fill="#6b936a"/></g>`;
    }
  }
  return `<defs><linearGradient id="geo-ocean" x2="0" y2="1"><stop stop-color="#9bbfb8"/><stop offset="1" stop-color="#78aaa8"/></linearGradient><linearGradient id="geo-earth" x2=".4" y2="1"><stop stop-color="#bdc495"/><stop offset="1" stop-color="#d9ddb2"/></linearGradient><pattern id="geo-waves" width="74" height="38" patternUnits="userSpaceOnUse"><path d="M7 25Q18 30 29 25M45 7Q55 12 65 7" fill="none" stroke="#dcebd7" stroke-width="1" opacity=".35"/></pattern><pattern id="geo-grain" width="49" height="53" patternUnits="userSpaceOnUse"><circle cx="9" cy="13" r="1" fill="#eef0cd" opacity=".6"/><path d="M28 36h4M37 9h2" stroke="#7f976c" stroke-opacity=".18"/></pattern><path id="geo-land-shape" d="${esc(data.land)}"/><clipPath id="geo-land-clip"><use href="#geo-land-shape"/></clipPath></defs><rect x="-2500" y="-2500" width="6000" height="7000" fill="url(#geo-ocean)"/><rect x="-2500" y="-2500" width="6000" height="7000" fill="url(#geo-waves)"/><g fill="none" stroke="#547b70" opacity=".14" stroke-width=".8">${(data.graticule||[]).map(d=>`<path d="${esc(d)}"/>`).join('')}</g><use href="#geo-land-shape" transform="translate(0 7)" fill="#487867" opacity=".25"/><use href="#geo-land-shape" fill="none" stroke="#e9e3bd" stroke-width="12" stroke-linejoin="round"/><use href="#geo-land-shape" fill="url(#geo-earth)" stroke="#6b886c" stroke-width="1.8"/><use href="#geo-land-shape" fill="url(#geo-grain)"/><g clip-path="url(#geo-land-clip)" pointer-events="none">${(data.mountainChains||[]).map(chain=>`<path d="M${chain.map(p=>p.join(',')).join('L')}" fill="none" stroke="#81996e" stroke-width="55" stroke-linecap="round" opacity=".2"/>`).join('')}<g opacity=".7">${relief}</g><g fill="none" stroke="#4d98a2" stroke-width="1.6" opacity=".8">${(data.rivers||[]).map(d=>`<path d="${esc(d)}"/>`).join('')}</g></g><g class="geo-place-labels" pointer-events="none">${(data.labels||[]).map(label=>`<text x="${label.p[0]}" y="${label.p[1]}" class="geo-place-${esc(label.type)}">${esc(label.text)}</text>`).join('')}</g>`;
}

const CITY_THEMES=[
  {roof:'#aa8951',wall:'#d7bd87',stone:'#9b9473',accent:'#e8ca76'},
  {roof:'#695b4e',wall:'#dfc79b',stone:'#9e9d83',accent:'#b76743'},
  {roof:'#4d8076',wall:'#e3ce9f',stone:'#a1a38c',accent:'#d5aa59'},
  {roof:'#477a72',wall:'#ded3b2',stone:'#a4aa97',accent:'#c4a15d'},
  {roof:'#587c6b',wall:'#ded2ad',stone:'#a0a58e',accent:'#cfac6b'},
  {roof:'#556a75',wall:'#e6d7b9',stone:'#aaad9c',accent:'#c68252'},
  {roof:'#5a6f7a',wall:'#e4cfab',stone:'#adaf9c',accent:'#d4a252'},
  {roof:'#567685',wall:'#bf836e',stone:'#b7b9a9',accent:'#e1c779'}
];
const cityLine=(d,color,width=1)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

// Civic scenery shows earned development, not extra owned or usable buildings.
// Its fixed footprint never changes a nation's cells or its village coordinates.
function cityDevelopment(member){
  const stage=Number.isInteger(member.developmentVisualLevel)?Math.max(0,Math.min(3,member.developmentVisualLevel)):0;
  const era=member.era,theme=CITY_THEMES[era]||CITY_THEMES[0],early=era===0,modern=era===7;
  if(!stage)return {back:'',front:''};
  const civicHall=(x,y,wide=false)=>{
    const w=wide?15:11,h=modern?22:13;
    const walls=`<path d="M${-w} 0V${-h}L0 ${-h-5} ${w} ${-h}V0L0 6Z" fill="${theme.wall}" stroke="#596856" stroke-width=".8"/><path d="M0 ${-h-5} ${w} ${-h}V0L0 6Z" fill="#705e48" opacity=".2"/>`;
    const roof=modern?`<path d="M${-w-2} ${-h}V${-h-4}L0 ${-h-10} ${w+2} ${-h-4}V${-h}L0 ${-h-6}Z" fill="${theme.roof}"/>`:
      early?`<path d="M${-w-3} ${-h} 0 ${-h-15} ${w+3} ${-h} 0 ${-h+5}Z" fill="${theme.roof}" stroke="#796d48" stroke-width=".8"/>${cityLine(`M0 ${-h-15} ${w-3} ${-h}M-5 ${-h-9} ${-w+3} ${-h}`,theme.accent,.8)}`:
      `<path d="M${-w-5} ${-h-1}Q-7 ${-h-3} 0 ${-h-15}Q7 ${-h-3} ${w+5} ${-h-1}L0 ${-h+5}Z" fill="${theme.roof}" stroke="#465c54" stroke-width=".9"/>${cityLine(`M${-w-3} ${-h-1} 0 ${-h-12} ${w+3} ${-h-1}`,theme.accent,.8)}`;
    const windows=modern?`<path d="M${-w+3} ${-h+5}h5v6h-5ZM3 ${-h+2}h5v6H3Z" fill="#b8d8d4"/>`:`<path d="M${-w+3} -9h4v5h-4ZM4-9h4v5H4Z" fill="#626e57"/>`;
    return `<g class="geo-civic-hall" transform="translate(${x} ${y})">${walls}${roof}${windows}<path d="M-3 4V-6H3V4L0 6Z" fill="#54614f"/></g>`;
  };
  const fields=`<g class="geo-city-gardens"><path d="M-43 13-28 6-13 13-28 21Z" fill="#9db76b" stroke="#c5cf8e" stroke-width="1"/>${cityLine('M-37 13-27 18M-31 10-20 15','#dfe3a5',1.4)}<path d="M23 21 35 15 47 21 35 27Z" fill="#d6bd72"/>${cityLine('M28 21 36 25M34 18 43 22','#edf0b1',1.2)}</g>`;
  const paving=`<path class="geo-civic-avenue" d="M-43 0 40 22M-16-22 17 30" stroke="${modern?'#dce1d3':'#e4d2a3'}" stroke-width="${stage===3?7:5}" fill="none" stroke-linecap="round"/>`;
  const backWalls=stage>=2?`<g class="geo-city-wall-back"><path d="M-45 10V-3L0-25 45-3V10L0-12Z" fill="${early?'#9a815a':theme.stone}" stroke="#69745b" stroke-width="1"/>${cityLine('M-45-3 0-25 45-3','#e4d9b3',2)}${[-32,-16,16,32].map(x=>`<path d="M${x} ${Math.abs(x)*.49-25}v-5h5v5" stroke="${early?'#705f43':'#7e8673'}" stroke-width="3"/>`).join('')}</g>`:'';
  const skyline=stage>=2?`${civicHall(-25,-2)}${stage>=3?civicHall(22,-10,true):''}`:'';
  const back=`<g class="geo-city-development" data-development-level="${stage}" data-era-family="${modern?'modern':early?'ancient':'tiled'}" pointer-events="none" aria-hidden="true">${fields}${paving}${backWalls}${skyline}</g>`;
  const frontWall=stage>=2?`<g class="geo-city-wall-front"><path d="M-44 13 0 34 44 13V23L0 45-44 23Z" fill="${early?'#ad9368':theme.stone}" stroke="#737e66" stroke-width=".8"/><path d="M-44 13 0 34 44 13" fill="none" stroke="#e4dcc0" stroke-width="2"/>${cityLine('M-35 21-5 36M6 35 36 21','#8b937a',.8)}${stage===2?'<path d="M-5 42V33Q0 27 5 33V42L0 45Z" fill="#4b6553"/>':''}</g>`:'';
  const gate=stage===3?`<g class="geo-city-grand-gate" transform="translate(26 20)"><path d="M-11 0V-13H11V0L0 6Z" fill="${theme.wall}" stroke="#6c715a" stroke-width=".8"/><path d="M-4 5V-7Q0-11 4-7V5Z" fill="#496153"/>${modern?`<path d="M-14-14H14V-18H-14Z" fill="${theme.roof}"/>`:`<path d="M-16-13Q-7-14 0-26Q7-14 16-13L0-7Z" fill="${theme.roof}" stroke="#4e6257" stroke-width="1"/>${cityLine('M-13-13 0-23 13-13',theme.accent,1)}`}</g>`:'';
  const lights=stage===3?`<g class="geo-city-lights">${[-39,40].map(x=>`<g transform="translate(${x} 27)">${cityLine('M0 0V-16','#6f775e',1.3)}<path d="M-3-17H3V-11H-3Z" fill="${theme.accent}" stroke="#8b7750" stroke-width=".6"/><path d="M-1-16H1V-12H-1Z" fill="#fff0b9"/></g>`).join('')}</g>`:'';
  return {back,front:`<g class="geo-city-development-front" pointer-events="none" aria-hidden="true">${frontWall}${gate}${lights}</g>`};
}

function citySVG(member){
  const development=cityDevelopment(member);
  const scale=.32+(member.landSize-9)*.012;
  const points=[[-9,-6],[18,4],[-33,4],[1,17],[37,17],[-22,26]];
  const buildings=(member.landmarks||[]).map((item,index)=>`<g class="atlas-landmark" data-kind="${esc(item.kind)}" data-level="${item.level}" transform="translate(${points[index][0]} ${points[index][1]}) scale(${scale})">${buildingArt(item.kind,item.level)}</g>`).join('');
  const road=member.buildingCount?`<path d="${member.era<2?'M-37 6Q-3-10 38 18':'M-42 5 35 20M-12-13 12 27M-28 17 27-1'}" stroke="${member.era===7?'#d9ded0':'#e1ca92'}" stroke-width="${member.era>4?5:3.5}" fill="none" stroke-linecap="round"/>`:'';
  const exhibits=member.exhibitCount?`<g class="geo-exhibition" transform="translate(0 30)"><path d="M-17-3 0-10 17-3 0 4Z" fill="#f6e4af"/><path d="M-17-3V2L0 9 17 2V-3L0 4Z" fill="#b39862"/>${Array.from({length:member.exhibitCount},(_,i)=>`<path d="M${-11+i*8} -8v-5h5v5q-2 5-5 0" fill="#d1a953" stroke="#826c3e" stroke-width=".7"/>`).join('')}</g>`:'';
  return `<ellipse cy="14" rx="45" ry="19" fill="#365a42" opacity=".13"/>${development.back}${road}${buildings}${development.front}${exhibits}<path d="M-39 8V-24" stroke="#775f3d" stroke-width="2"/><path d="M-38-24  -20-20 -38-12Z" fill="${member.own?'#eec66d':COLORS[member.atlasSlot]}" stroke="#f8ecc6"/>`;
}

function eraName(member,data){return data?.eras?.find(era=>era.id===member.era)?.name||ERAS[member.era]||ERAS[0];}
function panelHTML(member,data){
  if(!member)return '<div class="geo-panel-empty"><span>✧</span><h2>교실의 첫 나라를 기다려요</h2><p>학생이 학급에 들어오면 나라가 나타나요. 나라의 위치는 다음에도 그대로 이어져요.</p></div>';
  const position=geometry.slots[member.atlasSlot].centerGeo;
  return `<div class="geo-panel-title"><span class="geo-number" style="--nation-color:${COLORS[member.atlasSlot]}">${String(member.atlasSlot+1).padStart(2,'0')}</span><div><span>${esc(member.nickname)}의 나라${member.own?' · 내 나라':''}</span><h2>${esc(member.nationName)}</h2></div></div><button type="button" class="geo-visit" data-action="atlas-visit" data-id="${esc(member.id)}" data-own="${member.own}">${member.own?'내 마을로 돌아가기':'친구 마을 구경하기'} <span>→</span></button><div class="geo-panel-preview"><svg viewBox="-74 -70 148 126" aria-hidden="true">${citySVG(member)}</svg><span>${esc(eraName(member,data))}</span></div><dl class="geo-facts"><div><dt>나라의 넓이</dt><dd>${member.landArea}<small>칸</small></dd></div><div><dt>건물과 장식</dt><dd>${member.buildingCount}<small>개</small></dd></div><div><dt>발견한 보물</dt><dd>${member.treasureCount}<small>점</small></dd></div><div><dt>전시 중인 보물</dt><dd>${member.exhibitCount}<small>점</small></dd></div></dl><div class="geo-growth" aria-label="땅 확장 ${member.landArea}칸">${[81,121,169,225].map(n=>`<span class="${n<=member.landArea?'is-grown':''}">${n}</span>`).join('')}</div><p class="geo-reserved">최대 225칸까지 자랄 자리가 준비되어 있어요.</p><p class="geo-location">지도 자리 ${member.atlasSlot+1} · 북위 ${position[1].toFixed(1)}° / 동경 ${position[0].toFixed(1)}°</p>`;
}

/** Null keeps the existing class atlas available for old or oversized rooms. */
export function geographicAtlasHTML({data,members=[],board,mode,loading=false,error=''}={}){
  if(typeof window==='undefined')return null;
  if(mode!=='demo'&&(board?.atlas?.version!=='korea-atlas-1'||board.atlas.status!=='ready'))return null;
  if(members.length>21)return null;
  const countries=members.map(member=>({...member,atlasSlot:mode==='demo'?20:member.atlasSlot}));
  if(countries.some(member=>!validSlot(member.atlasSlot)))return null;
  loadGeometry();
  if(!geometry)return null;
  try{validate(geometry,countries.map(member=>({id:member.id,slot:member.atlasSlot,tiles:member.landArea})));}catch{return null;}
  const key=mode==='demo'?'demo':String(board?.room?.id||board?.room?.name||'class');
  if(classKey!==key){classKey=key;camera=baseCamera();selectedId='';cameraMode='initial';viewportSize=null;panelOpen=false;listOpen=false;}
  else if(typeof document!=='undefined'){const list=document.querySelector('.geo-country-legend');if(list)listOpen=list.open;}
  const selected=countries.find(member=>member.id===selectedId)||countries.find(member=>member.own)||countries[0];
  selectedId=selected?.id||'';camera??=baseCamera();context={data,members:countries};
  const shapes=countries.map(member=>`<g class="geo-country${member.id===selectedId?' is-selected':''}${member.own?' is-own':''}" style="--nation-color:${COLORS[member.atlasSlot]}" data-action="geo-select" data-id="${esc(member.id)}" role="button" tabindex="0" aria-pressed="${member.id===selectedId}" aria-label="${esc(member.nickname)}의 ${esc(member.nationName)}, ${member.landArea}칸, ${esc(eraName(member,data))}"><path class="geo-territory" d="${esc(territory(geometry,member.atlasSlot,member.landArea).d)}"/><title>${esc(member.nationName)} · ${esc(member.nickname)} · ${member.landArea}칸</title></g>`).join('');
  const cities=countries.map(member=>{const center=geometry.slots[member.atlasSlot].center;return `<g class="geo-city${member.id===selectedId?' is-selected':''}${member.own?' is-own':''}" transform="translate(${center[0]} ${center[1]})" data-action="geo-select" data-id="${esc(member.id)}" aria-hidden="true"><g class="geo-city-art">${citySVG(member)}</g><title>${esc(member.nationName)} · ${esc(member.nickname)}</title></g>`;}).join('');
  const own=countries.find(member=>member.own),total=countries.reduce((n,m)=>n+m.landArea,0);
  return `<section class="section-screen world-atlas-screen geographic-atlas-screen" aria-label="한반도와 남만주의 학급 지도"><header class="geo-heading"><strong>${esc(mode==='demo'?'고조선 체험 지도':board?.room?.name||'우리의 문명 지도')}</strong><span><b>${countries.length}</b>나라 · <b>${total.toLocaleString('ko-KR')}</b>칸</span>${mode!=='demo'?`<button type="button" class="geo-refresh" data-action="atlas-refresh" ${loading?'disabled':''}>${loading?'불러오는 중':'새로고침'}</button>`:'<button data-action="atlas-join">학급 들어가기</button>'}</header>${error?`<p class="geo-notice" role="alert">${esc(error)} · 마지막으로 확인한 지도예요.</p>`:''}<div class="geo-layout"><div class="geo-map-shell"><div class="geo-map-toolbar" role="group" aria-label="지도 조작"><button data-action="geo-fit" aria-pressed="${cameraMode==='overview'||cameraMode==='initial'}">전체지도</button><button data-action="geo-cities" aria-pressed="${cameraMode==='cities'}">도시 크게</button>${own?`<button data-action="geo-own" data-id="${esc(own.id)}">내 나라 찾기</button>`:''}<button data-action="geo-info" aria-pressed="${panelOpen}">나라 정보</button><div class="geo-zoom-controls"><button data-action="geo-zoom" data-factor="0.8" aria-label="지도 확대">＋</button><button data-action="geo-zoom" data-factor="1.25" aria-label="지도 축소">−</button></div><details class="geo-country-legend" ${listOpen?'open':''}><summary>나라 목록 <b>${countries.length}</b> <span>⌄</span></summary><div>${countries.map(member=>`<button type="button" class="geo-legend-item${member.id===selectedId?' is-selected':''}" style="--nation-color:${COLORS[member.atlasSlot]}" data-action="geo-select" data-id="${esc(member.id)}" aria-pressed="${member.id===selectedId}"><i>${member.atlasSlot+1}</i><span><strong>${esc(member.nationName)}</strong><small>${esc(member.nickname)}${member.own?' · 나':''} · ${member.landArea}칸</small></span></button>`).join('')}</div></details><output class="geo-zoom-value" aria-label="지도 배율">${Math.round(1180/camera.w*100)}%</output></div><div class="geo-map-viewport" tabindex="0" aria-label="지도. 방향키로 이동, 더하기와 빼기로 확대·축소, 0으로 전체 보기"><svg class="geo-map" viewBox="${camera.x} ${camera.y} ${camera.w} ${camera.h}" role="group" aria-label="한반도·요동·만주 남부 지형과 가상 학급 나라">${terrain}<g class="geo-territories">${shapes}</g><g class="geo-cities">${cities}</g><g class="geo-compass" transform="translate(1015 89)" aria-hidden="true"><path d="M0-30 8 0 0 25-8 0Z" fill="#f2e4bd" stroke="#537466" stroke-width="2"/><path d="M0-30V25L8 0Z" fill="#638578"/><text y="-42" text-anchor="middle">북</text></g><g class="geo-labels"></g></svg></div></div><aside class="geo-panel" aria-label="선택한 나라" ${panelOpen?'':'hidden'}><button class="geo-panel-close" data-action="geo-panel-close" aria-label="나라 정보 닫기">×</button><div class="geo-panel-content">${panelHTML(selected,data)}</div></aside></div><footer class="geo-footnote"><span title="실제 지형 위의 가상 학급 나라예요. 특정 시대의 국경이나 현재 국가의 영토가 아니에요.">가상 학급 나라 · 끌어서 이동 · ＋/− 확대</span><a href="./atlas/data/NOTICE.md" target="_blank" rel="noopener noreferrer">GSHHG · 출처·라이선스 ↗</a></footer></section>`;
}

export function geographicAtlasLoadError(){return geometryError;}
const viewport=()=>document.querySelector('.geo-map-viewport');
const viewportDimensions=()=>{const box=viewport()?.getBoundingClientRect();return box?{width:Math.max(1,box.width),height:Math.max(1,box.height)}:null;};
const selectedMember=()=>context?.members.find(member=>member.id===selectedId);
function focusSelected(){
  const dimensions=viewportDimensions(),member=selectedMember();if(!dimensions||!member)return;
  const focused=focusAtlasCamera(geometry.slots[member.atlasSlot].center,dimensions.width,dimensions.height,{worldWidth:600});
  camera={...focused,
    x:focused.w>1100?(1100-focused.w)/2:Math.max(0,Math.min(1100-focused.w,focused.x)),
    y:focused.h>1346?(1346-focused.h)/2:Math.max(0,Math.min(1346-focused.h,focused.y))};
}

/** Full-screen CSS owns size; this hook only corrects the camera aspect. */
export function layoutGeographicAtlas(){
  const dimensions=viewportDimensions();if(!dimensions)return;
  const changed=!viewportSize||Math.abs(viewportSize.width-dimensions.width)>.5||Math.abs(viewportSize.height-dimensions.height)>.5;
  if(cameraMode==='initial')cameraMode=dimensions.width<520&&selectedMember()?'cities':'overview';
  if(changed){
    if(cameraMode==='overview')camera=fitAtlasCamera(dimensions.width,dimensions.height,{padding:20});
    else if(cameraMode==='cities')focusSelected();
    else if(camera){const center=[camera.x+camera.w/2,camera.y+camera.h/2];camera=focusAtlasCamera(center,dimensions.width,dimensions.height,{worldWidth:camera.w});}
  }
  viewportSize=dimensions;
  schedulePaint(true);
}
function schedulePaint(labels=true){
  paintLabels=paintLabels||labels;if(paintFrame)return;
  paintFrame=requestAnimationFrame(()=>{paintFrame=0;const relabel=paintLabels;paintLabels=false;paintCamera(relabel);});
}
function paintCamera(relabel=true){
  const svg=document.querySelector('.geo-map');if(!svg||!camera)return;
  svg.setAttribute('viewBox',`${camera.x} ${camera.y} ${camera.w} ${camera.h}`);
  const dimensions=viewportDimensions();if(!dimensions)return;
  const overview=fitAtlasCamera(dimensions.width,dimensions.height,{padding:20});
  const output=document.querySelector('.geo-zoom-value');if(output)output.textContent=`${Math.round(overview.w/camera.w*100)}%`;
  for(const button of document.querySelectorAll('[data-action="geo-fit"],[data-action="geo-cities"]'))button.setAttribute('aria-pressed',String(button.dataset.action==='geo-fit'?cameraMode==='overview':cameraMode==='cities'));
  const scale=dimensions.width/camera.w,artScale=Math.max(1,Math.min(2.1,52/(90*scale)));
  for(const art of svg.querySelectorAll('.geo-city-art'))art.setAttribute('transform',`scale(${artScale})`);
  if(relabel)renderLabels(dimensions,scale);
}
function renderLabels(dimensions,scale){
  const layer=document.querySelector('.geo-labels');if(!layer||!context)return;
  const members=new Map(context.members.map(member=>[member.id,member]));
  const labels=layoutAtlasLabels(context.members.map(member=>{const center=geometry.slots[member.atlasSlot].center;return {id:member.id,x:center[0],y:center[1],name:`${String(member.atlasSlot+1).padStart(2,'0')} ${member.nationName}`,own:member.own,selected:member.id===selectedId};}),camera,dimensions,{fontSize:13,cityRadius:28});
  layer.innerHTML=labels.filter(label=>label.visible).map(label=>{
    const member=members.get(label.id),selected=label.id===selectedId,worldStroke=1/scale;
    const centerX=label.x+label.width/2,firstY=label.y+(label.height-label.lines.length*label.worldFontSize*1.3)/2+label.worldFontSize;
    return `<g class="geo-label${selected?' is-selected':''}${member.own?' is-own':''}" style="--nation-color:${COLORS[member.atlasSlot]}" data-action="geo-select" data-id="${esc(member.id)}" role="button" tabindex="0" aria-pressed="${selected}" aria-label="${esc(member.nationName)} · ${esc(member.nickname)} · ${member.landArea}칸"><path class="geo-label-leader" d="M${label.anchorX} ${label.anchorY}L${label.leaderX} ${label.leaderY}" stroke-width="${worldStroke}"/><rect x="${label.x}" y="${label.y}" width="${label.width}" height="${label.height}" rx="${5/scale}" stroke-width="${worldStroke}"/><text text-anchor="middle" font-size="${label.worldFontSize}">${label.lines.map((line,index)=>`<tspan x="${centerX}" y="${firstY+index*label.worldFontSize*1.3}">${esc(line)}</tspan>`).join('')}</text></g>`;
  }).join('');
}
function zoomCamera(factor){if(!camera)return;const width=Math.max(260,Math.min(5000,camera.w*factor)),ratio=width/camera.w;camera={x:camera.x+camera.w*(1-ratio)/2,y:camera.y+camera.h*(1-ratio)/2,w:width,h:camera.h*ratio};cameraMode='custom';schedulePaint(true);}
function showPanel(show){
  panelOpen=show;const panel=document.querySelector('.geo-panel');if(panel)panel.hidden=!show;
  document.querySelector('[data-action="geo-info"]')?.setAttribute('aria-pressed',String(show));
}
function selectCountry(id,focus=false){
  const member=context?.members.find(item=>item.id===id);if(!member)return;
  selectedId=id;
  for(const node of document.querySelectorAll('.geo-country,.geo-city,.geo-legend-item')){const active=node.dataset.id===id;node.classList.toggle('is-selected',active);if(node.hasAttribute('aria-pressed'))node.setAttribute('aria-pressed',String(active));}
  const panel=document.querySelector('.geo-panel-content');if(panel)panel.innerHTML=panelHTML(member,context.data);
  if(focus){cameraMode='cities';focusSelected();showPanel(false);}
  else{showPanel(true);if(cameraMode==='cities')focusSelected();}
  const list=document.querySelector('.geo-country-legend');if(list)list.open=false;listOpen=false;
  schedulePaint(true);
}
export function handleGeographicAtlasAction(element){
  const action=element?.dataset?.action;if(!action?.startsWith('geo-'))return false;
  if(Date.now()<ignoreClickUntil)return true;
  if(action==='geo-select')selectCountry(element.dataset.id);
  else if(action==='geo-own')selectCountry(element.dataset.id,true);
  else if(action==='geo-zoom')zoomCamera(Number(element.dataset.factor)||1);
  else if(action==='geo-fit'){const size=viewportDimensions();if(size){cameraMode='overview';camera=fitAtlasCamera(size.width,size.height,{padding:20});showPanel(false);schedulePaint(true);}}
  else if(action==='geo-cities'){cameraMode='cities';focusSelected();showPanel(false);schedulePaint(true);}
  else if(action==='geo-info')showPanel(!panelOpen);
  else if(action==='geo-panel-close')showPanel(false);
  return true;
}
export function installGeographicAtlasInteractions(rerender){
  refresh=rerender;if(installed)return;installed=true;
  window.addEventListener('resize',layoutGeographicAtlas);
  document.addEventListener('toggle',event=>{if(event.target.matches?.('.geo-country-legend'))listOpen=event.target.open;},true);
  document.addEventListener('pointerdown',event=>{
    const area=event.target.closest('.geo-map-viewport');if(!area||event.button!==0||!camera)return;
    const svg=area.querySelector('.geo-map'),matrix=svg.getScreenCTM();
    drag={viewport:area,svg,id:event.pointerId,x:event.clientX,y:event.clientY,camera:{...camera},scale:matrix?Math.hypot(matrix.a,matrix.b):1,moved:false};
  },{passive:true});
  document.addEventListener('pointermove',event=>{
    if(!drag||drag.id!==event.pointerId)return;const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<7)return;
    if(!drag.moved){drag.moved=true;drag.viewport.classList.add('is-dragging');try{drag.viewport.setPointerCapture(event.pointerId);}catch{}}
    camera={...drag.camera,x:drag.camera.x-dx/drag.scale,y:drag.camera.y-dy/drag.scale};cameraMode='custom';schedulePaint(false);
  },{passive:true});
  const endDrag=event=>{if(!drag||event.pointerId!==drag.id)return;if(drag.moved){ignoreClickUntil=Date.now()+320;schedulePaint(true);}drag.viewport.classList.remove('is-dragging');try{drag.viewport.releasePointerCapture(event.pointerId);}catch{}drag=null;};
  document.addEventListener('pointerup',endDrag,{passive:true});document.addEventListener('pointercancel',endDrag,{passive:true});
  document.addEventListener('wheel',event=>{if(!event.target.closest('.geo-map-viewport'))return;event.preventDefault();zoomCamera(event.deltaY>0?1.1:.9);},{passive:false});
  document.addEventListener('keydown',event=>{
    if(!event.target.closest('.geographic-atlas-screen')||event.target.closest('input,select,textarea')||!camera)return;
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)){event.preventDefault();camera.x+=event.key==='ArrowLeft'?-camera.w*.1:event.key==='ArrowRight'?camera.w*.1:0;camera.y+=event.key==='ArrowUp'?-camera.h*.1:event.key==='ArrowDown'?camera.h*.1:0;cameraMode='custom';schedulePaint(true);}
    else if(event.key==='+'||event.key==='='){event.preventDefault();zoomCamera(.8);}
    else if(event.key==='-'){event.preventDefault();zoomCamera(1.25);}
    else if(event.key==='0'){event.preventDefault();handleGeographicAtlasAction({dataset:{action:'geo-fit'}});}
  });
}
