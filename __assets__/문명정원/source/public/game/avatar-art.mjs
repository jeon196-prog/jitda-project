/** Original, game-styled people. Costumes are inspired by eras, not reconstructions. */
import {worldLayout} from './world-layout.mjs';
import {characterVisual,characterRarityVisual,characterSymbol} from './character-visuals.mjs';
import {historicalPortraitInfo,historicalPortraitCrop,historicalBodyGlyph,historicalIllustrationNote} from './historical-portraits.mjs';
import {getCosmeticItem} from './cosmetic-shop.mjs';
import {cosmeticOutfitGlyph,cosmeticAccessoryGlyph,cosmeticPetGlyph,cosmeticPalette} from './cosmetic-art.mjs';
import {historicalWalkingBodyGlyph,rasterWalkStyle} from './walking-art.mjs';
import {validatePhotoFace,photoFacePngDataUrl} from './photo-face.mjs';
export const AVATAR_DEFAULTS = Object.freeze({skin:'sand',hair:'ink',hairStyle:'short',outfitColor:'jade',outfitEra:'auto'});
export const AVATAR_OPTIONS = Object.freeze({
  skin:[{id:'ivory',label:'밝은 살구',color:'#f7d9bb'},{id:'sand',label:'따뜻한 살구',color:'#e8ba8f'},{id:'honey',label:'꿀빛 갈색',color:'#c88d60'},{id:'cocoa',label:'깊은 갈색',color:'#925e43'}],
  hair:[{id:'ink',label:'먹빛',color:'#343b36'},{id:'chestnut',label:'밤갈색',color:'#66503d'},{id:'brown',label:'부드러운 갈색',color:'#946a44'}],
  hairStyle:[{id:'short',label:'짧은 머리'},{id:'bob',label:'단정한 단발'},{id:'tied',label:'묶은 머리'}],
  outfitColor:[{id:'jade',label:'비취빛',color:'#699b82'},{id:'sky',label:'하늘빛',color:'#7eabc1'},{id:'coral',label:'살구빛',color:'#d58e7e'},{id:'lilac',label:'연보라',color:'#a69abf'},{id:'ochre',label:'황금빛',color:'#c9a665'},{id:'cream',label:'따뜻한 흰빛',color:'#e7ddbd'}],
});
const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp = (value,min,max) => Math.max(min,Math.min(max,Number.isFinite(Number(value))?Number(value):min));
const color = (category,id) => AVATAR_OPTIONS[category].find(option=>option.id===id)?.color || AVATAR_OPTIONS[category].find(option=>option.id===AVATAR_DEFAULTS[category])?.color;
const hash = value => [...String(value??'')].reduce((seed,c)=>Math.imul(seed^c.charCodeAt(0),16777619)>>>0,2166136261);
const pick = (category,seed) => AVATAR_OPTIONS[category][seed%AVATAR_OPTIONS[category].length].id;
const darken = (hex,amount=.18) => '#'+hex.slice(1).match(/../g).map(part=>Math.round(parseInt(part,16)*(1-amount)).toString(16).padStart(2,'0')).join('');
const lighten = (hex,amount=.2) => '#'+hex.slice(1).match(/../g).map(part=>Math.round(parseInt(part,16)+(255-parseInt(part,16))*amount).toString(16).padStart(2,'0')).join('');
const equippedCosmetic=(options,slot)=>{
  if(options.npc||options.isPlayer===false)return null;
  const value=options.cosmetics?.equipped?.[slot]??options.cosmetics?.[slot],item=getCosmeticItem(typeof value==='string'?value:value?.id);
  return item?.slot===slot?item:null;
};

// Costume cues make the collected people readable at village scale. These are
// original game illustrations inspired by their roles, never portrait claims.
const PERSON_ART = Object.freeze({
  jun:{hat:'bronze',beard:'short',prop:'scroll'},wiman:{hat:'bronze',beard:'moustache',prop:'map'},ugeo:{hat:'early-helmet',beard:'short',prop:'sword'},dangun:{hat:'sage',beard:'long',prop:'staff'},
  seong:{hat:'baekje',beard:'short',prop:'scroll'},seondeok:{hat:'silla',prop:'star'},jinheung:{hat:'silla',beard:'short',prop:'sword'},gwanggaeto:{hat:'early-helmet',beard:'short',prop:'sword'},
  choichiwon:{hat:'scholar',prop:'book'},jangbogo:{hat:'sailor',beard:'moustache',prop:'map'},daejoyeong:{hat:'early-helmet',beard:'short',prop:'sword'},munmu:{hat:'silla',beard:'short',prop:'scroll'},
  seohee:{hat:'official',beard:'short',prop:'scroll'},gwangjong:{hat:'official',beard:'short',prop:'book'},ganggamchan:{hat:'helmet',beard:'long',prop:'sword'},wanggeon:{hat:'official',beard:'short',prop:'scroll'},
  ilyeon:{hat:'monk',beard:'short',prop:'book'},munikjeom:{hat:'scholar',beard:'short',prop:'cotton'},choimuseon:{hat:'artisan',beard:'moustache',prop:'hammer'},gongmin:{hat:'official',beard:'short',prop:'brush'},
  saimdang:{hat:'ribbon',prop:'brush'},jangyeongsil:{hat:'artisan',beard:'moustache',prop:'instrument'},yisunshin:{hat:'helmet',beard:'short',prop:'sword'},sejong:{hat:'king',beard:'short',prop:'hangul-book'},
  kimhongdo:{hat:'scholar',beard:'moustache',prop:'brush'},jeongyakyong:{hat:'gat',beard:'short',prop:'book'},heojun:{hat:'official',beard:'short',prop:'medicine'},jeongjo:{hat:'king',beard:'short',prop:'scroll'},
  ahnchangho:{hat:'modern',beard:'moustache',prop:'book'},yundongju:{hat:'student',prop:'book'},yugwansun:{hat:'student-ribbon',hairCue:'student-tied',prop:'flag'},kimgu:{hat:'modern',glasses:true,prop:'book'},
});
function identityArt(character) {
  if(!character)return {};
  const visual=characterVisual(character)||{};
  if(PERSON_ART[character.id])return {...PERSON_ART[character.id],...visual};
  const name=character.name||'',best=Object.entries(character.skills||{}).sort((a,b)=>b[1]-a[1])[0]?.[0];
  if(/농사|곡식/.test(name))return{hat:'straw',prop:'grain',...visual};
  if(/어부|뱃사공/.test(name))return{hat:'straw',prop:'fish',...visual};
  if(/나무꾼/.test(name))return{hat:'headband',prop:'axe',...visual};
  if(/지도/.test(name))return{hat:'scholar',prop:'map',...visual};
  if(/교역|길잡이/.test(name))return{hat:'headband',prop:'bag',...visual};
  if(/실잣/.test(name))return{hat:'ribbon',prop:'thread',...visual};
  return{hat:best==='build'||best==='research'?'artisan':'headband',prop:best==='build'?'hammer':best==='culture'?'vase':'grain',...visual};
}

