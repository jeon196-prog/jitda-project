import {buildingArt} from './building-art.mjs';
import {worldLayout} from './world-layout.mjs';
import {worldDefs,worldUnderlay,worldForeground,terrainTile} from './world-art.mjs';
import {getVillageIdentity} from './village-identity.mjs';
import {crowdHTML} from './avatar-art.mjs';
import {worldExhibition} from './exhibit-world.mjs';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function rebirthCount(nation){return Math.max(0,Math.floor(Number(nation?.rebirth?.cycle)||0));}
export function rebirthTitle(nation){const count=rebirthCount(nation);return count>=5?'찬란한 문명의 계승자':count>=3?'빛나는 문명의 계승자':count?'새 문명의 개척자':'첫 번째 문명';}
export function rebirthBadgeHTML(nation){const count=rebirthCount(nation);return count?`<span class="rebirth-badge" title="${esc(rebirthTitle(nation))}">✦ 문명 계승 ${count}회</span>`:'';}

/** Decorations sit beyond the southwest shore: no build or exhibition overlap. */
export function rebirthWorldArt(layout,nation){
  const count=rebirthCount(nation);if(!count)return '';
  const x=112,y=layout.centerY+80;
  const banners=count>=2?`<g fill="#34776a" stroke="#e5c881" stroke-width="2"><path d="M-121 10v-53m0 1h25v25h-25M121 10v-53m0 1H96v25h25"/><path d="m-112-36 4 6-4 6-4-6ZM112-36l4 6-4 6-4-6Z" fill="#f2df9b" stroke="none"/></g>`:'';
  const lamps=count>=3?[-149,-100,100,149].map((lx,i)=>`<g transform="translate(${lx},${i%2?27:15})"><ellipse cy="5" rx="18" ry="9" fill="#f9de902e"/><path d="M0 0v-24h${lx<0?9:-9}" fill="none" stroke="#725c3d" stroke-width="3"/><rect x="${lx<0?4:-14}" y="-22" width="10" height="14" rx="4" fill="#ffe4a0" stroke="#c69c48"/><path d="M${lx<0?9:-9}-7v4" stroke="#bd7e42"/></g>`).join(''):'';
  const rays=count>=5?`<path d="M-34-70 0-86 34-70" fill="none" stroke="#fff0a7" stroke-width="4"/><path d="M-51-68l-8-9M51-68l8-9M0-94v-8" stroke="#e4c066" stroke-width="3"/>`:'';
  const monuments=new Set(nation.rebirth?.monuments||[]);
  const keepsakes=(monuments.has('lantern')?'<g transform="translate(-112,53)"><path d="M-10 0h20l-3-6h-14ZM-5-6v-18H5v18M-13-24h26L0-32Z" fill="#c5c4ac" stroke="#737e66" stroke-width="2"/><rect x="-3" y="-20" width="6" height="7" fill="#ffeaa5"/></g>':'')+(monuments.has('banner')?'<g transform="translate(103,52)"><path d="M0 0v-50" stroke="#8f7143" stroke-width="3"/><path d="M2-48h30v29H2Z" fill="#3b7663" stroke="#d7bb74"/><path d="m17-43 6 9-6 9-6-9Z" fill="#f1d488"/></g>':'')+(monuments.has('memorial')?'<g transform="translate(0,75)"><path d="M-17 0h34l-3-8h-28ZM-9-8v-23l9-12 9 12v23Z" fill="#c7b785" stroke="#847347" stroke-width="2"/><path d="M-4-24H4M-4-18H4" stroke="#766d4d" stroke-width="2"/></g>':'');
  return `<g class="rebirth-world-art" data-rebirth-count="${count}" transform="translate(${x},${y}) scale(.65)" pointer-events="none" aria-label="${esc(rebirthTitle(nation))}의 계승 성문"><ellipse cy="24" rx="159" ry="24" fill="#244a3c24"/>${banners}${lamps}<path d="M-66 13-26-8 25-8 65 13 25 35-25 35Z" fill="${count>=4?'#d9cda1':'#cab986'}" stroke="#aa9966" stroke-width="2"/>${count>=4?'<path d="m-42 13 17-9h50l17 9-17 10h-50Z" fill="none" stroke="#f5e5b2" stroke-width="3"/>':''}<path d="M-58 11v-51h17v51M41 11v-51h17v51" fill="#a34f3e" stroke="#674b35" stroke-width="2"/><path d="M-69-42-51-53h102l18 11-8 8H-61Z" fill="#22594b" stroke="#b69548" stroke-width="3"/><path d="M-77-44q15 0 26-13h102q11 13 26 13l-10 5H-67Z" fill="#427c5d" stroke="#f0d58b" stroke-width="2"/><path d="M-48-65-30-76h60l18 11-7 6h-82Z" fill="#2f7058" stroke="#ddc478" stroke-width="2"/><rect x="-25" y="-38" width="50" height="18" rx="3" fill="#284c40" stroke="#e2bf67" stroke-width="2"/><text y="-25" text-anchor="middle" fill="#ffe6a0" font-size="10" font-weight="800">문명 계승</text><path d="M-47-15h94" stroke="#c59d4f" stroke-width="4"/>${rays}<text y="52" text-anchor="middle" fill="#42624e" font-size="12" font-weight="800">✦ ${count}번 이어 온 문명 ✦</text>${keepsakes}</g>`;
}

