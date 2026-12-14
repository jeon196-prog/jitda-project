/* 문명정원 학급 지도 코어 · 원본 게임의 계정/학습 상태를 변경하지 않습니다.
 * 실제 연결 시 slot 배정은 서버에서 원자적으로 저장해야 합니다.
 * Map geometry is derived from GSHHG (see data/NOTICE.md). Application code: MIT.
 */
(function(root){
'use strict';
const TILE_STAGES = Object.freeze([81,121,169,225]);
function hash(value){let h=2166136261;for(const c of String(value)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
function random(seed){let a=hash(seed);return()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
function shuffle(a,seed){a=[...a];const r=random(seed);for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function stageForTiles(n){if(!TILE_STAGES.includes(n))throw new RangeError('땅 크기는 81·121·169·225칸 중 하나여야 합니다.');return TILE_STAGES.indexOf(n);}
function createLayout(memberIds,classSeed,existing={}){
 if(!Array.isArray(memberIds)||memberIds.some(id=>typeof id!=='string'||!id))throw new TypeError('학생 식별자는 비어 있지 않은 문자열이어야 합니다.');
 if(new Set(memberIds).size!==memberIds.length)throw new Error('중복 학생 식별자가 있습니다.');
 if(memberIds.length>21)throw new RangeError('이 지도는 21개 나라를 위한 버전입니다.');
 const result=Object.create(null), used=new Set();
 for(const [id,s] of Object.entries(existing)){
  if(!Number.isInteger(s)||s<0||s>=21||used.has(s))throw new Error('기존 자리 기록이 올바르지 않습니다.');
  Object.defineProperty(result,id,{value:s,writable:true,enumerable:true,configurable:true});used.add(s);
 }
 const pending=memberIds.filter(id=>!Object.hasOwn(result,id)).sort();
 if(used.size+pending.length>21)throw new RangeError('보존된 자리와 새 참여자를 합치면 21명을 초과합니다.');
 const available=shuffle([...Array(21).keys()].filter(s=>!used.has(s)),classSeed);
 for(const id of pending)Object.defineProperty(result,id,{value:available.shift(),writable:true,enumerable:true,configurable:true});
 return result;
}
function territory(data,slot,tiles){
 if(!Number.isInteger(slot)||slot<0||slot>=21)throw new RangeError('존재하지 않는 나라 자리입니다.');
 return data.slots[slot].growth[stageForTiles(tiles)];
}
function validate(data,countries){
 if(!Array.isArray(countries)||countries.length>21)throw new Error('나라 수가 올바르지 않습니다.');
 const owners=new Map(),slots=new Set(),ids=new Set();
 for(const n of countries){
  if(typeof n.id!=='string'||ids.has(n.id)||slots.has(n.slot))throw new Error('나라 또는 자리 중복');
  ids.add(n.id);slots.add(n.slot);
  for(const c of territory(data,n.slot,n.tiles).cellIds){if(owners.has(c))throw new Error('영토 중복');owners.set(c,n.id);}
 }
 return owners;
}
function contacts(data,countries){
 const owners=validate(data,countries),pairs=new Map();
 for(const [c,owner] of owners)for(const n of data.cells[c].neighbors){
  const other=owners.get(n);
  if(other&&owner!==other){const ids=[owner,other].sort();const key=ids.join('|');if(!pairs.has(key))pairs.set(key,{a:ids[0],b:ids[1],edges:0});pairs.get(key).edges++;}
 }
 return [...pairs.values()].map(p=>({...p,edges:p.edges/2}));
}
function growth(data,country,tiles){territory(data,country.slot,tiles);return {...country,tiles};}
const api={TILE_STAGES,hash,random,shuffle,createLayout,territory,contacts,validate,growth};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(root)root.ClassAtlasCore=api;
})(typeof window!=='undefined'?window:globalThis);