function personDistinction(character,identity,{cape=true}={}) {
  if(!character)return '';
  const {rarity}=characterRarityVisual(character);
  const symbol=characterSymbol(identity.symbol),accent=identity.trim||'#e7bd67';
  if(rarity==='legendary')return `<g class="v9-npc-distinction v9-npc-legendary" aria-hidden="true" color="${accent}"><ellipse class="v9-npc-ground-sigil" cy="1" rx="27" ry="9" fill="#f9dc7b28" stroke="#edc264" stroke-width="1.7"/><ellipse cy="1" rx="22" ry="6" fill="none" stroke="#fff0bb" stroke-width=".8"/><path d="M-27 1-31-1-35 1-31 3ZM-37 2l-3-1-3 1 3 2ZM27 1l4-2 4 2-4 2Z" fill="#f1ce73"/><g class="v9-npc-halo"><circle cy="-44" r="33" fill="#ffdd7120" stroke="#e5b551" stroke-width="1.3"/><circle cy="-44" r="28" fill="none" stroke="#fff1ba" stroke-width=".8" stroke-dasharray="2 6"/><path d="M-34-59-38-64-42-59-38-54ZM32-29l4-4 4 4-4 4Z" fill="#f3d58a" stroke="#b98a36" stroke-width=".7"/><g transform="translate(0 -76) scale(.65)">${symbol}</g></g>${cape?`<path d="M-13-34Q-22-31-24-10l10 5 3-27M13-34q9 3 11 24l-10 5-3-27" fill="${darken(identity.cloth||'#ba8c58',.28)}" stroke="${accent}" stroke-width="1.5"/>`:''}</g>`;
  if(rarity==='epic')return '<g class="v9-npc-distinction v9-npc-epic" aria-hidden="true"><ellipse cy="1" rx="23" ry="7.5" fill="#bba2d62b" stroke="#a586bd" stroke-width="1.4"/><path d="M-22 1-26-2-30 1-26 4ZM22 1l4-3 4 3-4 3Z" fill="#c4a5df"/></g>';
  if(rarity==='rare')return '<ellipse class="v9-npc-distinction v9-npc-rare" cy="1" rx="20" ry="6.5" fill="#9bd9e326" stroke="#6aaaba" stroke-width="1.15" aria-hidden="true"/>';
  return '';
}

function personEmblem(identity) {
  if(!identity.symbol)return '';
  return `<g class="v9-npc-role-emblem" data-symbol="${identity.symbol}" transform="translate(-3 -25) scale(.37)" color="${identity.trim}"><circle r="11" fill="${darken(identity.cloth,.28)}" stroke="${identity.trim}" stroke-width="1.2"/>${characterSymbol(identity.symbol)}</g>`;
}
function personHat(kind,hair,trim) {
  const edge='#3c4037',gold='#edbd55',goldShade='#aa7232';
  const base=(body)=>`<g class="npc-headwear" data-costume="${kind}" stroke="${edge}" stroke-width="1.05" stroke-linejoin="round">${body}</g>`;
  if(kind==='monk')return '';
  if(kind==='silla')return crown()+base(`<path d="M-13-62q13-6 26 0v4q-13-4-26 0Z" fill="${gold}" stroke="${goldShade}"/><circle cy="-61" r="2.3" fill="#c75d43"/>`);
  if(kind==='bronze')return base(`<path d="M-15-62q15-6 30 0v5q-15-4-30 0Z" fill="#bd934e"/><path d="M-7-64 0-76 7-64 0-61Z" fill="#e9c370"/><path d="M-9-60h18" stroke="#ffe0a0"/><circle cy="-67" r="2" fill="#4c9484"/>`);
  if(kind==='sage')return base('<path d="M-15-61q-1-10 4-15l11-8 11 8q5 5 4 15Z" fill="#faf0d5"/><path d="M-14-64q14-7 28 0v5q-14-4-28 0Z" fill="#b58c4d"/><circle cy="-68" r="3" fill="#619c8a"/>');
  if(kind==='baekje')return base(`<path d="M-13-61q-2-11 6-18Q0-86 7-79q8 7 6 18Z" fill="#4b6559"/><path d="M-12-62q12-5 24 0" fill="none" stroke="${gold}" stroke-width="2.5"/><path d="M0-65q-13-7-8-16 5 3 8-3 3 6 8 3 5 9-8 16Z" fill="${gold}" stroke="${goldShade}"/>`);
  if(kind==='king'||kind==='official')return base(`<path d="M-13-62v-10q0-8 13-8t13 8v10Z" fill="#303f43"/><path d="M-13-71-25-77l-1 9 13 5M13-71 25-77l1 9-13 5" fill="#425155"/><path d="M-11-75q11-4 22 0M-12-64h24" fill="none" stroke="#728180" stroke-width="1"/>${kind==='king'?`<rect x="-4" y="-71" width="8" height="8" rx="2" fill="${gold}" stroke="${goldShade}"/><circle cy="-67" r="1.6" fill="#b1673b"/>`:''}`);
  if(kind==='helmet'||kind==='early-helmet')return base(`<path d="M-17-51v-12q1-15 17-15t17 15v12l-6-5-3-12H-8l-3 12Z" fill="${kind==='helmet'?'#477a86':'#937e5d'}"/><path d="M-12-65q12-13 24 0M0-76v12" fill="none" stroke="#eac276" stroke-width="2"/><path d="M-15-62h30v5q-15-4-30 0Z" fill="#c69a53"/><path d="M0-78q-9-5-2-12 1 6 8 7l-4 8Z" fill="#cb654e" stroke="#964f3e"/><circle cy="-61" r="2" fill="#fff0ad"/>`);
  if(kind==='gat')return base('<ellipse cy="-63" rx="25" ry="5" fill="#344342"/><path d="M-11-65-8-82H8l3 17Z" fill="#3b4d4a"/><path d="M-7-79h14M-11-66h22" stroke="#66736a" fill="none"/><path d="M-15-62-10-40M15-62 10-40" fill="none" stroke="#bc9564" stroke-width=".8"/>');
  if(kind==='scholar')return base('<path d="M-14-62v-6l6-6v-7H7v7l7 6v6Z" fill="#3c5756"/><path d="M-11-65h22M-7-78H4" fill="none" stroke="#789087"/>');
  if(kind==='straw')return base('<path d="M-24-61Q-15-66-8-76h16q7 10 16 15-25 9-48 0Z" fill="#e1bb70" stroke="#937344"/><path d="M-18-61q18-9 36 0M-10-68h20M-6-72H6" fill="none" stroke="#f5d997" stroke-width="1.7"/>');
  if(kind==='artisan'||kind==='headband'||kind==='sailor')return base(`<path d="M-15-62q15-5 30 0v5q-15-4-30 0Z" fill="${kind==='sailor'?'#ce7958':kind==='artisan'?'#f4e5c0':trim}"/><path d="M13-60q9-7 11-1l-8 3 5 6-8-3" fill="${kind==='artisan'?'#ead7aa':trim}"/>`);
  if(kind==='ribbon')return base('<path d="M10-61q9-9 12-3l-7 7q10-1 7 4l-9 2Z" fill="#c75d58"/><circle cx="13" cy="-58" r="2.3" fill="#f3c474"/>');
  if(kind==='student-ribbon')return base('<path d="M-4-39q4 3 8 0l-1 5H-3Z" fill="#3b4846" stroke="#263a38"/>');
  if(kind==='student')return base('<path d="M-16-62q0-10 15-10t17 10Z" fill="#384d57"/><path d="M-15-62h31l4 4q-16 4-35 0Z" fill="#2b3b43"/><path d="M-12-64h24" stroke="#84989a"/><circle cy="-66" r="1.8" fill="#e9bc62"/>');
  if(kind==='modern')return '';
  return '';
}
function personProp(kind) {
  if(!kind)return '';
  const stroke='stroke="#68543e" stroke-width=".9" stroke-linejoin="round"',paper='#fff0ca';
  const book=`<path d="M-9-14 2-17 9-12 9 6-2 7-9 2Z" fill="#b54f43" ${stroke}/><path d="M-6-12 2-14 7-11V3L-2 4-6 1Z" fill="${paper}"/><path d="M-3-9 4-9m-7 4h7m-7 4h6" stroke="#a49570" stroke-width=".8"/>`;
  let art='';
  switch(kind){
    case 'book':art=book;break;
    case 'hangul-book':art=`<path d="M-10-18H8V5H-10Z" fill="#315f70" stroke="#274654" stroke-width="1"/><path d="M-8-18V5" stroke="#d3c190" stroke-width="1"/><path d="M8-17h2V5H8Z" fill="${paper}" stroke="#b6a57a" stroke-width=".7"/><rect x="-5.5" y="-14" width="10" height="14" rx=".7" fill="#f6e6ba"/><text x="-.5" y="-7" text-anchor="middle" font-family="sans-serif" font-size="4.8" font-weight="700" fill="#304d55" stroke="none">훈민</text><path d="M-3-3h5" stroke="#8c987a" stroke-width=".8"/>`;break;
    case 'scroll':case 'map':art=`<path d="M-10-14q4-4 6 0h15v17H-7V-9" fill="${paper}" ${stroke}/><path d="M-10-14v17q3 5 6 0v-17M7-14v17q2 4 5 0" fill="#e2c08a" ${stroke}/><path d="M-1-10h5M-1-6h6M-1-2h5" stroke="#83927a" stroke-width="1"/>`;break;
    case 'sword':art='<path d="M-1-34 3-39 6-33 3-6H-1Z" fill="#d4e1db" stroke="#4f7275" stroke-width="1.1"/><path d="M3-34 1-8" stroke="#fff9dd"/><path d="M-5-7h13v3H-5Z" fill="#dbb66c" stroke="#956e36"/><path d="M0-4h4v12H0Z" fill="#724c38" stroke="#4b4034"/><path d="M0 0h4m-4 4h4" stroke="#c89b69"/>';break;
    case 'staff':art='<path d="M0 9v-48q0-7 6-7" fill="none" stroke="#977345" stroke-width="3.6"/><path d="M-1 6v-40" stroke="#dfb674" stroke-width="1"/>';break;
    case 'brush':art='<path d="M-2 6 4-28" stroke="#997244" stroke-width="3"/><path d="M4-29 2-38q-5 4-3 9Z" fill="#3b413c"/><path d="M-1-26 2-25" stroke="#f2d895" stroke-width="2"/>';break;
    case 'hammer':case 'axe':art=`<path d="M-1 8 3-23" stroke="#a67943" stroke-width="3.8"/><path d="${kind==='axe'?'M1-25 13-27 10-13 1-17Z':'M-7-27H12v10H-7Z'}" fill="#7c9291" ${stroke}/><path d="M-5-25h13" stroke="#d1d7bb" stroke-width="1.4"/>`;break;
    case 'cotton':art='<path d="M0 7-1-21m0 12 9-5m-9-2-8-4" stroke="#768d51" stroke-width="2" fill="none"/><g fill="#fff7df" stroke="#cabd91" stroke-width=".8"><circle cx="-4" cy="-23" r="5"/><circle cx="2" cy="-24" r="5"/><circle cx="-1" cy="-19" r="5"/><circle cx="9" cy="-16" r="4"/></g>';break;
    case 'grain':art='<path d="M0 7 2-27M0 1-7-18M1 0 10-18" stroke="#9c7c3d" stroke-width="1.4"/><g fill="#e9bd58" stroke="#b28c42" stroke-width=".7"><ellipse cx="1" cy="-27" rx="2.5" ry="6"/><ellipse cx="-6" cy="-17" rx="2.5" ry="6" transform="rotate(-25 -6 -17)"/><ellipse cx="9" cy="-18" rx="2.5" ry="6" transform="rotate(25 9 -18)"/></g>';break;
    case 'fish':art='<path d="M-5-18q-12 7 0 14 10 2 15-7L17-16v10l-7-5" fill="#8bb8bc" stroke="#4b777b" stroke-width="1"/><path d="M-3-17 2-22 7-16" fill="#619b9e"/><circle cx="-5" cy="-12" r="1.2" fill="#263e40"/><path d="M-5-2V7" stroke="#a68b5d"/>';break;
    case 'bag':art='<path d="M-4-19q4 5 8 0l-1 5q13 18-4 19-16-1-4-19Z" fill="#c99c61" stroke="#89623c" stroke-width="1"/><path d="M-5-14h10M-1-11v12" stroke="#ead3a0" stroke-width="1.3"/>';break;
    case 'thread':art='<path d="M-7-17h14v4H-7ZM-5-13H5V2H-5ZM-7 2H7v4H-7Z" fill="#a67b52" stroke="#70553d"/><path d="M-5-10H5M-5-7H5M-5-4H5M-5-1H5" stroke="#e6c99b" stroke-width="2"/>';break;
    case 'instrument':art='<path d="M-6 7h12M0 7v-29" stroke="#8f6e40" stroke-width="2.5"/><circle cy="-18" r="11" fill="#6d9d96" stroke="#ba984f" stroke-width="2"/><ellipse cy="-18" rx="5" ry="11" fill="none" stroke="#f3d88c" stroke-width="1.3"/><path d="M-10-18h20" stroke="#f3d88c" stroke-width="1.3"/><circle cy="-18" r="2.5" fill="#e9bd66"/>';break;
    case 'medicine':art='<path d="M-5-21H5v7q8 4 8 11 0 9-13 9S-13 6-13-3q0-7 8-11Z" fill="#a0be98" stroke="#5f7c60" stroke-width="1"/><path d="M-5-21h10v4H-5Z" fill="#af7e4a"/><rect x="-6" y="-9" width="12" height="10" rx="2" fill="#f2e3b7"/><path d="M0-7v6m-3-3h6" stroke="#7d9362" stroke-width="1.6"/>';break;
    case 'star':art='<path d="M0 7v-24" stroke="#9f8148" stroke-width="2.5"/><path d="M0-30 4-23 12-22 6-16 8-8 0-12-8-8-6-16-12-22-4-23Z" fill="#f1ce70" stroke="#b28a42"/><circle cy="-20" r="2.5" fill="#fff0a7"/>';break;
    case 'flag':return handArt({kind:'taegeuk-flag',name:'만세의 깃발'});
    default:art='<path d="M-5-19H5v6q8 4 8 12 0 9-13 9S-13 8-13-1q0-8 8-12Z" fill="#77ad9b" stroke="#477867"/><path d="M-6-5q6 4 12 0" stroke="#bad3b1" fill="none"/>';
  }
  return `<g class="npc-role-prop" data-prop="${kind}" transform="translate(19 -17) rotate(11)">${art}</g>`;
}
const crown = () => '<g class="avatar-crown" fill="#e4bb54" stroke="#a48138" stroke-width=".65" stroke-linejoin="round"><path d="M-14-60v-5h28v5Z"/><path d="M-10-64v-16m0 5-4-3m4 7 4-3M0-64v-20m0 6-4-3m4 9 4-3M10-64v-16m0 5 4-3m-4 7-4-3" fill="none" stroke="#d5a845" stroke-width="2.6"/><circle cx="0" cy="-84" r="1.6"/><circle cx="-10" cy="-80" r="1.4"/><circle cx="10" cy="-80" r="1.4"/><g fill="#84b69b" stroke="none"><path d="M-11-61q-4 5-1 7 4 0 1-7M10-61q-4 5-1 7 4 0 1-7M0-61q-3 4-1 5 3 0 1-5"/></g></g>';

