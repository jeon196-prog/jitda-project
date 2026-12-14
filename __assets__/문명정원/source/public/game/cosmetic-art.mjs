/** Original miniature clothes and animal companions. These are game costumes,
 * inspired by surviving objects and clothes, not exact historical reconstructions. */
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number=(value,min,max,fallback)=>Number.isFinite(Number(value))?Math.max(min,Math.min(max,Number(value))):fallback;
// Every additional style selects fixed geometry and colors. Saved item IDs can
// never supply SVG, colors, paths or markup. Clothes are game interpretations of
// period silhouettes, not replicas or claims about a historical person's dress.
const EXTRA_OUTFITS=Object.freeze({
  'bronze-wrap':['wrap','#b58c61','#6e5843','#e6d2a4',-10,15,1,'weave'],
  'kingdom-jacket':['jacket','#d28c76','#80534e','#f4dbad',-17,13,2,'stripe'],
  'kingdom-skirt':['skirt','#88a593','#4e7166','#efcf9f',-5,19,3,'chevron'],
  'silla-round-robe':['round','#d7a169','#855c47','#f3d58e',-7,16,5,'cloud'],
  'silla-layered-skirt':['layered','#bd91b0','#765973','#f8d9a7',-4,22,4,'flower'],
  'silla-vest':['vest','#78aba0','#446e67','#ebce88',-14,14,0,'diamond'],
  'goryeo-cross-jacket':['cross','#d5b28b','#876957','#f6e6bf',-16,14,2,'stripe'],
  'goryeo-wide-baji':['baji','#8f9fc1','#53617d','#eed9a6',-6,16,3,'weave'],
  'goryeo-long-skirt':['skirt','#92b49f','#4f7767','#f8e1b4',-3,22,4,'cloud'],
  'goryeo-travel-coat':['coat','#8aabae','#4e7077','#f6dab1',-6,16,1,'leaf'],
  'goryeo-short-jacket':['short','#d5a29c','#8e6364','#f5e0b6',-18,12,3,'flower'],
  'goryeo-pleated-skirt':['pleat','#a9a3c4','#655f85','#ebd6a0',-4,23,2,'diamond'],
  'goryeo-belted-coat':['belted','#6d9e9a','#3f6b68','#efcf8f',-8,18,5,'cloud'],
  'goryeo-travel-vest':['vest','#c9a56c','#82613e','#f1ddae',-13,15,1,'weave'],
  'goryeo-round-robe':['round','#8d7296','#574a69','#e7c37c',-5,19,6,'medallion'],
  'joseon-baeja':['baeja','#c88382','#815050','#f4deb3',-13,14,1,'flower'],
  'joseon-saekdong':['saekdong','#9cc1b0','#567e71','#f2d59b',-17,13,4,'ribbon'],
  'joseon-chima':['chima','#d699ab','#985b77','#fff1cf',-3,24,3,'flower'],
  'joseon-dallyeong':['dallyeong','#729eac','#3f697c','#e6c887',-6,17,7,'medallion'],
  'joseon-cheollik':['cheollik','#85a7b7','#4a6d83','#e7d9ac',-5,21,3,'pleats'],
  'joseon-travel-jacket':['travel','#c5b387','#7d7357','#eae2bb',-15,15,2,'leaf'],
  'joseon-nubi':['nubi','#d3b289','#8b7054','#f9e5bd',-11,16,4,'quilt'],
  'joseon-durumagi':['durumagi','#a1b5c8','#5c738a','#f8eccf',-4,17,2,'line'],
  'joseon-dangui':['dangui','#99bda5','#557f6a','#f3d3a0',-14,17,5,'flower'],
  'joseon-changui':['changui','#bab1cd','#756789','#f9e7c2',-5,20,8,'line'],
  'joseon-hakchangui':['hakchangui','#ece5cf','#5e6d72','#b0c3bd',-3,18,7,'line'],
  'joseon-short-chima':['short-chima','#edbc96','#a27368','#c2d6bf',-2,25,4,'ribbon'],
  'joseon-working-baji':['work-baji','#9eb4a5','#5f7a6c','#f3ddae',-14,17,1,'weave'],
  'modern-waistcoat':['waistcoat','#b69c87','#766153','#e5d3a3',-15,13,1,'buttons'],
  'modern-school-jacket':['uniform','#7d9baa','#425e73','#f4d89a',-12,14,3,'pockets'],
  'modern-sailor':['sailor','#e3e6d5','#4f6e8a','#8faab9',-14,15,4,'ribbon'],
  'modern-work-overall':['overall','#7fabb0','#476f7b','#e5c58a',-7,16,1,'pockets'],
  'modern-long-coat':['long-coat','#c6a690','#83675c','#efe0bd',-4,17,5,'buttons'],
  'modern-school-dress':['dress','#a1accb','#5e6d95','#f6e6c8',-4,21,2,'ribbon'],
  'modern-pocket-jacket':['field','#b0b38c','#707a54','#f4dba8',-11,15,2,'pockets'],
  'modern-knit-vest':['knit','#cc9d96','#865f64','#f7e4b9',-16,14,0,'argyle'],
});
const EXTRA_ACCESSORIES=['woven-sash','shell-pendant','silk-ribbon','cloud-knot','lotus-brooch','saekdong-knot','embroidered-sachet','student-badge'];
const EXTRA_PETS=['brown-rabbit','chestnut-squirrel','white-rabbit','brown-sparrow','mallard-duck','apricot-hedgehog','moss-turtle','red-squirrel','gray-sparrow','cream-rabbit','white-duck','gray-hedgehog','yellow-chick','warm-turtle','golden-hamster','silver-rabbit'];
export const COSMETIC_ART_STYLES=Object.freeze({
  outfit:Object.freeze(['bronze-weave','ancient-rider','silla-silk','goryeo-coat','goryeo-blue','joseon-robe','joseon-overcoat','modern-uniform',...Object.keys(EXTRA_OUTFITS)]),
  accessory:Object.freeze(['jade-pendant','bronze-belt','gold-earrings','knot-pouch','celadon-pendant','lucky-pouch','bamboo-fan','pocket-watch',...EXTRA_ACCESSORIES]),
  pet:Object.freeze(['tan-dog','white-dog','cream-dog','gray-cat','calico-cat','white-cat','black-dog','brown-dog',...EXTRA_PETS]),
});
const PALETTES=Object.freeze({
  'bronze-weave':['#c2a16b','#76573d','#eee0b0'],
  'ancient-rider':['#9f4d48','#523d40','#e9bf79'],
  'silla-silk':['#9d7eac','#5d547b','#f0cf80'],
  'goryeo-coat':['#557e77','#2e5755','#ebd5a2'],
  'goryeo-blue':['#487a9a','#32536f','#e7c77b'],
  'joseon-robe':['#7696ad','#465c78','#e9e6d1'],
  'joseon-overcoat':['#e3d7b6','#9c9478','#6a8e86'],
  'modern-uniform':['#3e576f','#263c50','#f1d58a'],
  ...Object.fromEntries(Object.entries(EXTRA_OUTFITS).map(([style,definition])=>[style,definition.slice(1,4)])),
});
export function cosmeticPalette(item){return Object.hasOwn(PALETTES,item?.style)?PALETTES[item.style]:null;}

