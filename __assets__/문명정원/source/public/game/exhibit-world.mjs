import {treasureArt} from './artifact-art.mjs';

// The public exhibition is a small pier outside the buildable diamond. It reads
// the existing three saved exhibit slots and never changes a nation's records.
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const round=value=>Math.round(value*100)/100;
const path=(d,fill,extra='')=>`<path d="${d}" fill="${fill}" ${extra}/>`;
const stroke=(d,color,width=1,extra='')=>path(d,'none',`stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}`);
const ellipse=(x,y,rx,ry,color,extra='')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${color}" ${extra}/>`;
const label=(text,x,y,size=9,color='#42533b',extra='')=>`<text x="${x}" y="${y}" text-anchor="middle" font-family="Pretendard, Noto Sans KR, sans-serif" font-size="${size}" fill="${color}" ${extra}>${esc(text)}</text>`;

/** Center of the exhibit objects, useful for the village camera's focus action. */
export function exhibitionFocus(layout){
  return {x:layout.originX,y:layout.height-94};
}

function wrapName(value,limit=10){
  const text=String(value??'');
  if(Array.from(text).length<=limit)return [text];
  const chars=Array.from(text),prefix=chars.slice(0,limit+1).join('');
  const space=prefix.lastIndexOf(' '),cut=space>=4?space:limit;
  const first=chars.slice(0,cut).join('').trim();
  const rest=chars.slice(cut).join('').trim();
  const second=Array.from(rest).length>limit?Array.from(rest).slice(0,limit-1).join('')+'…':rest;
  return [first,second];
}

function deck(){
  const planks=Array.from({length:10},(_,i)=>{
    const y=-32+i*7,half=176*(1-Math.abs(y)/38);
    return stroke(`M${round(-half)} ${y}H${round(half)}`,'#e6c798',.85,'opacity=".48"');
  }).join('');
  const posts=[[-177,0],[177,0],[-91,20],[91,20]].map(([x,y])=>
    path(`M${x-3} ${y-7}v16l6 1v-16Z`,'#74583d')+
    ellipse(x,y-7,4.5,2.4,'#e0c28e')+
    stroke(`M${x-1} ${y-5}v12`,'#bb9665',1)
  ).join('');
  return `<g class="exhibition-deck" pointer-events="none" aria-hidden="true">
    ${ellipse(0,34,184,21,'#1d5a59','opacity=".2"')}
    ${path('M0-38 180 0 0 39-180 0Z','#d2ad77','stroke="#72583d" stroke-width="1.2"')}
    ${planks}
    ${path('M-180 0 0 39v13L-180 13Z','#927043')}
    ${path('M0 39 180 0v13L0 52Z','#80613e')}
    ${stroke('M-180 1 0 40 180 1','#e8ce99',2)}
    ${stroke('M-174 11 0 48 174 11','#b4935b',1.25)}
    ${stroke('M-160-3 0-36 160-3','#f2dcb1',1.25,'opacity=".7"')}
    ${posts}
    ${path('M-52 39H52v16H-52Z','#264b3c','stroke="#d9bf83" stroke-width="1"')}
    ${label('보물 전시마당',0,50,8.7,'#fff0c1','font-weight="700" letter-spacing=".4"')}
  </g>`;
}

function bridge(){
  return `<g pointer-events="none" aria-hidden="true">
    ${path('M-15-53 15-53 22-23-22-23Z','#bf965e','stroke="#8f7249" stroke-width="1"')}
    ${[-48,-42,-35,-28].map(y=>stroke(`M${round(-15+(-53-y)*.22)} ${y}H${round(15-(-53-y)*.22)}`,'#f0d29e',1.2)).join('')}
    ${stroke('M-17-51-23-24M17-51 23-24','#e4c48a',2)}
  </g>`;
}

function emptyObject(){
  return `<g class="exhibit-empty-sign" pointer-events="none">
    ${path('M-21-53H21v35H-21Z','#ead9ab','stroke="#b69b69" stroke-width="1.1"')}
    ${stroke('M0-46v19M-9-36.5H9','#7f9362',3)}
    ${stroke('M-15-49H14','#fff0cd',1.2)}
  </g>`;
}