/** A hand-held miniature model of an owned treasure, with an unmistakable dagger. */
function handArt(item) {
  if (!item) return '';
  if (typeof item === 'string') {
    const kinds = {'treasure-bipa':'bronze-dagger','treasure-jikji':'printed-book','treasure-hunminjeongeum':'hangul-book','treasure-daedong-map':'folding-map','treasure-imperial-seal':'imperial-seal','treasure-independence-paper':'declaration-paper'};
    item = {id:item,kind:kinds[item]||''};
  }
  const kind = item.equipmentKind || item.kind || (item.id==='treasure-bipa'?'bronze-dagger':'');
  let art;
  switch(kind) {
    case 'bronze-dagger':
      art = '<path d="M0-32 3-24 6-14 3-4-3-4-6-14-3-24Z" fill="#739b87" stroke="#3c695b" stroke-width=".9"/><path d="M0-29v24M0-19 4-13" fill="none" stroke="#a4c4aa" stroke-width=".8"/><path d="M-4-4h8v3h-8Z" fill="#806b4a"/><rect x="-2" y="-1" width="4" height="10" rx="1" fill="#9e774c" stroke="#695234" stroke-width=".6"/><path d="M-2 1h4m-4 3h4m-4 3h4" stroke="#d6b781" stroke-width=".7"/>';
      break;
    case 'stone-knife':
      art = '<path d="M-11-8Q0-18 11-8Q5 4-7 1Z" fill="#929d91" stroke="#667565" stroke-width=".8"/><circle cx="-2" cy="-6" r="1.3" fill="#4d6156"/><circle cx="3" cy="-6" r="1.3" fill="#4d6156"/><path d="M-2-6Q-1 4 3-6" fill="none" stroke="#bd9d6a" stroke-width="1.2"/>';
      break;
    case 'gold-crown': art = '<g transform="translate(0 50) scale(.64)">'+crown()+'</g>'; break;
    case 'printed-book': case 'hangul-book': case 'map-book': case 'declaration': case 'declaration-paper': case 'newspaper': case 'world-map': case 'war-diary': case 'charter-paper':
      art = '<g transform="rotate(-10)"><path d="M-8-15h15v20H-8Z" fill="#efe6c7" stroke="#8f7855" stroke-width=".8"/><path d="M-6-15v20" stroke="#b7a77b"/><path d="M-3-10h7m-7 4h7m-7 4h6" stroke="#797d6b" stroke-width=".8"/><path d="M-9-14v18" stroke="#9f5145" stroke-width="1.8"/></g>';
      break;
    case 'folding-map':
      art = '<path d="M-12-15-4-12 4-15 12-12V4L4 1-4 4-12 1Z" fill="#e9ddba" stroke="#9e946d" stroke-width=".7"/><path d="M-4-12V4m8-19V1" stroke="#c5b58c" stroke-width=".8"/><path d="M-9-10q10 5 4 8T8-2M-7-6l3-3 3 4m3-5 3 4 3-2" fill="none" stroke="#91a789" stroke-width="1"/>';
      break;
    case 'horse-pass':
      art = '<circle cx="0" cy="-7" r="11" fill="#bb9359" stroke="#795b35" stroke-width="1"/><circle cx="0" cy="-7" r="8" fill="none" stroke="#dfc18a" stroke-width=".8"/><path d="M-6-7h8l3-3 2 1-2 4H1l-2 4m-2-4-3 3m0-5-2-3" fill="none" stroke="#795b35" stroke-width="1.5" stroke-linecap="round"/><path d="M-2-17q2-6 4 0" fill="none" stroke="#d0af70" stroke-width="1.3"/>';
      break;
    case 'imperial-seal':
      art = '<path d="M-9-4h18v8H-9Z" fill="#d2ab56" stroke="#987638" stroke-width=".8"/><path d="M-10-4h20v3h-20Z" fill="#e9c96f"/><path d="M-5-5q-5-8 1-9l3 5q4-9 8-5 2 4-1 6H1L-2-4" fill="#dcb85d" stroke="#a3833e" stroke-width=".8"/><path d="M-5-10q8 4 9-1" fill="none" stroke="#f0d987" stroke-width=".8"/><circle cx="6" cy="-13" r=".6" fill="#6b6545"/>';
      break;
    case 'taegeuk-flag': case 'flag':
      art = '<path d="M-1 8v-34" stroke="#8b7150" stroke-width="2"/><path d="M0-32h22v16H0Z" fill="#fffdf4" stroke="#d7d4c4" stroke-width=".6"/><circle cx="11" cy="-24" r="4.5" fill="#7099b4"/><path d="M6.5-24a4.5 4.5 0 0 1 9 0c-2-2.6-2.5 2.6-4.5 0s-2.5-2.6-4.5 0" fill="#cf8277"/><path d="m3-28 2-2m-1 3 2-2m11 9 2-2m-1 3 2-2m-16 2 2 2m0-3 2 2m9-10 2 2m-1-3 2 2" stroke="#5c6860" stroke-width=".7"/>';
      break;
    case 'fourteen-dice':
      art = '<path d="M-8-9-1-14 8-9 10 0 1 5-8 0Z" fill="#ad8557" stroke="#785c3c" stroke-width=".8"/><path d="M-8-9 0-5 8-9M0-5v10" fill="none" stroke="#795c3c"/><circle cx="-3" cy="-7" r="1" fill="#5c5543"/><circle cx="4" cy="-3" r="1" fill="#5c5543"/>';
      break;
    case 'shell-box':
      art = '<rect x="-10" y="-11" width="20" height="14" rx="2" fill="#655449" stroke="#443e35" stroke-width=".8"/><path d="M-10-7h20M0-6v6m-5-3h10" stroke="#bdd2be" stroke-width="1"/><path d="m-5-8 2-2 2 2-2 2Zm7 0 2-2 2 2-2 2Z" fill="#c7c3cf"/>';
      break;
    default: {
      const ceramic = /vase|jar|flask|kundika|incense/.test(kind), fill = ceramic ? (/moon|fish/.test(kind)?'#ede9d2':'#8aac99') : '#b2a06c';
      art = `<path d="M-4-17h8v6q8 3 8 9 0 7-12 7S-12 3-12-2q0-6 8-9Z" fill="${fill}" stroke="#6b7b62" stroke-width=".8"/><path d="M-6-3q6 4 12 0M-3-15h6" fill="none" stroke="#d9dfc7" stroke-width="1"/>`;
    }
  }
  return `<g class="avatar-hand-item" data-kind="${esc(kind)}" transform="translate(18 -19) rotate(12)"><title>${esc(item.name || '손에 든 보물 모형')}</title>${art}</g>`;
}