/** Saved villages are static artwork; no action attributes or face photos. */
export function historyVillageSVG(snapshot={},data){
  const avatar=Object.fromEntries(['skin','hair','hairStyle','outfitColor','outfitEra','equipment'].filter(key=>snapshot.avatar?.[key]!==undefined).map(key=>[key,snapshot.avatar[key]]));
  const safe={...snapshot,avatar,landLevel:Number(snapshot.landLevel)||0},layout=worldLayout(safe),{size}=layout;
  const identity=getVillageIdentity(safe,data),development=Number(snapshot.developmentVisualLevel)||0;
  const buildings=new Map((snapshot.buildings||[]).map(b=>[`${b.x},${b.y}`,b]));
  const cells=[];for(let y=0;y<size;y++)for(let x=0;x<size;x++)cells.push({x,y});cells.sort((a,b)=>a.x+a.y-b.x-b.y||a.y-b.y);
  const art=cells.map(cell=>{const p=layout.iso(cell.x,cell.y),owned=buildings.get(`${cell.x},${cell.y}`),def=data.buildings.find(b=>b.id===owned?.id);return `<g transform="translate(${p.x},${p.y})">${terrainTile(cell.x,cell.y,{occupied:!!owned,buildingKind:def?.kind||'',identity})}${def?buildingArt(def.kind,Math.max(1,Math.min(3,owned.level||1))):''}</g>`;}).join('');
  const profile={...avatar,level:snapshot.avatarProfile?.level||1,era:avatar.outfitEra==='auto'||avatar.outfitEra===undefined?snapshot.era:avatar.outfitEra,equipment:avatar.equipment};
  const people=crowdHTML(safe,data,{profile,interactive:false,paused:true});
  const exhibition=worldExhibition(layout,safe,data,{readOnly:true}).replace(/\sdata-action="[^"]*"/g,'').replace(/\sdata-id="[^"]*"/g,'').replace(/\srole="button"/g,' role="img"').replace(/\stabindex="0"/g,'');
  return `<svg class="history-village-art island-svg paused" viewBox="0 -5 ${layout.width} ${layout.height+85}" role="img" aria-label="${esc(snapshot.nationName||'지난 나라')}의 보관된 마을 풍경">${worldDefs('history')}${worldUnderlay(layout,{era:safe.era,development,identity,prefix:'history'})}${art}<g class="village-motion paused">${people}</g>${worldForeground(layout,{era:safe.era,development,identity,prefix:'history'})}${exhibition}${rebirthWorldArt(layout,snapshot)}</svg>`;
}