function extraOutfitGlyph(style){
  const definition=EXTRA_OUTFITS[style];if(!Object.hasOwn(EXTRA_OUTFITS,style)||!definition)return '';
  const [family,cloth,edge,trim,hem,width,sleeve,motif]=definition,cream='#fff1d6',reach=18+sleeve;
  const skirtFamilies=['skirt','layered','pleat','chima','cheollik','short-chima','dress'];
  const trousers=['jacket','baji','cross','short','travel','work-baji','saekdong','waistcoat','uniform','sailor','overall','field','knit','vest','baeja'];
  const arms=`<path d="M-10-34-${reach}-29-${reach+2}-19-${reach-4}-15-8-25H8l${reach-12} 10 6-4-${sleeve+2}-10-8-5Z" fill="${cloth}"/><path d="M-${reach+1}-20l6 3m${reach*2-8} 0 6-3" stroke="${trim}" stroke-width="2.2"/>`;
  let lower='',body='',detail='';
  if(trousers.includes(family))lower=`<path d="M-${width-3}-20H${width-3}L${width-2}-4H3L0-14-3-4H-${width-2}Z" fill="${edge}"/><path d="M-${width-7}-17-8-5M${width-7}-17 8-5" fill="none" stroke="${trim}" stroke-width=".8"/>`;
  if(skirtFamilies.includes(family)){
    const waist=['chima','short-chima','dress'].includes(family)?-25:-21;
    lower=`<path d="M-10${waist}H10L${width}${hem}Q0 ${hem+5}-${width}${hem}Z" fill="${cloth}"/><path d="M-7${waist+1}-${width-5}${hem}M0${waist+1}v${hem-waist-1}M7${waist+1} ${width-5}${hem}" fill="none" stroke="${edge}" opacity=".7" stroke-width="1.2"/><path d="M-${width-1}${hem-2}Q0 ${hem+2} ${width-1}${hem-2}" fill="none" stroke="${trim}" stroke-width="1.6"/>`;
    body=`<path d="M-10-34H10l3 ${waist+35}H-13Z" fill="${['chima','short-chima','dress'].includes(family)?trim:cloth}"/>`;
  }else if(['vest','baeja','waistcoat','knit'].includes(family)){
    body=`<path d="M-9-34-12-28-${width}${hem}H-3L0 ${hem-4} 3${hem}H${width}L12-28 9-34 0-27Z" fill="${cloth}"/><path d="M-9-34 0-27 9-34M0-27v${hem+27}" fill="none" stroke="${trim}" stroke-width="2"/>`;
  }else if(family==='dangui'){
    lower=`<path d="M-9-23H9l14 20Q0 3-23-3Z" fill="${trim}"/><path d="M-14-12-19-4M-5-13-7-1m12-12 2 12m7-11 5 8" stroke="${edge}" opacity=".45"/>`;
    body=`<path d="M-10-34H10l${width-9} 19Q10-7 0-15-10-7-${width+1}-15Z" fill="${cloth}"/>`;
  }else if(family==='overall'){
    body=`<path d="M-11-30h22l3 18H-14Z" fill="${cloth}"/><path d="M-9-34v10m18-10v10" stroke="${edge}" stroke-width="4.2"/><path d="M-6-25H6v7q-6 5-12 0Z" fill="${trim}"/><g fill="${trim}"><circle cx="-9" cy="-26" r="1.5"/><circle cx="9" cy="-26" r="1.5"/></g>`;
  }else if(['jacket','cross','short','travel','work-baji','saekdong','uniform','sailor','field'].includes(family)){
    body=`<path d="M-10-34H10L${width}${hem}Q0 ${hem+3}-${width}${hem}Z" fill="${cloth}"/>`;
  }else if(['round','dallyeong'].includes(family)){
    body=`<path d="M-10-34q10 5 20 0L${width}${hem}Q0 ${hem+3}-${width}${hem}Z" fill="${cloth}"/><path d="M-6-34q6 10 12 0" fill="none" stroke="${trim}" stroke-width="2.5"/><path d="M-4-29 7-25v${hem+24}" fill="none" stroke="${edge}" stroke-width="1.3"/>`;
  }else{
    body=`<path d="M-10-34H10L${width}${hem}H2L0 ${hem-5}-2${hem}H-${width}Z" fill="${cloth}"/>`;
  }
  if(!['round','dallyeong','overall','vest','baeja','waistcoat','knit','sailor'].includes(family))detail+=`<path d="M-7-34 5-25 8-34M5-25 4${Math.max(hem,-15)}" fill="none" stroke="${cream}" stroke-width="2.5"/>`;
  if(['uniform','waistcoat','long-coat','field','knit'].includes(family))detail+=`<path d="M0-26v${hem+25}" stroke="${edge}" stroke-width="1.2"/><g fill="${trim}"><circle cy="-23" r="1.1"/><circle cy="-18" r="1.1"/><circle cy="-13" r="1.1"/></g>`;
  if(family==='sailor')detail+=`<path d="M-9-34-12-29 0-23 12-29 9-34 0-29Z" fill="${edge}"/><path d="M-9-32-9-29 0-25 9-29 9-32" fill="none" stroke="${cream}" stroke-width="1"/><path d="M0-25-3-18 0-16 3-18Z" fill="#c9807d"/>`;
  if(['hakchangui','changui','durumagi','coat','belted','wrap'].includes(family))detail+=`<path d="M-8-32-${width-3}${hem}M9-31 ${width-3}${hem}M5-24 3${hem}" fill="none" stroke="${family==='hakchangui'?edge:trim}" stroke-width="${family==='hakchangui'?2.6:1.3}"/>`;
  if(family==='saekdong')detail+=`<path d="M-22-25l6 3m31 0 6-3" stroke="#d38f98" stroke-width="3"/><path d="M-24-21l6 3m31 0 6-3" stroke="#e3c17c" stroke-width="2.5"/><path d="M-19-28l6 3m25 0 6-3" stroke="#8ca5c6" stroke-width="2.8"/>`;
  if(family==='layered')detail+=`<path d="M-14-15q14 5 28 0l5 8q-19 5-38 0Z" fill="${trim}"/><path d="M-15-14q15 5 30 0" fill="none" stroke="${cream}" stroke-width="1.2"/>`;
  if(family==='cheollik'||family==='pleat')detail+=`<path d="M-9-20-14-5M-5-20-8-4M0-20V-3M5-20 8-4M9-20 14-5" stroke="${trim}" stroke-width="1.1"/>`;
  if(!['overall','uniform','waistcoat','knit','sailor','dangui'].includes(family))detail+=`<path d="M-12-21h24" stroke="${edge}" stroke-width="2.6"/><path d="M5-21q8-4 7 0l-6 1 1 9m0-9 6 8" fill="none" stroke="${trim}" stroke-width="1.3"/>`;
  const pattern={
    weave:`<path d="M-10-15l5 4m-6-1 5-4m2 5 5 4m-6-1 5-4m4 1 5 4m-6-1 5-4"/>`,
    stripe:`<path d="M-10-29-5-26M-10-26-7-24M7-12l4 1"/>`,
    chevron:`<path d="M-12-11l3 3 3-3m2 0 3 3 3-3m2 0 3 3 3-3"/>`,
    cloud:`<path d="M-11-12q-4-4 0-5 4-1 4 2 5-1 4 3h-8m17 1q-3-4 0-5 4 0 4 3 4 0 3 3H6"/>`,
    flower:`<g><path d="M-8-10c-7-1-4-5-1-3-2-6 4-6 3-1 6-3 7 2 2 3 3 5-3 5-4 1Z"/><circle cx="-7" cy="-12" r=".7"/><path d="M9-27q-4-2-3-4 3-1 4 2 3-1 3 1-1 2-4 1Z"/></g>`,
    diamond:`<path d="M-8-13l3-3 3 3-3 3Zm13 1 3-3 3 3-3 3Z"/>`,
    leaf:`<path d="M-9-13q-6-6 0-5 5 2 0 5m0-5 1 8m15-3q-5-4 0-4 4 1 0 4"/>`,
    medallion:`<rect x="-5" y="-25" width="10" height="9" rx="1"/><path d="M-3-20q3-4 6 0-3 4-6 0Zm3-3v6"/>`,
    ribbon:`<path d="M5-24q8-6 8-2t-8 2q-5-5-6-2t6 2m0-1 2 10m-1-9 6 7"/>`,
    quilt:`<path d="M-10-30v16m4-16v18m4-18v18m4-18v18m4-18v18m4-16v16"/>`,
    argyle:`<path d="M-8-24l4-4 4 4-4 4Zm8 0 4-4 4 4-4 4Zm-4 8 4-4 4 4-4 4Z"/>`,
    pockets:`<path d="M-10-22h6v5q-3 2-6 0Zm14 0h6v5q-3 2-6 0Z"/>`,
  }[motif]||'';
  return `${lower}${arms}${body}${detail}<g fill="none" stroke="${trim}" stroke-width=".9" stroke-linecap="round">${pattern}</g>`;
}