function outfitArt(era,cloth,trim,shadow,identity={}) {
  const light=lighten(cloth,.35),cream='#fff0d0',edge=darken(cloth,.42);
  const long=era>=3&&era<=6,hem=long?-7:-10;
  let art=`<path d="M-10-34Q0-38 10-34L${long?17:14} ${hem}H${long?-17:-14}Z" fill="${cloth}" stroke="${edge}" stroke-width="1.2"/><path d="M-10-33Q-4-36 0-34L-3 ${hem+1}H${long?-16:-13}Z" fill="${light}" opacity=".75"/><path d="M9-31 15 ${hem}H4l2-18Z" fill="${shadow}" opacity=".54"/>`;
  if(era===0)art+=`<path d="M-10-33 8-27-3-10h-11Z" fill="${trim}"/><path d="M-9-32 7-27-2-12" fill="none" stroke="#ebd1a0" stroke-width="2"/><path d="M-12-17h24" stroke="#a16f3d" stroke-width="3.8"/><circle cx="4" cy="-17" r="2.8" fill="#e8c679" stroke="#906436" stroke-width=".8"/>`;
  else if(era===7)art+=`<path d="M-5-35 0-30 5-35 3-12H-3Z" fill="${cream}"/><path d="M-5-34 0-29l-5 5m10-10L0-29l5 5" stroke="${edge}" fill="none" stroke-width="1.1"/><path d="M0-28 2-25 1-16-1-15-2-25Z" fill="${trim}"/><path d="M-10-18h5m10 0h5" stroke="${light}" stroke-width="1.4"/><circle cx="7" cy="-28" r="1.8" fill="#eac36a" stroke="#b49044" stroke-width=".6"/>`;
  else {
    art+=`<path d="M-8-34 4-24 8-34M4-24v${long?17:13}" fill="none" stroke="${cream}" stroke-width="3.4"/><path d="M-13-19h26" stroke="${trim}" stroke-width="4.2"/><path d="M-12-20h24" stroke="${light}" stroke-width=".8"/><path d="M4-19q8-2 7 2-2 2-7-1m0 0-1 9m3-8 3 7" fill="none" stroke="#ebc477" stroke-width="1.7"/>`;
    if(era===4)art+='<rect x="-4" y="-22" width="8" height="6" rx="1.4" fill="#d6b15c" stroke="#a27c3e" stroke-width=".8"/>';
    if(era===5)art+=`<path d="M-13-20h26l4 13H-17Z" fill="${identity.hat==='king'?cloth:trim}" stroke="${edge}" stroke-width=".8"/><path d="M-13-19q6 3 13 0M-8-15l-2 7m16-7 3 7" fill="none" stroke="${light}" opacity=".5" stroke-width="1.1"/>`;
    if(era===6)art+=`<path d="M-9-32-4-7M8-32l5 24" fill="none" stroke="${trim}" stroke-width="2.1"/>`;
  }
  if(era===7&&['ribbon','student-ribbon'].includes(identity.hat))art=`<path d="M-10-22h20l7 15H-17Z" fill="#35474a" stroke="#293b3c" stroke-width="1"/><path d="M-10-34q10-4 20 0l4 14H-14Z" fill="${cloth}" stroke="#c0b08a" stroke-width="1"/><path d="M-8-34 4-25 8-34m-4 9q8-1 6 3l-6-1-2 7" fill="none" stroke="${trim}" stroke-width="1.8"/>`;
  if(identity.hat==='king')art+='<circle cy="-24" r="6.5" fill="#d5ab52" stroke="#9e7339" stroke-width=".8"/><path d="M-3-25q6-5 6 0-6 0-5 4h5" fill="none" stroke="#fff0b0" stroke-width="1.3"/>';
  if(identity.hat==='helmet'||identity.hat==='early-helmet')art+='<path d="M-10-32q10 6 20 0l2 19h-24Z" fill="#5b7478" stroke="#354d51" stroke-width="1"/><path d="M-8-28h16m-17 5h18m-19 5h20M-4-31v17m8-17v17" stroke="#b3b8a3" stroke-width=".9"/><path d="M-13-31-18-25l6 4M13-31l5 6-6 4" fill="#c6aa6a" stroke="#8d7345" stroke-width="1"/>';
  if(identity.hat==='artisan')art+='<path d="M-8-28h16v20h-16Z" fill="#b99061" stroke="#806444" stroke-width=".8"/><path d="M-6-15H6v5H-6Z" fill="#8c6e49"/><path d="M-7-29-10-34M7-29l3-5" stroke="#d7b482" stroke-width="1.8"/>';
  if(identity.prop==='instrument')art+='<g class="npc-tool-belt"><path d="M-7-19-9-26M-9-26h4M1-19l2-8m-2 0h4" fill="none" stroke="#d4dbbd" stroke-width="1.5"/><path d="M-10-20H5v4h-15Z" fill="#82613f" stroke="#5d4f38" stroke-width=".7"/></g>';
  if(identity.hat==='monk')art+='<path d="M-10-32 8-14 14-9H-14Z" fill="#c28b54" stroke="#875f40" stroke-width="1"/><path d="M-7-29 10-12M-5-21 2-27M0-16 7-22" stroke="#e0b078" stroke-width="1.3"/>';
  return `<g class="avatar-costume">${art}<path d="M-9 ${hem+1}h18" stroke="${light}" stroke-width="1" opacity=".7"/></g>`;
}