function displaySlot(item,slot,data,{readOnly=false}={}){
  const filled=!!item,interactive=filled||!readOnly;
  const era=filled?data.eras?.find(e=>e.id===item.era)?.name||'역사 보물':'';
  const rarity=filled?data.rarities?.[item.rarity]:null;
  // Data colors are only accepted as literal hex colors in the SVG attribute.
  const accent=/^#[0-9a-f]{3,8}$/i.test(rarity?.color||'')?rarity.color:'#799876';
  const names=wrapName(filled?item.name:readOnly?'다음 발견을 기다려요':'보물 올리기');
  const accessible=filled?`전시대 ${slot+1} · ${item.name} · ${era} · 보물 이야기 보기`:`전시대 ${slot+1} · ${readOnly?'빈 전시대':'보물 올리기'}`;
  const identity=interactive?`role="button" tabindex="0" data-action="world-exhibit" data-slot="${slot}"${filled?` data-id="${esc(item.id)}"`:''}`:'role="img"';
  return `<g class="world-exhibit ${filled?'is-filled':'is-empty'} ${interactive?'is-interactive':'is-read-only'}" transform="translate(${(slot-1)*108} 0)" ${identity} aria-label="${esc(accessible)}">
    <title>${esc(accessible)}</title>
    <rect class="exhibit-hit-area" x="-52" y="-86" width="104" height="128" rx="14" fill="#fff2ce" fill-opacity="0"/>
    <g class="exhibit-display" pointer-events="none">
      ${ellipse(0,5,43,12,'#49613e','opacity=".2"')}
      ${ellipse(0,-26,47,39,filled?'#fff0bd':'#e8e6c7',`opacity="${filled?'.12':'.06'}" class="exhibit-ambient-halo"`)}
      ${path('M-32-10 0-22 32-10v14L0 16-32 4Z','#b6b28b','stroke="#736f50" stroke-width=".8"')}
      ${path('M-32-10 0 2v14L-32 4Z','#e7ddba')}
      ${path('M0 2 32-10v14L0 16Z','#bcae83')}
      ${path('M-36-13 0-26 36-13 0 1Z','#f6ecd0','stroke="#bca675" stroke-width="1"')}
      ${stroke('M-34-11 0 1 34-11',accent,1.8)}
      ${filled?`<g class="exhibit-glass-back">${path('M-36-77Q-36-84-29-84H29Q36-84 36-77V-18L0-5-36-18Z','#c4e0cd','fill-opacity=".09" stroke="#e3ecce" stroke-opacity=".55" stroke-width="1.1"')}${stroke('M-28-81H25M-32-73v43','#fff7d7',1.15,'opacity=".42"')}</g><g class="exhibited-artifact" transform="translate(-36 -86) scale(.5625)">${treasureArt(item.kind)}</g>${path('M-31-74-26-79H-19L-31-65Z','#fff9e2','opacity=".28"')}${path('M27-34 31-39v13L27-21Z','#fff9e2','opacity=".2"')}`:emptyObject()}
      ${ellipse(-35,-13,2.3,1.4,'#d8bd7f')}${ellipse(35,-13,2.3,1.4,'#d8bd7f')}
      <rect class="exhibit-selection-ring" x="-50" y="-87" width="100" height="130" rx="12" fill="none" stroke="#fff0a7" stroke-width="2" opacity="0"/>
      <rect class="exhibit-nameplate-shadow" x="-49" y="12" width="98" height="34" rx="5" fill="#496149" opacity=".25"/>
      <rect class="exhibit-nameplate" x="-49" y="9" width="98" height="34" rx="5" fill="#fff2ce" stroke="#b29862" stroke-width="1"/>
      ${names.length>1?label(names[0],0,20,8.8,'#3c513a','font-weight="700"')+label(names[1],0,30,8.8,'#3c513a','font-weight="700"'):label(names[0],0,24,9.3,'#3c513a','font-weight="700"')}
      ${label(`${slot+1}번${filled?' · '+era:readOnly?' · 전시 준비 중':' · 눌러서 꾸미기'}`,0,39,6.8,'#80704b')}
    </g>
  </g>`;
}

/**
 * Append after the world's foreground group. Empty visitor slots are inert;
 * every displayed object retains its exact saved treasure id and slot number.
 */
export function worldExhibition(layout,nation,data,{readOnly=false}={}){
  if(!layout||!nation)return '';
  const all=Array.isArray(data?.treasures)?data.treasures:[];
  const owned=new Set((nation.treasures||[]).map(item=>item.id));
  const slots=Array.from({length:3},(_,slot)=>{
    const id=nation.exhibits?.[slot];
    const item=owned.has(id)?all.find(t=>t.id===id):null;
    return displaySlot(item||null,slot,data,{readOnly});
  }).join('');
  return `<g class="world-exhibition" transform="translate(${round(layout.originX)} ${round(layout.height-61)})" role="group" aria-label="${esc(nation.nationName||'마을')} 보물 전시마당">
    ${deck()}${bridge()}${slots}
  </g>`;
}

export default worldExhibition;