/** Feet-anchored torso, matching the original player head, hands and legs. */
export function cosmeticOutfitGlyph(item){
  const palette=cosmeticPalette(item);if(item?.slot!=='outfit'||!palette)return '';
  const [cloth,edge,trim]=palette,cream='#fff1d3';let art='';
  if(item.style==='bronze-weave')art=`<path d="M-11-34 8-35 15-12 10-8 5-10 0-7-6-10-13-8-15-13Z" fill="${cloth}"/><path d="M-11-34 7-26-3-10-13-9Z" fill="#a37c4f"/><path d="M-9-31 5-25-4-12M-11-25l14 6m-13 0 10 4" fill="none" stroke="${trim}" stroke-width="1.4"/><path d="M-12-18h25" stroke="${edge}" stroke-width="4"/><path d="M-11-18h23M-9-13l2 3m7-3 2 3m6-3 2 3" fill="none" stroke="#e9c77f" stroke-width="1"/><path d="M6-20h5v5H6Z" fill="#7b9e86"/>`;
  if(item.style==='ancient-rider')art=`<path d="M-10-34-17-27-20-17-13-15-8-25H8l5 10 8-3-5-11-6-5Z" fill="${cloth}"/><path d="M-9-33H9l5 22-9 1-5-7-5 7-9-1Z" fill="${cloth}"/><path d="M-7-34 5-24 8-33M5-24v11" fill="none" stroke="${trim}" stroke-width="2.4"/><path d="M-12-19h24" stroke="${edge}" stroke-width="3.2"/><path d="M-16-24-12-22M13-23l5-2" stroke="${trim}" stroke-width="2"/><g fill="${trim}" stroke="none"><circle cx="-7" cy="-19" r="1.1"/><circle cx="0" cy="-19" r="1.1"/><circle cx="7" cy="-19" r="1.1"/></g><path d="M-11-12h6M6-12h6" stroke="${trim}" stroke-width="1"/>`;
  if(item.style==='silla-silk')art=`<path d="M-10-34-19-28-24-17-16-12-9-24H9l7 12 8-5-5-11-9-6Z" fill="${cloth}"/><path d="M-10-34H10L18-7Q0-3-18-7Z" fill="${cloth}"/><path d="M-8-34 5-25 8-34M5-25v8" fill="none" stroke="${cream}" stroke-width="2.5"/><path d="M-13-20h26" stroke="${edge}" stroke-width="4"/><circle cy="-20" r="3.6" fill="${trim}"/><path d="M-16-9q16 4 32 0M-20-20l5 3m5 6 2-3m6 5 2-3m7 2 2-3m5-7 5-3" fill="none" stroke="${trim}" stroke-width="1.25"/><path d="M-9-27q5-3 7 1m9 12q4-3 6 0" fill="none" stroke="#d7c2df" stroke-width="1.1"/>`;
  if(item.style==='goryeo-coat')art=`<path d="M-10-34-20-28-24-14-14-11-8-24H8l6 13 10-3-4-14-10-6Z" fill="${cloth}"/><path d="M-10-34H10L17-6H-17Z" fill="${cloth}"/><path d="M-7-34q0 9 13 11L9-33M6-23 3-7" fill="none" stroke="${cream}" stroke-width="3"/><path d="M-13-19h26" stroke="#4a4444" stroke-width="3.8"/><path d="M-12-19h24M-20-16l6 2m27 0 6-2M-15-8h29" stroke="${trim}" stroke-width="1.3"/><path d="M-4-21h8v5h-8Z" fill="${trim}"/><path d="M-1-20h2v3h-2Z" fill="${edge}"/>`;
  if(item.style==='goryeo-blue')art=`<path d="M-10-34-18-29-23-15-14-11-8-25H8l6 14 9-4-5-14-8-5Z" fill="${cloth}"/><path d="M-10-34H10L18-6H-18Z" fill="${cloth}"/><path d="M-7-34 5-25 8-34M5-25 3-7" fill="none" stroke="${cream}" stroke-width="2.6"/><path d="M-14-19h28" stroke="${edge}" stroke-width="3"/><path d="M-13-18h26M-16-8h32M-19-17l5 2m28 0 5-2" stroke="${trim}" stroke-width="1"/><g fill="none" stroke="${trim}" stroke-width="1"><path d="M-9-27q-4-2-2-4 3-1 4 2m10 13q5-3 7 0-2 3-6 1M-9-12l2-2 2 2-2 2Z"/></g>`;
  if(item.style==='joseon-robe')art=`<path d="M-10-34-18-29-25-14-16-8-7-23H7l9 15 9-6-7-15-8-5Z" fill="${cloth}"/><path d="M-10-34H10L17-5H-17Z" fill="${cloth}"/><path d="M-7-35 4-25 8-34M4-25v18" fill="none" stroke="${cream}" stroke-width="3"/><path d="M-13-20h26" stroke="${edge}" stroke-width="4"/><path d="M-13-20h26M-22-16l8 4m28 0 8-4" stroke="${trim}" stroke-width="1.5"/><path d="M5-20q8-3 7 1l-7 1 1 12m1-12 5 10" fill="none" stroke="${edge}" stroke-width="2"/><path d="M-15-7H1M7-7h8" stroke="#b8c9d4" stroke-width="1"/>`;
  if(item.style==='joseon-overcoat')art=`<path d="M-10-34-18-29-23-15-16-11-8-25H8l8 14 7-4-5-14-8-5Z" fill="${cloth}"/><path d="M-10-34H10L17-5H-17Z" fill="${cloth}"/><path d="M-7-34 5-25 8-34M5-25 4-6" fill="none" stroke="#fff7df" stroke-width="3"/><path d="M-7-32-10-6M10-30l4 24" fill="none" stroke="${edge}" stroke-width=".9"/><path d="M4-25q7-4 8 0l-8 1m1 0 2 10m1-9 5 8" fill="none" stroke="${trim}" stroke-width="2"/><path d="M-20-17l5 3m30 0 5-3M-14-7H1m6 0h7" stroke="${edge}" stroke-width="1"/>`;
  if(item.style==='modern-uniform')art=`<path d="M-10-34-16-29-20-17-13-14-7-25H7l6 11 7-3-4-12-6-5Z" fill="${cloth}"/><path d="M-10-34H10l3 23H-13Z" fill="${cloth}"/><path d="M-6-35 0-31 6-35 3-23H-3Z" fill="#fff2d8"/><path d="M-5-34 0-29l-5 6m10-11L0-29l5 6M0-29v18" fill="none" stroke="${edge}" stroke-width="1.25"/><path d="M-10-22h5m10 0h5M-13-13h26" stroke="#90a1ab" stroke-width="1.3"/><g fill="${trim}" stroke="none"><circle cx="1.7" cy="-24" r=".9"/><circle cx="1.7" cy="-19" r=".9"/><circle cx="1.7" cy="-14" r=".9"/></g><path d="M-17-19l4 2m26 0 4-2" stroke="${trim}" stroke-width="1.4"/>`;
  if(Object.hasOwn(EXTRA_OUTFITS,item.style))art=extraOutfitGlyph(item.style);
  return `<g class="avatar-cosmetic-outfit" data-cosmetic-style="${item.style}" fill="none" stroke="${edge}" stroke-width="1.1" stroke-linejoin="round">${art}</g>`;
}