/** SVG fragment anchored at the feet (0,0); costumes fit the existing map anchor. */
export function avatarGlyph(options = {}) {
  const cosmeticOutfit=equippedCosmetic(options,'outfit'),cosmeticAccessory=equippedCosmetic(options,'accessory'),palette=cosmeticPalette(cosmeticOutfit);
  const selected = cosmeticOutfit?.era ?? (options.outfitEra === undefined || options.outfitEra === 'auto' ? options.era : options.outfitEra);
  const era = Math.floor(clamp(selected ?? 0,0,7)),currentEra = Math.floor(clamp(options.currentEra ?? options.era ?? era,0,7));
  const level = Math.floor(clamp(options.level ?? 1,1,17));
  const identity=identityArt(options.npc),isPlayer=options.isPlayer!==false&&!options.npc;
  if(options.npc&&historicalPortraitInfo(options.npc)){
    return `<g class="avatar-art avatar-art-v2 avatar-historical-raster ${options.walking?'avatar-walking':''} avatar-npc" data-era="${era}" data-level="${level}">${personDistinction(options.npc,identity,{cape:false})}<ellipse class="avatar-shadow" cx="1" cy="1.5" rx="15" ry="4.7" fill="#284b5140"/><g class="avatar-bob">${options.walking?historicalWalkingBodyGlyph(options.npc):historicalBodyGlyph(options.npc)}</g></g>`;
  }
  const skin = color('skin',options.skin),hair = color('hair',options.hair),cloth = palette?.[0]||identity.cloth||color('outfitColor',options.outfitColor);
  const skinShade=darken(skin,.14),skinLight=lighten(skin,.2),hairShade=darken(hair,.25),hairLight=lighten(hair,.22);
  const shadow=darken(cloth,.25),trim=palette?.[1]||identity.trim||darken(cloth,.15),boots=era===7?'#dbcba8':'#70503b';
  const hairStyle=AVATAR_OPTIONS.hairStyle.some(style=>style.id===options.hairStyle)?options.hairStyle:'short';
  const hand=options.equipment?.hand,head=options.equipment?.head;
  const headCrown=head&&(head==='treasure-silla-crown'||head.kind==='gold-crown'||head.id==='treasure-silla-crown');
  const headOrnament=head&&(head.equipmentKind==='baekje-ornament'||head.kind==='flame-ornament');
  const stature=(.9+level*.008+currentEra*.012).toFixed(3),longSleeve=era>0&&(era<7||!!options.npc);
  const backHair=identity.hat==='monk'?'':identity.hairCue==='student-tied'?`<g class="npc-student-braid" fill="${hairShade}" stroke="${hairShade}" stroke-width=".8"><path d="M-12-53q-5 15 6 20l-1 10 6 5 3-8-3-12q-9-1-9-15Z"/><path d="M-7-28l6 1m-5 4 6 1" fill="none" stroke="${hairLight}" stroke-width="1.2"/></g>`:hairStyle==='bob'?`<path d="M-16-54q-1-18 17-18t16 21l-2 19q-16 6-30-1Z" fill="${hairShade}" stroke="${hairShade}" stroke-width="1.3"/>`:hairStyle==='tied'?`<path d="M10-65q16-10 20 4 4 13-10 18l3 13q-12-5-13-19Z" fill="${hairShade}"/><path d="M21-59q5 4-2 13" stroke="${hairLight}" fill="none" stroke-width="2"/><path d="M14-51h9" stroke="${trim}" stroke-width="2.5"/>`:'';
  const topHair=identity.hat==='monk'?'':hairStyle==='short'?`<path d="M-16-49q-6-17 8-21 3-6 12-3 16 0 16 20l-7-5-4 5-6-8-5 6-7-2Z" fill="${hair}" stroke="${hairShade}" stroke-width="1.1"/><path d="M-11-62q7-8 17-5m-4 5 7-1" fill="none" stroke="${hairLight}" stroke-width="2.3" stroke-linecap="round"/>`:hairStyle==='bob'?`<path d="M-16-49q-4-23 17-22t17 22l-7-12-7-3q-4 11-20 15Z" fill="${hair}" stroke="${hairShade}" stroke-width="1.1"/><path d="M-10-62q10-8 19-3" fill="none" stroke="${hairLight}" stroke-width="2.4"/>`:`<path d="M-17-49q-3-22 14-23 21-3 23 20-8-3-12-13-5 11-25 16Z" fill="${hair}" stroke="${hairShade}" stroke-width="1.1"/><path d="M-11-62q8-7 18-5" fill="none" stroke="${hairLight}" stroke-width="2.4"/>`;
  // Saved faces contain a small validated palette bitmap, never a source URL.
  // A nested viewport clips just the player's inner face without shared SVG IDs;
  // ears, hair, costume, headwear, equipment and the walking skeleton stay intact.
  const photoFace=isPlayer&&validatePhotoFace(options.photoFace)?options.photoFace:null;
  const photoURL=photoFace?photoFacePngDataUrl(photoFace):'';
  const photoArt=photoURL?`<svg class="avatar-photo-face" x="-15" y="-70" width="30" height="37" viewBox="0 0 64 64" preserveAspectRatio="none" style="width:30px;height:37px;overflow:hidden;clip-path:ellipse(50% 50% at 50% 50%)" overflow="hidden" aria-hidden="true"><image href="${photoURL}" x="0" y="0" width="64" height="64" preserveAspectRatio="none"/></svg>`:'';
  const defaultFace=`<g class="avatar-face"><ellipse cx="-14.3" cy="-47.5" rx="3.3" ry="4.2" fill="${skinShade}" stroke="${darken(skin,.28)}" stroke-width=".6"/><ellipse cx="14.3" cy="-47.5" rx="3.3" ry="4.2" fill="${skinShade}" stroke="${darken(skin,.28)}" stroke-width=".6"/><path d="M-15-54q-1-16 15-16t15 16v8q-1 12-15 13-14-1-15-13Z" fill="${skin}" stroke="${darken(skin,.27)}" stroke-width="1"/><path d="M8-65q8 5 6 19-1 10-14 12 10-5 8-18Z" fill="${skinShade}" opacity=".65"/><ellipse cx="-6" cy="-56" rx="6" ry="7" fill="${skinLight}" opacity=".48"/><ellipse cx="-8.6" cy="-43.5" rx="3.7" ry="2.1" fill="#d46e66" opacity=".35"/><ellipse cx="8.6" cy="-43.5" rx="3.7" ry="2.1" fill="#d46e66" opacity=".35"/><path d="M-9-54q3-2 6-.5m6 0q3-1.5 6 .5" fill="none" stroke="${hairShade}" stroke-width="1.25" stroke-linecap="round"/><ellipse cx="-5.7" cy="-49.5" rx="2" ry="2.8" fill="#303936"/><ellipse cx="5.7" cy="-49.5" rx="2" ry="2.8" fill="#303936"/><circle cx="-6.3" cy="-50.5" r=".75" fill="#fff8e4"/><circle cx="5.1" cy="-50.5" r=".75" fill="#fff8e4"/><path d="M0-48-1.2-44h2" fill="none" stroke="${darken(skin,.23)}" stroke-width=".8" stroke-linecap="round"/><path d="M-3.5-40.5q3.5 4 7 0" fill="#9d6551" stroke="#8d5848" stroke-width=".8" stroke-linecap="round"/><path d="M-2-40.2h4" stroke="#fff2d9" stroke-width=".8"/></g>`;
  const face=photoArt?`<g class="avatar-face"><ellipse cx="-14.3" cy="-47.5" rx="3.3" ry="4.2" fill="${skinShade}" stroke="${darken(skin,.28)}" stroke-width=".6"/><ellipse cx="14.3" cy="-47.5" rx="3.3" ry="4.2" fill="${skinShade}" stroke="${darken(skin,.28)}" stroke-width=".6"/><path d="M-15-54q-1-16 15-16t15 16v8q-1 12-15 13-14-1-15-13Z" fill="${skin}"/>${photoArt}<path d="M-15-54q-1-16 15-16t15 16v8q-1 12-15 13-14-1-15-13Z" fill="none" stroke="${darken(skin,.27)}" stroke-width="1"/></g>`:defaultFace;
  const facialHair=identity.beard?`<g class="npc-facial-hair" fill="${identity.hat==='sage'?'#e7e0c8':hairShade}" stroke="${identity.hat==='sage'?'#a79e86':hairShade}" stroke-width=".5"><path d="M-1-43q-6-2-8 4 6 2 9-2 3 4 9 2-2-6-8-4Z"/>${identity.beard==='moustache'?'':identity.beard==='long'?'<path d="M-9-38q9 5 18 0 0 14-9 22-9-8-9-22Z"/>':'<path d="M-8-37q8 4 16 0-1 8-8 10-7-2-8-10Z"/>'}</g>`:'';
  const glasses=identity.glasses?'<g class="npc-glasses" fill="none" stroke="#394c4c" stroke-width="1.1"><circle cx="-6" cy="-49" r="5"/><circle cx="6" cy="-49" r="5"/><path d="M-1-49h2M-11-50l-4-2m26 2 4-2"/></g>':'';
  const headdress=headOrnament?'<g transform="translate(0 -61)" fill="#e8bb50" stroke="#9b7335" stroke-width=".9"><path d="M0 2Q-16-4-15-15q6 3 5-8 8 5 10-4 2 9 10 4-1 11 5 8Q16-4 0 2Z"/><path d="M0 0v-20m0 13-8-8m8 3 8-7" fill="none" stroke="#ffdfa0" stroke-width="1.6"/></g>':headCrown?crown():identity.hat?personHat(identity.hat,hair,trim):era===0?'<path d="M-15-61q15-5 30 0v3q-15-4-30 0Z" fill="#bb9757" stroke="#8a693c" stroke-width=".8"/>':era===2&&hairStyle==='tied'?'<path d="M13-61q9-5 11-1-1 4-10 4m1-1 7 7" fill="none" stroke="#e6bd69" stroke-width="2.2"/>':'';
  return `<g class="avatar-art avatar-art-v2 ${options.walking?'avatar-walking':''} ${isPlayer?'avatar-player':'avatar-npc'}" data-era="${era}" data-level="${level}">${personDistinction(options.npc,identity)}${isPlayer?'<ellipse class="avatar-player-ring" cx="0" cy="1.5" rx="21" ry="7.2" fill="#f6d57555" stroke="#fff3c6" stroke-width="1.5"/>':''}<ellipse class="avatar-shadow" cx="1" cy="1.5" rx="15" ry="4.7" fill="#284b5140"/><g transform="scale(${stature})"><g class="avatar-leg avatar-leg-left"><path d="M-10-15h8V-1h-8Z" fill="${era===7?'#48636f':trim}" stroke="${shadow}" stroke-width=".8"/><path d="M-11-4h9v5h-11q-1-4 2-5" fill="${boots}" stroke="#4c493b" stroke-width=".8"/><path d="M-10-3h7" stroke="${lighten(boots,.3)}" stroke-width="1.2"/></g><g class="avatar-leg avatar-leg-right"><path d="M2-15h8V-1H2Z" fill="${era===7?'#48636f':trim}" stroke="${shadow}" stroke-width=".8"/><path d="M2-4h9q4 2 2 5H2Z" fill="${boots}" stroke="#4c493b" stroke-width=".8"/><path d="M3-3h7" stroke="${lighten(boots,.3)}" stroke-width="1.2"/></g><g class="avatar-bob">${backHair}<path d="M-5-39H5v8H-5Z" fill="${skinShade}"/><g class="avatar-arm avatar-arm-left"><path d="M-11-31q-9 6-8 15" fill="none" stroke="${longSleeve?shadow:skinShade}" stroke-width="${longSleeve?9:7}" stroke-linecap="round"/><path d="M-12-31q-8 6-7 13" fill="none" stroke="${longSleeve?lighten(cloth,.17):skin}" stroke-width="${longSleeve?6:5}" stroke-linecap="round"/><ellipse cx="-19" cy="-14.5" rx="3.3" ry="3.9" fill="${skin}" stroke="${skinShade}" stroke-width=".7"/></g><path d="M11-31q10 6 9 14" fill="none" stroke="${longSleeve?shadow:skinShade}" stroke-width="${longSleeve?9:7}" stroke-linecap="round"/><path d="M12-31q8 6 8 12" fill="none" stroke="${longSleeve?cloth:skin}" stroke-width="${longSleeve?6:5}" stroke-linecap="round"/>${cosmeticOutfit?cosmeticOutfitGlyph(cosmeticOutfit):outfitArt(era,cloth,trim,shadow,identity)}${personEmblem(identity)}${face}${topHair}${facialHair}${glasses}${headdress}${cosmeticAccessoryGlyph(cosmeticAccessory)}${hand?handArt(hand):personProp(identity.prop)}<ellipse cx="20" cy="-15" rx="3.2" ry="3.8" fill="${skin}" stroke="${skinShade}" stroke-width=".7"/>${level>=5?`<g class="avatar-level-pin" transform="translate(-7 -27)"><path d="M0-4 1.5-1.5 4-1 2 1 .8 4 0 2-3 3-2 0-4-2-1-2Z" fill="#f2cf6b" stroke="#a47c35" stroke-width=".6"/></g>`:''}</g></g></g>`;
}