/** Separate ornamental slot; never replaces a treasure's head or hand model. */
export function cosmeticAccessoryGlyph(item){
  if(item?.slot!=='accessory'||!COSMETIC_ART_STYLES.accessory.includes(item.style))return '';
  let art='';const gold='#e9c26e',edge='#917244',jade='#85bda8',cord='#9b614c';
  switch(item.style){
    case 'jade-pendant':art=`<path d="M-8-34q8 12 16 0" fill="none" stroke="${cord}" stroke-width="1.7"/><path d="M1-25q-8-4-8 2-1 6 5 6 5-2 3-5-2 2-3 0" fill="${jade}" stroke="#426f63" stroke-width=".9"/><circle cx="0" cy="-25" r="1.5" fill="${gold}"/>`;break;
    case 'bronze-belt':art=`<path d="M-13-19h26v3h-26Z" fill="#7e6946" stroke="#554e37"/><g fill="${gold}" stroke="${edge}" stroke-width=".6"><rect x="-10" y="-19" width="4" height="3" rx=".5"/><rect x="-2" y="-20" width="4" height="5" rx=".7"/><rect x="6" y="-19" width="4" height="3" rx=".5"/><path d="M8-16v7l3 2 2-2v-7Z"/></g>`;break;
    case 'gold-earrings':art=`<g fill="${gold}" stroke="${edge}" stroke-width=".75"><circle cx="-16" cy="-45" r="2.2"/><circle cx="16" cy="-45" r="2.2"/><path d="M-16-43v4m32-4v4" fill="none"/><path d="M-16-40q-5 4 0 7 5-3 0-7ZM16-40q-5 4 0 7 5-3 0-7Z"/></g><g fill="#9dd0bb"><circle cx="-16" cy="-36" r="1.3"/><circle cx="16" cy="-36" r="1.3"/></g>`;break;
    case 'knot-pouch':art=`<path d="M-10-22q-4 3-3 8" fill="none" stroke="${gold}" stroke-width="1.4"/><path d="M-16-14h7l2 7q-6 5-11 0Z" fill="#ad647c" stroke="#704b61"/><path d="M-17-12h10" stroke="${gold}" stroke-width="1.4"/><path d="M-12-18q-6-5-5-1t5 1q6-5 5-1t-5 1m0-1v7" fill="none" stroke="#efcb86" stroke-width="1.3"/><path d="M-13-10l-2 2 2 2 2-2Z" fill="${gold}"/>`;break;
    case 'celadon-pendant':art=`<path d="M-8-34q8 12 16 0" fill="none" stroke="#e4c675" stroke-width="1.7"/><path d="M-3-25h6v4q5 2 5 6 0 5-8 5t-8-5q0-4 5-6Z" fill="#8bb5a1" stroke="#527e6f" stroke-width=".9"/><path d="M-4-17q4 5 8 0M-3-24h6" fill="none" stroke="#d9e6c8" stroke-width="1.2"/>`;break;
    case 'lucky-pouch':art=`<path d="M-9-22q-7 3-6 7" fill="none" stroke="#d7ad5d" stroke-width="1.5"/><path d="M-18-14h8l2 7q-1 6-6 6t-7-6Z" fill="#c2665d" stroke="#894b43"/><path d="M-19-13h10" stroke="${gold}" stroke-width="1.6"/><path d="M-14-11v7m-3-4h6" stroke="#f5d992" stroke-width="1.2"/><path d="M-14-2v5m-2-5v4m4-4v4" stroke="#dfb36e" stroke-width="1.1"/>`;break;
    case 'bamboo-fan':art=`<path d="M-11-21-12-4-18-5-19-21q4-3 8 0Z" fill="#eaddb3" stroke="#a28c57"/><path d="M-15-5-18-20m3 15V-22m0 17 3-15" stroke="#ba9d66" stroke-width=".9"/><circle cx="-15" cy="-5" r="1.7" fill="${gold}"/><path d="M-15-4v6m-2-3v4m4-4v4" stroke="#729e8b" stroke-width="1.2"/>`;break;
    case 'pocket-watch':art=`<path d="M6-25q6 13-7 13l-7-7" fill="none" stroke="${gold}" stroke-width="1.5"/><circle cx="-9" cy="-17" r="4.4" fill="${gold}" stroke="${edge}"/><circle cx="-9" cy="-17" r="3.1" fill="#fff5d4" stroke="#b99b62" stroke-width=".6"/><path d="M-9-19v2l2 1" fill="none" stroke="#6b725f" stroke-width=".9"/><path d="M-10-22h2" stroke="${edge}" stroke-width="1.8"/>`;break;
    case 'woven-sash':art=`<path d="M-9-34 13-15 10-11-13-30Z" fill="#d4b079" stroke="#8a6848" stroke-width=".8"/><path d="M-9-31 9-15M-6-31l-2 4m7-1-3 4m7 0-3 4m7 0-2 3" fill="none" stroke="#f5ddb0" stroke-width="1.1"/><path d="M10-13 8-7m4-5 1 5" stroke="#a2764d" stroke-width="1.3"/>`;break;
    case 'shell-pendant':art=`<path d="M-9-33q8 13 18 0" fill="none" stroke="#8e725c" stroke-width="1.2"/><g fill="#f6e8c8" stroke="#b89b77" stroke-width=".7"><ellipse cx="-7" cy="-28" rx="2.1" ry="2.6"/><ellipse cx="-3" cy="-25" rx="2" ry="2.5"/><ellipse cx="2" cy="-25" rx="2" ry="2.5"/><ellipse cx="7" cy="-28" rx="2.1" ry="2.6"/><path d="M0-24q-7 1-5 5l5 3 5-3q2-4-5-5Z"/></g><path d="M0-23v6m-3-6 1 5m5-5-1 5" stroke="#d5bd98" stroke-width=".7"/>`;break;
    case 'silk-ribbon':art=`<path d="M-9-25q-9-9-10-2t10 2q9-9 10-2t-10 2" fill="#d39da9" stroke="#8e5b74" stroke-width=".9"/><path d="M-10-24-17-13l4-1 2 3 4-13m0 0 5 8 2-3 3 1-8-8Z" fill="#a6c1b3" stroke="#628775" stroke-width=".8"/><circle cx="-9" cy="-25" r="2.4" fill="${gold}" stroke="${edge}" stroke-width=".7"/>`;break;
    case 'cloud-knot':art=`<path d="M8-27q8 2 7 9" fill="none" stroke="#e0bd7e" stroke-width="1.5"/><path d="M13-19q-8-7-9-1t9 1q7-8 9-1t-9 1q-5 7 0 8t0-8Z" fill="none" stroke="#a087b8" stroke-width="2.2"/><path d="M13-12v10m-2-6v7m4-7v7" stroke="#d7c69a" stroke-width="1.5"/><circle cx="13" cy="-12" r="1.8" fill="#e3bb6a"/>`;break;
    case 'lotus-brooch':art=`<g transform="translate(-8 -26)" stroke="#648878" stroke-width=".65"><path d="M0 4q-9-1-8-6 6-1 8 6ZM0 4q9-1 8-6-6-1-8 6Z" fill="#95b9a4"/><path d="M0 3q-7-4-5-8 5 0 5 8Zm0 0q7-4 5-8-5 0-5 8Z" fill="#e7a9ae"/><path d="M0 3q-4-8 0-11 4 3 0 11Z" fill="#f4cbd0"/><circle cy="3" r="1.8" fill="${gold}"/></g>`;break;
    case 'saekdong-knot':art=`<path d="M11-24v8" stroke="#d9be83" stroke-width="1.7"/><path d="M11-20q-7-8-9-2t9 2q7-8 9-2t-9 2q-7 7-3 8t3-8q7 7 3 8t-3-8Z" fill="none" stroke="#c68d98" stroke-width="1.8"/><path d="M7-12v9m4-10v11m4-10v9" stroke="#7eaaa1" stroke-width="2"/><path d="M9-12v10m4-10v10" stroke="#d5b267" stroke-width="1.4"/><circle cx="11" cy="-17" r="2" fill="#eacb84"/>`;break;
    case 'embroidered-sachet':art=`<path d="M-8-24q-8 2-7 8" fill="none" stroke="#d4b679" stroke-width="1.5"/><path d="M-19-16h9l2 10q-6 6-13 0Z" fill="#a8bac4" stroke="#657b91" stroke-width=".8"/><path d="M-19-15h9m-7 2q3 4 5 0m-2 0v5m-3-2 3 1 2-2" fill="none" stroke="#f4e0a5" stroke-width="1.1"/><path d="M-15-3v6m-2-5v4m4-4v4" stroke="#c48b8b" stroke-width="1.3"/>`;break;
    case 'student-badge':art=`<path d="M-11-28h7v6l-3.5 3-3.5-3Z" fill="#7b9cba" stroke="#47657e" stroke-width=".8"/><path d="M-9-28v8m3-8v8" stroke="#e6d7ab" stroke-width="1.1"/><circle cx="-7.5" cy="-21" r="2.4" fill="#e7c36c" stroke="#9d7d43" stroke-width=".6"/><path d="M-9-21h3m-1.5-1.5v3" stroke="#fff1bd" stroke-width=".8"/>`;break;
  }
  return `<g class="avatar-cosmetic-accessory" data-cosmetic-style="${item.style}" aria-hidden="true">${art}</g>`;
}