export function avatarSVG(options = {}, size = 180) {
  const width=Math.round(clamp(size,30,800));
  const title=options.name||options.npc?.name||(options.isPlayer===false?'마을의 인물':'나의 역사 아바타');
  const era=Math.floor(clamp(options.era??0,0,7)),accent=['#d8ad62','#d6ae54','#65a69b','#6b9ca3','#94a76c','#cc8877','#8c96b5','#6898b4'][era];
  if(options.npc&&historicalPortraitInfo(options.npc)){
    const info=historicalPortraitInfo(options.npc);
    return `<svg class="avatar-preview-svg avatar-preview-v2 historical-portrait-preview" xmlns="http://www.w3.org/2000/svg" viewBox="-46 -98 92 110" width="${width}" height="${Math.round(width*1.196)}" role="img" aria-label="${esc(title)}"><title>${esc(title)} · ${esc(info.referenceLabel)}</title><desc>${esc(historicalIllustrationNote(options.npc))}</desc><g class="avatar-portrait-medallion"><circle cy="-45" r="40" fill="#fff3d5" stroke="${accent}" stroke-width="1.2"/><circle cy="-45" r="35.5" fill="${lighten(accent,.6)}"/></g>${historicalPortraitCrop(options.npc)}</svg>`;
  }
  const pet=equippedCosmetic(options,'pet'),companion=pet?`<g class="avatar-preview-companion" transform="translate(27 0) scale(.62)"><title>${esc(pet.name)}</title>${cosmeticPetGlyph(pet)}</g>`:'';
  return `<svg class="avatar-preview-svg avatar-preview-v2" xmlns="http://www.w3.org/2000/svg" viewBox="-46 -98 92 110" width="${width}" height="${Math.round(width*1.196)}" role="img" aria-label="${esc(title)}"><title>${esc(title)} · 시대에서 영감을 받은 게임 복장</title><g class="avatar-portrait-medallion"><circle cy="-45" r="40" fill="#fff3d5" stroke="${accent}" stroke-width="1.2"/><circle cy="-45" r="35.5" fill="${lighten(accent,.6)}"/><path d="M-33-37-23-49-13-39 1-55 19-37 29-46 35-37v16h-70Z" fill="${accent}" opacity=".15"/><path d="M-34-20q34-9 68 0" fill="none" stroke="${accent}" stroke-width="1.2" opacity=".4"/><circle cx="-28" cy="-70" r="2" fill="#edc367"/><path d="M29-71v8m-4-4h8M-32-42v5m-2.5-2.5h5" stroke="#fff9df" stroke-width="1.4" stroke-linecap="round"/><ellipse cy="3" rx="24" ry="6" fill="#3c66522a"/></g>${avatarGlyph(options)}${companion}</svg>`;
}