const PET_PALETTES=Object.freeze({
  'tan-dog':{fur:'#d7ae77',shade:'#8e6d4d',light:'#fae4b8',species:'dog',ear:'point',mark:'brow'},
  'white-dog':{fur:'#f4edda',shade:'#aaa58b',light:'#fffbed',species:'dog',ear:'point',mark:'star'},
  'cream-dog':{fur:'#e6cb96',shade:'#a88b61',light:'#fff0c9',species:'dog',ear:'flop',mark:'blaze'},
  'gray-cat':{fur:'#a0b1bc',shade:'#637c8e',light:'#e8eee7',species:'cat',mark:'stripes'},
  'calico-cat':{fur:'#f3e7d1',shade:'#917965',light:'#fff4df',species:'cat',mark:'calico'},
  'white-cat':{fur:'#eeeae1',shade:'#a7a797',light:'#fffaf0',species:'cat',mark:'heart'},
  'black-dog':{fur:'#617175',shade:'#354b54',light:'#d6ddcd',species:'dog',ear:'point',mark:'eyebrows'},
  'brown-dog':{fur:'#b78c70',shade:'#795b4d',light:'#f0d7b4',species:'dog',ear:'flop',mark:'patch'},
  'brown-rabbit':{fur:'#ccad8c',shade:'#92745f',light:'#f8e5ce',species:'rabbit',ear:'up',mark:'brow'},
  'chestnut-squirrel':{fur:'#c59976',shade:'#86644f',light:'#f7dec0',species:'squirrel',mark:'stripe'},
  'white-rabbit':{fur:'#f6eee3',shade:'#b6a39c',light:'#fff9ed',species:'rabbit',ear:'up',mark:'star'},
  'brown-sparrow':{fur:'#c7a389',shade:'#806856',light:'#f7e4c9',species:'sparrow',mark:'bib'},
  'mallard-duck':{fur:'#c4ad8b',shade:'#81735d',light:'#f3e4c2',species:'duck',head:'#78a591',mark:'mallard'},
  'apricot-hedgehog':{fur:'#d7b18f',shade:'#97765f',light:'#ffead2',species:'hedgehog',mark:'apricot'},
  'moss-turtle':{fur:'#adc496',shade:'#627c60',light:'#e3edc2',species:'turtle',shell:'#92aa77',mark:'hexagon'},
  'red-squirrel':{fur:'#d9a080',shade:'#96654f',light:'#ffdfbd',species:'squirrel',mark:'cheeks'},
  'gray-sparrow':{fur:'#acb6c5',shade:'#6c7e92',light:'#f4eddd',species:'sparrow',mark:'cap'},
  'cream-rabbit':{fur:'#e9d4b0',shade:'#a48b72',light:'#fff0d4',species:'rabbit',ear:'lop',mark:'blaze'},
  'white-duck':{fur:'#f3eddd',shade:'#b5aa8e',light:'#fffaf0',species:'duck',head:'#f5efdf',mark:'white'},
  'gray-hedgehog':{fur:'#b6aba5',shade:'#7f7672',light:'#f1e3d3',species:'hedgehog',mark:'gray'},
  'yellow-chick':{fur:'#f4d185',shade:'#ba935b',light:'#fff2be',species:'chick',mark:'tuft'},
  'warm-turtle':{fur:'#b6c98f',shade:'#70815d',light:'#f1edbe',species:'turtle',shell:'#c9b67b',mark:'flower'},
  'golden-hamster':{fur:'#e0b07d',shade:'#a27955',light:'#fff0cb',species:'hamster',mark:'cheeks'},
  'silver-rabbit':{fur:'#b7bec9',shade:'#7f899d',light:'#f1eced',species:'rabbit',ear:'lean',mark:'moon'},
});
export function cosmeticPetGlyph(item,{walking=false}={}){
  const p=Object.hasOwn(PET_PALETTES,item?.style)?PET_PALETTES[item.style]:null;if(item?.slot!=='pet'||!p)return '';
  const stroke=`stroke="${p.shade}" stroke-width="1.25" stroke-linejoin="round" stroke-linecap="round"`;
  const eyes=(left,right,y,r=2)=>`<g class="companion-bright-eyes" fill="#344550"><circle cx="${left}" cy="${y}" r="${r}"/><circle cx="${right}" cy="${y}" r="${r}"/></g><g fill="#fffaf1"><circle cx="${left-.55}" cy="${y-.65}" r=".7"/><circle cx="${right-.55}" cy="${y-.65}" r=".7"/></g>`;
  const cheeks=(left,right,y)=>`<g fill="#df9b98" opacity=".68"><ellipse cx="${left}" cy="${y}" rx="2.8" ry="1.6"/><ellipse cx="${right}" cy="${y}" rx="2.8" ry="1.6"/></g>`;
  const smile=(x,y)=>`<path d="M${x-2}${y}q2 2.5 4 0" fill="none" stroke="${p.shade}" stroke-width=".8" stroke-linecap="round"/>`;
  const leg=(side,x,bird=false)=>`<g class="companion-leg companion-leg-${side}">${bird?`<path d="M${x}-5v5m0-1-3 1m3-1 3 1" fill="none" stroke="#b58b56" stroke-width="1.5" stroke-linecap="round"/>`:`<path d="M${x-3}-8q5-4 7 0l1 6q-4 3-9 0Z" fill="${p.fur}" ${stroke}/><path d="M${x-2}-1h4" stroke="${p.light}" stroke-width="1.7" stroke-linecap="round"/>`}</g>`;
  let tail='',legs=leg('rear',-10)+leg('front',11),body='';
  if(p.species==='dog'||p.species==='cat'){
    const cat=p.species==='cat';
    tail=cat?`<path d="M-12-9q-16-4-12-19 3-5 6 0" fill="none" stroke="${p.shade}" stroke-width="5.7" stroke-linecap="round"/><path d="M-12-9q-16-4-12-19" fill="none" stroke="${p.fur}" stroke-width="3.4" stroke-linecap="round"/>`:`<path d="M-12-11q-16-3-11-15 5-6 10 0-8-1-5 4l9 6Z" fill="${p.fur}" ${stroke}/>`;
    const ears=cat?`<path d="M-1-23-2-34 8-28 16-33 22-22Z" fill="${p.fur}" ${stroke}/><path d="M1-30 2-24 7-27m9 0 1-3 2 6" fill="#e1afa6"/>`:p.ear==='point'?`<path d="M-1-23 0-34q6-1 8 9m7-1 3-9q7 3 5 13" fill="${p.fur}" ${stroke}/><path d="M2-30v6l4-2m13-3-2 4 4 1" fill="#dab0a0"/>`:`<path d="M1-27q-12-8-10 7 1 9 9 7m17-15q12-5 10 8-2 10-8 7" fill="${p.shade}" ${stroke}/><path d="M-5-25q-1 7 1 9m26-10q3 5-1 10" fill="none" stroke="${p.fur}" stroke-width="2.4"/>`;
    const marks={brow:`<path d="M4-28q5-4 8 1" fill="none" stroke="${p.light}" stroke-width="3"/>`,star:`<path d="M10-30 8-25 11-22 13-27Z" fill="${p.light}"/>`,blaze:`<path d="M8-30q-3 6 0 12h5q-4-7-1-12Z" fill="${p.light}"/>`,stripes:`<path d="M-1-16l5 1m-4 3 4-1m3-16 1 4m4-4-1 4m8 7-3 1" fill="none" stroke="${p.shade}" stroke-width="1.5"/>`,calico:'<path d="M-11-18q7-5 12 0l-3 8q-9 0-9-8Z" fill="#ca9a68"/><path d="M-1-26q6-8 11-3L9-21 3-18Z" fill="#87928b"/>',heart:`<path d="M8-27q-3-4-5-1t5 7q7-5 5-7t-5 1Z" fill="#d9d5c9"/>`,eyebrows:`<path d="M1-27q3-2 5 0m7 0q3-2 5 0" fill="none" stroke="${p.light}" stroke-width="2.2"/>`,patch:`<ellipse cx="1" cy="-23" rx="5.2" ry="7" fill="${p.shade}"/>`}[p.mark]||'';
    body=`<ellipse cx="-3" cy="-12" rx="15" ry="10" fill="${p.fur}" ${stroke}/><ellipse cx="-3" cy="-8" rx="9" ry="4.5" fill="${p.light}"/>${ears}<path d="M-2-23q3-11 14-9 12 2 12 14 0 11-13 12-15 1-15-10Z" fill="${p.fur}" ${stroke}/>${marks}<ellipse cx="11" cy="-13" rx="8.5" ry="5.3" fill="${p.light}"/>${eyes(4,15,-22,2.1)}${cheeks(0,20,-17)}<path d="M8-16q3-2 6 0l-3 2Z" fill="#5c615c"/><path d="M11-14v2m0 0q-3 3-5 0m5 0q3 3 5 0" fill="none" stroke="${p.shade}" stroke-width=".85"/>${cat?`<path d="M1-15-6-17m7 4-7 1m25-3 7-2m-7 4 7 1" fill="none" stroke="${p.shade}" stroke-width=".7"/>`:''}<path d="M-1-7q11 5 21-1" fill="none" stroke="#80a9a3" stroke-width="2.5"/><circle cx="9" cy="-4" r="2.1" fill="#f0ce7a" stroke="#ac8d57" stroke-width=".7"/>`;
  }else if(p.species==='rabbit'){
    tail=`<circle cx="-17" cy="-9" r="5.5" fill="${p.light}" ${stroke}/>`;
    const ears=p.ear==='lop'?`<path d="M2-28q-11-12-12-1 0 7 7 10m16-8q10-12 12-2 1 7-4 11" fill="${p.fur}" ${stroke}/><path d="M-4-31q-3 4 0 8m23-9q4 3 1 9" fill="none" stroke="#e5b7b2" stroke-width="3"/>`:p.ear==='lean'?`<path d="M1-29q-8-17-2-17 7 0 8 17m4 0q3-18 9-15 5 3-2 17" fill="${p.fur}" ${stroke}/><path d="M2-32q-5-12-2-11m13 11 5-10" fill="none" stroke="#d5b4c1" stroke-width="2.8"/>`:`<path d="M1-29q-5-17 1-17 7 0 7 17m2 0q-1-18 5-17 6 1 3 17" fill="${p.fur}" ${stroke}/><path d="M4-33 3-42m12 0v9" stroke="#e5b7b2" stroke-width="3" stroke-linecap="round"/>`;
    body=`<ellipse cx="-4" cy="-12" rx="13" ry="11" fill="${p.fur}" ${stroke}/><ellipse cx="-2" cy="-10" rx="7" ry="7" fill="${p.light}"/>${ears}<ellipse cx="9" cy="-23" rx="13" ry="11" fill="${p.fur}" ${stroke}/><ellipse cx="10" cy="-18" rx="9" ry="5" fill="${p.light}"/>${p.mark==='moon'?'<path d="M9-32q-5 4 1 6-8 1-7-4 1-3 6-2Z" fill="#e9dfba"/>':p.mark==='star'?'<path d="M10-31 8-28l2 2 2-2Z" fill="#efddc6"/>':''}${eyes(3,15,-25)}${cheeks(-1,21,-20)}<path d="M8-20h4l-2 2Z" fill="#c48c8a"/><path d="M10-18v2m0 0q-3 2-4 0m4 0q3 2 4 0" fill="none" stroke="${p.shade}" stroke-width=".8"/><path d="M-4-13q3 4 5 0" fill="none" stroke="${p.shade}" stroke-width="1.2"/><path d="M0-14q5-4 7 0l-1 4-3 1Z" fill="#dab383" stroke="${p.shade}" stroke-width=".7"/>`;
  }else if(p.species==='squirrel'){
    tail=`<path d="M-10-7q-18 0-18-15 0-14 10-14 12 0 11 10-1 9-8 8 9 0 12 10Z" fill="${p.fur}" ${stroke}/><path d="M-17-29q-8 0-6 8 2 6 9 6" fill="none" stroke="${p.light}" stroke-width="4.5" stroke-linecap="round"/>`;
    body=`<ellipse cx="-2" cy="-13" rx="11" ry="12" fill="${p.fur}" ${stroke}/><ellipse cx="-1" cy="-10" rx="7" ry="8" fill="${p.light}"/><path d="M-1-26-2-34 5-30m10 0 4-5 2 10" fill="${p.fur}" ${stroke}/><ellipse cx="10" cy="-23" rx="12" ry="11" fill="${p.fur}" ${stroke}/><path d="M-1-20q2-5 8 0l3 5q3-7 9-5l4 4q-6 8-15 5-8 0-9-9Z" fill="${p.light}"/>${eyes(4,15,-25)}${cheeks(0,21,-20)}<path d="M8-20h4l-2 2Z" fill="${p.shade}"/>${smile(10,-17)}${p.mark==='stripe'?`<path d="M-6-22q-5 8-1 17" fill="none" stroke="${p.shade}" stroke-width="2"/>`:''}<path d="M-1-12q5-6 10 0L6-5H2Z" fill="#c19a65" stroke="#8c714d" stroke-width=".9"/><path d="M0-12q5-5 9 0Z" fill="#8d7759"/><path d="M-4-12 1-9m12-4-5 4" stroke="${p.fur}" stroke-width="3" stroke-linecap="round"/>`;
  }else if(p.species==='sparrow'){
    legs=leg('rear',-7,true)+leg('front',9,true);
    tail=`<path d="M-12-10-26-20l4 12 9 5Z" fill="${p.shade}" ${stroke}/><path d="M-22-17-15-8" stroke="${p.light}" stroke-width="1.6"/>`;
    body=`<ellipse cx="-1" cy="-15" rx="17" ry="14" fill="${p.fur}" ${stroke}/><ellipse cx="5" cy="-11" rx="10" ry="9" fill="${p.light}"/><ellipse cx="8" cy="-25" rx="12" ry="10" fill="${p.fur}" ${stroke}/>${p.mark==='cap'?`<path d="M-4-26q1-13 14-10 9 2 10 10-6-4-11 0Z" fill="${p.shade}"/>`:`<path d="M-3-26q11-6 21 0" fill="none" stroke="${p.shade}" stroke-width="3"/>`}<path d="M18-24q9 1 10 4l-9 3Z" fill="#d1a36d" stroke="#a17b51" stroke-width=".8"/>${eyes(3,13,-26,1.9)}${cheeks(-2,18,-21)}<path d="M6-19q3 4 7 0l-1 6H8Z" fill="${p.mark==='bib'?p.shade:'#d5c4ac'}"/><path d="M-14-20q12-4 14 7-6 6-13 1Z" fill="${p.shade}" stroke="${p.shade}" stroke-width="1"/><path d="M-11-17q6 0 7 4m-8-1 5 3" fill="none" stroke="${p.light}" stroke-width="1.2"/>`;
  }else if(p.species==='duck'){
    legs=`<g class="companion-leg companion-leg-rear"><path d="M-10-7v4l-5 3h11l-3-3v-4Z" fill="#d3a167" stroke="#ae8558" stroke-width=".8"/></g><g class="companion-leg companion-leg-front"><path d="M10-7v4L6 0h11l-4-3v-4Z" fill="#e2b572" stroke="#ae8558" stroke-width=".8"/></g>`;
    tail=`<path d="M-14-11-24-22q8-1 12 5Z" fill="${p.fur}" ${stroke}/>`;
    body=`<ellipse cx="-2" cy="-13" rx="18" ry="12" fill="${p.fur}" ${stroke}/><path d="M-16-15q11-8 18 1-2 9-14 7Z" fill="${p.light}" stroke="${p.shade}" stroke-width=".9"/><path d="M-12-14q7-3 10 2m-11 1q6-2 10 0" fill="none" stroke="${p.shade}" stroke-width=".7"/><ellipse cx="10" cy="-25" rx="11" ry="10" fill="${p.head}" ${stroke}/><path d="M15-23q13-1 13 4t-12 3Z" fill="#e1b16d" stroke="#b08758" stroke-width=".9"/><path d="M19-20h6" stroke="#a18255" stroke-width=".7"/>${eyes(5,14,-27,1.8)}${cheeks(0,18,-22)}${p.mark==='mallard'?'<path d="M1-18q7 4 16 0" fill="none" stroke="#f9edd1" stroke-width="3"/>':'<path d="M6-35q-4-5 1-4l5 5" fill="#f3edda" stroke="#b5aa8e" stroke-width="1"/>'}`;
  }else if(p.species==='hedgehog'){
    tail=`<path d="M-17-7-24-8l5 4Z" fill="${p.fur}" ${stroke}/>`;
    body=`<path d="M-18-5q-8-6-5-11l-3-4 6-2-1-6 6 1 2-7 5 4 5-5 4 6 6-3 1 7 6-1-1 8q8 13-5 16Z" fill="${p.fur}" ${stroke}/><path d="M-18-18l3 4m0-10 3 4m2-9 2 5m3-5 1 4m3-1v4m-17 0 2 4" fill="none" stroke="${p.light}" stroke-width="1.8" stroke-linecap="round"/><path d="M4-22q7-4 13 3l9 4q-2 11-15 11-13-1-14-9Z" fill="${p.light}" ${stroke}/><circle cx="4" cy="-22" r="3.3" fill="${p.fur}" stroke="${p.shade}" stroke-width=".8"/>${eyes(7,16,-16,1.8)}${cheeks(3,18,-11)}<ellipse cx="25" cy="-15" rx="2.4" ry="2.1" fill="#505552"/>${smile(17,-9)}${p.mark==='gray'?'<path d="M-12-9l3 2m-1-10 2 2" stroke="#ded5c6" stroke-width="1.3"/>':''}`;
  }else if(p.species==='turtle'){
    tail=`<path d="M-19-7-26-7l5 5Z" fill="${p.fur}" ${stroke}/>`;
    body=`<ellipse cx="-3" cy="-14" rx="18" ry="13" fill="${p.shell}" ${stroke}/><path d="M-18-9q14 6 31 0v4q-15 5-30 0Z" fill="${p.light}" stroke="${p.shade}" stroke-width="1"/><path d="M-8-22h10l6 8-6 7H-8l-6-7Z" fill="none" stroke="${p.shade}" stroke-width="1.4"/><path d="M-8-22-9-26M2-22l3-4m3 12 7-1M2-7l3 5m-13-5-4 4m-2-11-7-1" fill="none" stroke="${p.shade}" stroke-width="1"/><ellipse cx="17" cy="-11" rx="9" ry="8" fill="${p.fur}" ${stroke}/><path d="M11-6q6 4 12-1" fill="none" stroke="${p.light}" stroke-width="2"/>${eyes(15,22,-13,1.7)}${cheeks(11,25,-9)}${smile(19,-6)}${p.mark==='flower'?'<g fill="#ecd6a0" stroke="#a58a59" stroke-width=".5"><circle cx="-4" cy="-17" r="2.4"/><circle cx="0" cy="-17" r="2.4"/><circle cx="-2" cy="-20" r="2.4"/><circle cx="-2" cy="-15" r="2.4"/></g><circle cx="-2" cy="-17" r="1.7" fill="#cfaa70"/>':''}`;
  }else if(p.species==='chick'){
    legs=leg('rear',-7,true)+leg('front',9,true);
    tail=`<path d="M-12-12q-14-12-11-2-7-5-5 1 2 5 15 7Z" fill="${p.fur}" ${stroke}/>`;
    body=`<ellipse cx="-1" cy="-14" rx="16" ry="14" fill="${p.fur}" ${stroke}/><ellipse cx="4" cy="-10" rx="9" ry="8" fill="${p.light}"/><path d="M-4-31q-7-11 0-7 0-8 4-2 6-6 5 7" fill="${p.fur}" ${stroke}/><ellipse cx="5" cy="-25" rx="12" ry="11" fill="${p.fur}" ${stroke}/>${eyes(0,10,-27,2)}${cheeks(-4,15,-22)}<path d="M6-23q5-3 8 0l-4 4Z" fill="#d8a064" stroke="#af8155" stroke-width=".7"/><path d="M-13-18q11-5 11 5-4 7-11 0Z" fill="${p.light}" stroke="${p.shade}" stroke-width=".9"/>`;
  }else if(p.species==='hamster'){
    tail=`<circle cx="-17" cy="-8" r="3.5" fill="${p.light}" ${stroke}/>`;
    body=`<ellipse cy="-12" rx="15" ry="12" fill="${p.fur}" ${stroke}/><ellipse cx="2" cy="-9" rx="8" ry="7" fill="${p.light}"/><circle cx="-3" cy="-33" r="5.2" fill="${p.fur}" ${stroke}/><circle cx="16" cy="-33" r="5.2" fill="${p.fur}" ${stroke}/><g fill="#e2b3a4"><circle cx="-3" cy="-33" r="2.7"/><circle cx="16" cy="-33" r="2.7"/></g><ellipse cx="7" cy="-23" rx="14" ry="12" fill="${p.fur}" ${stroke}/><path d="M-6-24q5-6 11 1 7-6 15-1v6q-9 11-23 1Z" fill="${p.light}"/>${eyes(1,13,-26,2.2)}${cheeks(-3,19,-21)}<path d="M5-22q3-2 5 0l-2.5 2Z" fill="#c78e91"/><path d="M7.5-20v2m0 0q-3 2-5 0m5 0q3 2 5 0" fill="none" stroke="${p.shade}" stroke-width=".8"/><path d="M-3-12q5-5 8 0L2-4Z" fill="#dfc28b" stroke="#aa8e63" stroke-width=".8"/><path d="M1-12v6m-6-7 3 3m8-3-3 3" stroke="${p.shade}" stroke-width=".8"/>`;
  }
  return `<g class="cosmetic-companion ${walking?'companion-walking':''}" data-cosmetic-style="${item.style}" data-species="${p.species}"><ellipse class="companion-shadow" cx="-1" cy="1.5" rx="21" ry="4" fill="#294e4630"/><g class="companion-tail">${tail}</g>${legs}<g class="companion-body">${body}</g></g>`;
}

/** Reusable shop illustration. No URLs, image payloads or saved HTML are read. */
export function cosmeticItemSVG(item,{size=140,selected=false}={}){
  if(!item||!Object.hasOwn(COSMETIC_ART_STYLES,item.slot)||!COSMETIC_ART_STYLES[item.slot].includes(item.style))return '';
  const width=Math.round(number(size,32,800,140)),name=esc(item.name||'꾸미기 물품');let art;
  if(item.slot==='outfit')art=`<g transform="translate(0 29) scale(1.72)"><path d="M0-40v-5q0-4 4-4 4 0 4 4" fill="none" stroke="#b49a65" stroke-width="1.7"/><path d="M0-40-23-29h46Z" fill="#ad8c58" stroke="#866b44" stroke-width="1"/>${cosmeticOutfitGlyph(item)}</g>`;
  else if(item.slot==='accessory')art=`<g transform="translate(0 33) scale(1.9)"><path d="M-13-36q13-8 26 0l5 33h-36Z" fill="#e9debe" stroke="#d6c59a" stroke-width=".8"/>${cosmeticAccessoryGlyph(item)}</g>`;
  else art=`<g transform="translate(-2 28) scale(1.78)">${cosmeticPetGlyph(item)}</g>`;
  return `<svg class="cosmetic-item-art ${selected?'cosmetic-art-selected':''}" xmlns="http://www.w3.org/2000/svg" viewBox="-58 -58 116 116" width="${width}" height="${width}" role="img" aria-label="${name}"><title>${name}</title><circle r="51" fill="#f8edd1" stroke="#d8bf83" stroke-width="1.5"/><circle r="46" fill="#f2e5c6" stroke="#e9d7ad" stroke-width="1"/><path d="M-38 30q38-8 76 0" fill="none" stroke="#d1b77c" stroke-width="1"/>${art}<path d="M-39-34v7m-3.5-3.5h7M36 31v6m-3-3h6" stroke="#dfbd6b" stroke-width="1.6" stroke-linecap="round"/></svg>`;
}