export function npcAvatarOptions(character, owned = {}) {
  const seed = hash(character?.id || character?.name || 'person');
  // A neutral common drawing convention avoids inventing a recorded person's
  // complexion or hair colour from an ID hash. It is not a portrait claim.
  // Player appearance options and the explicitly fictional citizens stay varied.
  const historical=Object.hasOwn(PERSON_ART,character?.id);
  const female=['seondeok','saimdang','yugwansun'].includes(character?.id);
  const role=identityArt(character),outfitColor=role.hat==='king'?'coral':role.hat==='sage'||role.hat==='monk'?'cream':role.hat==='helmet'||role.hat==='early-helmet'?'sky':pick('outfitColor',seed>>>13);
  return {era:character?.era??0,currentEra:character?.era??0,skin:historical?'sand':pick('skin',seed>>>3),hair:historical?'ink':pick('hair',seed>>>7),hairStyle:female?'tied':historical?'short':pick('hairStyle',seed>>>10),outfitColor,level:Math.max(1,owned.level||1),isPlayer:false,npc:character};
}

const cellKey = (x,y) => x+','+y;
export function villageWalkCells(start,blocked,seed,size) {
  const route = [start];
  let previous = null;
  for(let count=0;count<4;count++) {
    const at=route.at(-1);
    let neighbors=[[at.x+1,at.y],[at.x,at.y+1],[at.x-1,at.y],[at.x,at.y-1]].filter(([x,y])=>x>=0&&x<size&&y>=0&&y<size&&!blocked.has(cellKey(x,y))).map(([x,y])=>({x,y}));
    if(neighbors.length>1&&previous)neighbors=neighbors.filter(cell=>cell.x!==previous.x||cell.y!==previous.y);
    if(!neighbors.length)break;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    // Continue along a clear lane more often than changing direction at every
    // tile. A turn is still possible, and every step remains on an empty tile.
    const straight=previous&&neighbors.find(cell=>cell.x-at.x===at.x-previous.x&&cell.y-at.y===at.y-previous.y);
    previous=at;route.push(straight&&seed%4!==0?straight:neighbors[seed%neighbors.length]);
  }
  return [...route,...route.slice(0,-1).reverse()];
}

/** A deterministic presentation-only clock, shared by travel, facing and gait. */
export function villageWalkTimeline(points,seed=0) {
  const distances=points.map((point,index)=>index?Math.hypot(point.x-points[index-1].x,point.y-points[index-1].y):0);
  const length=distances.reduce((sum,distance)=>sum+distance,0),segments=[];
  const speed=9+(seed%7)*.4;
  let time=0,distance=0,face=1;
  const add=(kind,duration,next=distance,nextFace=face)=>{
    segments.push({kind,start:time,end:time+duration,fromDistance:distance,toDistance:next,face:nextFace});
    time+=duration;distance=next;face=nextFace;
  };
  if(length<.05){add('idle',5+(seed%5)*.4);return {length:0,duration:time,segments};}
  const first=points.findIndex((point,index)=>index&&distances[index]>.05);
  face=points[first].x>=points[first-1].x?-1:1;
  add('idle',1.3+(seed%6)*.2);
  for(let index=1;index<points.length;index++) {
    if(distances[index]<.05)continue;
    const dx=points[index].x-points[index-1].x;
    add('walk',Math.max(.65,distances[index]/speed),distance+distances[index],Math.abs(dx)>.05?(dx>0?-1:1):face);
    // Look around at the far end before returning, and occasionally along a
    // longer lane. These are real rests, so the feet and body rest as well.
    if(index===Math.floor(points.length/2)||index===points.length-1||index===3)
      add('idle',1.4+((seed+index*7)%7)*.18);
  }
  return {length,duration:time,segments};
}

function walkStyle(timeline,key) {
  const route=new Map(),facing=new Map();
  const percent=time=>+(time/timeline.duration*100).toFixed(4);
  const number=value=>Number(value.toFixed(3));
  for(const [segmentIndex,segment] of timeline.segments.entries()) {
    const from=timeline.length?segment.fromDistance/timeline.length*100:0,to=timeline.length?segment.toDistance/timeline.length*100:0;
    const startsWalk=segment.kind==='walk'&&timeline.segments[segmentIndex-1]?.kind!=='walk',endsWalk=segment.kind==='walk'&&timeline.segments[segmentIndex+1]?.kind!=='walk';
    const easing=startsWalk&&endsWalk?'cubic-bezier(.2,0,.8,1)':startsWalk?'cubic-bezier(.2,0,1,1)':endsWalk?'cubic-bezier(0,0,.8,1)':'linear';
    route.set(percent(segment.start),`offset-distance:${number(from)}%;animation-timing-function:${easing}`);
    route.set(percent(segment.end),`offset-distance:${number(to)}%`);
    facing.set(percent(segment.start),`transform:scaleX(${segment.face});animation-timing-function:steps(1,end)`);
    facing.set(percent(segment.end),`transform:scaleX(${segment.face});animation-timing-function:steps(1,end)`);
  }
  const frames=(suffix,values)=>`@keyframes ${key}-${suffix}{${[...values].sort((a,b)=>a[0]-b[0]).map(([at,css])=>`${at}%{${css}}`).join('')}}`;
  return frames('route',route)+frames('facing',facing);
}

/**
 * All owned characters plus the player. Paths only join adjacent empty cells.
 * CSS motion has a stationary fallback and honors prefers-reduced-motion.
 * profile can be getAvatarProfile(...); visits also accept nation.avatarProfile.
 */
export function crowdHTML(nation,DATA,{profile=null,playerAction='avatar',npcAction='character-info',interactive=true,paused=false} = {}) {
  if(!nation)return '';
  const {size,iso}=worldLayout(nation);
  const blocked=new Set((nation.buildings||[]).map(building=>cellKey(building.x,building.y)));
  const free=[];for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(!blocked.has(cellKey(x,y)))free.push({x,y});
  const seed=hash(nation.id||nation.nationName||'garden');
  free.sort((a,b)=>(hash(cellKey(a.x,a.y)+seed)-hash(cellKey(b.x,b.y)+seed)));
  const ownProfile=profile||nation.avatarProfile||{...AVATAR_DEFAULTS,...nation.avatar,level:1+Math.floor((nation.mastered||[]).length/4),era:nation.avatar?.outfitEra==='auto'||nation.avatar?.outfitEra===undefined?nation.era:nation.avatar.outfitEra};
  const treasureBy=value=>typeof value==='string'?(DATA.treasures||[]).find(item=>item.id===value)||null:value||null;
  const playerOptions={...ownProfile,cosmetics:ownProfile.cosmetics||nation.cosmetics?.equipped,currentEra:nation.era,isPlayer:true,equipment:{hand:treasureBy(ownProfile.equipment?.hand),head:treasureBy(ownProfile.equipment?.head)}};
  const people=[{id:'avatar',name:ownProfile.name||nation.nickname||'나',player:true,options:playerOptions}];
  const selectedIds=Array.isArray(nation.villageCharacterIds)?nation.villageCharacterIds.slice(0,6):[(nation.characters||[]).some(c=>c.id===nation.activeCharacterId)?nation.activeCharacterId:nation.characters?.[0]?.id].filter(Boolean);
  const selected=new Set(selectedIds);
  for(const owned of (nation.characters||[]).filter(c=>selected.has(c.id))) {const character=DATA.characters.find(candidate=>candidate.id===owned.id);if(character)people.push({id:character.id,name:character.name,player:false,visual:characterRarityVisual(character),options:npcAvatarOptions(character,owned)});}
  const playerSpot=free.reduce((best,cell)=>!best||Math.abs(cell.x-4)+Math.abs(cell.y-5)<Math.abs(best.x-4)+Math.abs(best.y-5)?cell:best,null);
  const positions=free.length?[playerSpot,...free.filter(cell=>cell!==playerSpot)]:[];
  const peopleHTML=people.map((person,index)=>{
    const personalSeed=hash(person.id+seed),position=positions[index%Math.max(positions.length,1)];
    let point,points;
    if(position) {
      point=iso(position.x,position.y);
      const cells=villageWalkCells(position,blocked,personalSeed,size);
      points=cells.map(cell=>{const p=iso(cell.x,cell.y);return{x:p.x-point.x,y:p.y-point.y};});
    } else {
      // A completely built island still has its sandy border for a short stroll.
      // These points stay within the current tile footprint, off buildings.
      const t=(index%16)/15;
      point=iso(size-.56,t*(size-1));
      const next=iso(size-.56,Math.min(size-1,t*(size-1)+.18));
      points=[{x:0,y:0},{x:next.x-point.x,y:next.y-point.y},{x:0,y:0}];
    }
    // More citizens than empty cells share a square with a small safe spacing.
    if(positions.length&&index>=positions.length){point.x+=((index%3)-1)*4;point.y+=(index%2)*2;}
    const route=points.map((p,i)=>(i?'L':'M')+p.x.toFixed(1)+' '+p.y.toFixed(1)).join(' ');
    const timeline=villageWalkTimeline(points,personalSeed),duration=timeline.duration,delay=-(personalSeed%100)/100*duration;
    const motionKey='garden-walk-'+hash(`${seed}:${person.id}:${route}`),motionStyle=walkStyle(timeline,motionKey)+rasterWalkStyle(timeline,motionKey,{raster:!person.player});
    const action=person.player?playerAction:npcAction,name=String(person.name),isLegend=person.visual?.rarity==='legendary';
    const labelName=name.length>9?name.slice(0,8)+'…':name,label=isLegend?'전설 · '+labelName:labelName;
    const fontSize=isLegend?10.5:8.5,labelWidth=Math.max(33,label.length*fontSize+14),scale=person.player ? .61 : (person.visual?.scale||.55);
    const eraName=DATA.eras?.find(e=>e.id===person.options.era)?.name||'역사 속',rarity=person.visual?.rarity||'common';
    const labelInk=person.player?'#284d49':(person.visual?.ink||'#284d49'),labelPaper=person.player?'#fdf7db':person.visual?.paper||'#fffdf0',labelEdge=person.player?'#a2b779':person.visual?.edge||'#d7ddbf';
    const labelY=isLegend?-86:-74;
    const pet=person.player?equippedCosmetic(person.options,'pet'):null;
    // A delayed copy of the owner's safe path makes the pet follow rather than
    // start an unrelated route. The small rear spacing remains during rests.
    const companion=pet?`<g class="crowd-person crowd-companion ${paused?'crowd-paused':''}" data-owner="avatar" data-follow-delay="1.15" style="offset-path:path('${route}');--walk-duration:${duration.toFixed(4)}s;--walk-delay:${(delay+1.15).toFixed(4)}s;--walk-route:${motionKey}-route;--walk-facing-motion:${motionKey}-facing;--walk-body:${motionKey}-body;--walk-limb:${motionKey}-limb;--walk-facing:${timeline.segments[0].face}" role="img" aria-label="${esc(pet.name)} · ${esc(name)}의 동행 친구"><title>${esc(pet.name)} · 함께 산책하는 친구</title><g class="crowd-facing"><g transform="translate(17 8) scale(-.79 .79)">${cosmeticPetGlyph(pet,{walking:true})}</g></g></g>`:'';
    return `<g class="crowd-home" transform="translate(${point.x.toFixed(1)} ${point.y.toFixed(1)})"><style>${motionStyle}</style><g class="crowd-person ${person.player?'crowd-player':'crowd-npc v9-crowd-'+rarity} ${paused?'crowd-paused':''}" data-rarity="${rarity}" data-walk-mode="${timeline.length?'stroll':'rest'}" style="offset-path:path('${route}');--walk-duration:${duration.toFixed(4)}s;--walk-delay:${delay.toFixed(4)}s;--walk-route:${motionKey}-route;--walk-facing-motion:${motionKey}-facing;--walk-body:${motionKey}-body;--walk-limb:${motionKey}-limb;--walk-shadow:${motionKey}-shadow;--walk-raster-left:${motionKey}-raster-left;--walk-raster-right:${motionKey}-raster-right;--walk-raster-hem:${motionKey}-raster-hem;--walk-facing:${timeline.segments[0].face}" ${interactive&&action?`data-action="${esc(action)}" data-id="${esc(person.id)}" role="button" tabindex="0"`:''} aria-label="${esc(name)} · ${esc(eraName)} · ${person.player?'내 아바타':person.visual.label+' · 수집한 마을 인물'}"><title>${esc(name)} · ${esc(eraName)}${person.player?' · 내 아바타':' · '+person.visual.label+' · 눌러서 이야기 보기'}</title><g class="crowd-facing"><g transform="scale(${scale})">${avatarGlyph({...person.options,walking:true})}</g></g><g class="crowd-name ${isLegend?'v9-legend-name':''}"><rect x="${-labelWidth/2}" y="${labelY}" width="${labelWidth}" height="${isLegend?18:15}" rx="7.5" fill="${labelPaper}" stroke="${labelEdge}" stroke-width="${isLegend?1.2:.8}"/><text x="0" y="${labelY+(isLegend?12.5:10.4)}" text-anchor="middle" fill="${labelInk}" font-size="${fontSize}" font-weight="${isLegend?800:person.player?750:600}">${esc(label)}</text></g></g>${companion}</g>`;
  }).join('');
  return `<g class="village-crowd" aria-label="${people.length}명의 마을 사람들">${peopleHTML}</g>`;
}

export default {avatarSVG,avatarGlyph,npcAvatarOptions,crowdHTML,AVATAR_OPTIONS,AVATAR_DEFAULTS};
