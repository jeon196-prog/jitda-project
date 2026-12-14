/**
 * Original game scenery. Decorative shore, woods, and water are outside the
 * buildable grid; every playable coordinate remains the engine's 34 × 17 unit.
 * All details are deterministic, so opening a panel never rearranges the world.
 */
import {villageUnderlayScenery,villageForegroundScenery} from './village-identity.mjs';
const number = value => Math.round(Number(value) * 100) / 100;
const safePrefix = value => String(value).replace(/[^a-zA-Z0-9_-]/g, '') || 'world';
const fillAttrs = fill => /^#[0-9a-f]{8}$/i.test(fill) ? `fill="${fill.slice(0,7)}" fill-opacity="${Math.round(parseInt(fill.slice(7),16)/255*1000)/1000}"` : `fill="${fill}"`;
const path = (d, fill, extra = '') => `<path d="${d}" ${fillAttrs(fill)} ${extra}/>`;
const ellipse = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${number(x)}" cy="${number(y)}" rx="${number(rx)}" ry="${number(ry)}" ${fillAttrs(fill)} ${extra}/>`;
const circle = (x, y, r, fill, extra = '') => `<circle cx="${number(x)}" cy="${number(y)}" r="${number(r)}" ${fillAttrs(fill)} ${extra}/>`;
const group = (x, y, scale, body, cls = '') => `<g class="${cls}" transform="translate(${number(x)} ${number(y)}) scale(${number(scale)})">${body}</g>`;
const hash = (x, y, salt = 0) => ((x * 73856093 ^ y * 19349663 ^ salt * 83492791) >>> 0);
const stroke = (d, color, width = 1, extra = '') => path(d, 'none', `stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}`);

/** Complete defs element, included once in an SVG. Prefix if multiple maps coexist. */
export function worldDefs(prefix = 'world') {
  const p = safePrefix(prefix);
  return `<defs>
    <radialGradient id="${p}-water" cx="45%" cy="36%" r="80%"><stop offset="0" stop-color="#9cddd5"/><stop offset=".43" stop-color="#66bdca"/><stop offset="1" stop-color="#307e9e"/></radialGradient>
    <linearGradient id="${p}-deep" x1="0" y1="0" x2=".9" y2="1"><stop stop-color="#1d6081" stop-opacity=".18"/><stop offset=".52" stop-color="#7bd4d6" stop-opacity=".04"/><stop offset="1" stop-color="#225b83" stop-opacity=".32"/></linearGradient>
    <linearGradient id="${p}-sand" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#f5dfaa"/><stop offset=".55" stop-color="#eccc8c"/><stop offset="1" stop-color="#f8e8b4"/></linearGradient>
    <linearGradient id="${p}-cliff" x1="0" y1="0" x2="1" y2=".2"><stop stop-color="#8f7850"/><stop offset=".48" stop-color="#c4a06b"/><stop offset="1" stop-color="#786348"/></linearGradient>
    <linearGradient id="${p}-grass" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#b6d67e"/><stop offset=".6" stop-color="#98c46b"/><stop offset="1" stop-color="#75a758"/></linearGradient>
    <radialGradient id="${p}-glow"><stop stop-color="#f6f2cc" stop-opacity=".6"/><stop offset="1" stop-color="#f6f2cc" stop-opacity="0"/></radialGradient>
    <pattern id="${p}-current" width="148" height="72" patternUnits="userSpaceOnUse"><path d="M9 17q13 3 25 0m43 33q19 4 35 0M120 11l9 1M44 63l10 1" fill="none" stroke="#e7fbec" stroke-width="1.35" stroke-linecap="round" opacity=".36"/><path d="M59 20h5m-2.5-2.5v5M132 54h4" stroke="#eaf8d3" stroke-width="1.2" stroke-linecap="round" opacity=".5"/></pattern>
  </defs>`;
}

// A soft, slightly irregular shoreline around the precise playable diamond.
function silhouette(cx, cy, rx, ry) {
  const pt = (x, y) => `${number(cx + x * rx)} ${number(cy + y * ry)}`;
  return `M${pt(0,-1)} C${pt(.12,-1.01)} ${pt(.23,-.75)} ${pt(.38,-.63)} L${pt(.83,-.18)} Q${pt(1.06,-.035)} ${pt(.985,.065)} L${pt(.63,.43)} Q${pt(.59,.55)} ${pt(.44,.6)} L${pt(.105,.97)} Q${pt(.035,1.05)} ${pt(-.08,1.005)} L${pt(-.41,.66)} Q${pt(-.61,.58)} ${pt(-.65,.44)} L${pt(-.97,.13)} Q${pt(-1.06,.045)} ${pt(-.99,-.065)} L${pt(-.61,-.49)} Q${pt(-.51,-.58)} ${pt(-.43,-.59)} L${pt(-.075,-.975)} Q${pt(-.045,-1.025)} ${pt(0,-1)}Z`;
}

function oak(variant = 0) {
  const colors = variant === 1 ? ['#3b7953','#65a264','#9bc476','#c9e39a'] : variant === 2 ? ['#a45b48','#d08154','#efb671','#ffe0a1'] : ['#28664f','#3e8c62','#76b773','#b7d889'];
  return ellipse(4,4,24,8,'#264f4534') + path('M-4 3-3-33 3-35 5 3Z','#805d42') + stroke('M1-12-10-30M1-21 12-37','#805d42',3) +
    path('M-25-28Q-31-39-21-49Q-22-62-8-64Q1-74 12-63Q26-62 26-49Q39-34 26-24Q13-15-3-21Q-18-17-25-28Z',colors[0],'stroke="#315e46" stroke-width="1.2"') +
    path('M-24-40Q-24-55-10-54Q-9-65 3-64Q14-64 17-53Q30-53 28-40Q21-29 8-32Q-5-24-17-32Z',colors[1]) +
    path('M-17-49Q-13-59-4-55Q1-67 11-57Q18-52 10-47Q2-44-3-49Q-12-40-17-49Z',colors[2]) +
    ellipse(-9,-50,4,2.4,colors[3]) + ellipse(14,-38,5,2.5,colors[2]) + ellipse(-16,-28,5,2.5,colors[1]) +
    stroke('M-1-5 0-20','#d7aa6e',1.8)+stroke('M-17-49q5-5 10-2M2-58q5-3 9 1',colors[3],1.6);
}
function pine(variant = 0) {
  const colors = variant ? ['#2c634e','#45845c','#7bb56e'] : ['#21584a','#327d56','#69ac67'];
  return ellipse(3,3,20,7,'#244d463b') + path('M-3 3-2-29 3-29 4 3Z','#805c42') +
    path('M0-80 16-56 11-56 24-35 16-35 30-13Q15-5 0-7Q-13-5-29-13L-15-35-24-34-11-55-17-54Z',colors[0],'stroke="#244e3d" stroke-width="1.1" stroke-linejoin="round"') +
    path('M0-80-16-54-1-56 10-59Z',colors[2]) +
    path('M0-60-23-34-3-38 17-39Z',colors[1]) +
    path('M0-39-29-13Q-11-10 1-14L20-18Z',colors[2]) +
    stroke('M-15-54-3-57M-18-35-5-39M-18-14-3-18','#bee29a',1.5,'opacity=".75"');
}
function rock(variant = 0) {
  const w = variant ? 16 : 12;
  return ellipse(1,4,w+3,5,'#2d655c2b') + path(`M${-w} 2 ${-w+3}-9 -2-15 ${w-2}-9 ${w} 2 1 7Z`,'#89968a') +
    path(`M${-w} 2 ${-w+3}-9 -2-15 2-4 1 7Z`,'#a7b2a0') + path(`M-2-15 ${w-2}-9 2-4Z`,'#c4c9aa') + stroke(`M${-w+3}-9 2-4 ${w-2}-9`,'#d1d3b9',.7) +
    path(`M${-w} 2 -6 1 -2 4 1 7Z`,'#67885d');
}
function reeds() {
  return ellipse(0,3,18,5,'#476e5040')+stroke('M-7 3-10-18M-2 3-1-24M4 3 8-20M9 3 16-11','#6b9258',2)+
    stroke('M-10-15-11-23M-1-21 0-29M8-18 10-26','#bb945b',3)+
    path('M-2 2Q-16-5-14-11Q-4-10-2 2M6 1Q15-8 19-6Q15 0 6 1','#8aa85e');
}
function flowers() {
  return [-10,1,10].map((x,i)=>stroke(`M${x} 3v-${9+i%2*4}`,'#789655',1.4)+circle(x,-7-i%2*4,3.1,['#f6e5a8','#f4e9bb','#e5bb83'][i])+circle(x,-7-i%2*4,1.3,'#d3ac56')).join('');
}
function islet(x,y,s,variant = 0) {
  return group(x,y,s,
    ellipse(4,10,59,21,'#306f6b28')+ellipse(0,5,55,18,'#ecdfa834')+path('M-48 0Q-38-19-13-16Q0-30 21-17Q48-15 51 2Q33 18 2 15Q-32 18-48 0Z','#e0ce96')+
    path('M-45-3Q-31-16-12-13Q2-23 21-14Q42-12 46-1Q31 11 2 10Q-26 12-45-3Z','#96b16b')+
    group(-18,-4,.8,pine(variant)) + group(15,0,.72,oak(variant)) + group(35,5,.52,rock()) + group(-8,9,.6,flowers()),'shore-islet');
}
function pier() {
  const plank = i => {const x=-22+i*7.4,y=-20+i*3.7;return stroke(`M${number(x)} ${number(y)}l-13 7`,'#edcf95',1.45);};
  const posts=[[-33,-12],[18,13],[-21,-20],[30,6]].map(([x,y])=>path(`M${x-1.7} ${y-7}v15l3.4 1.5v-15Z`,'#78593f')+ellipse(x,y-7,2.7,1.5,'#dbbb7e')).join('');
  return ellipse(1,11,37,10,'#215d6130')+
    path('M-35-13 17 13v5L-35-8Z','#937044')+path('M17 13 30 6v5l-13 7Z','#71573b')+
    path('M-22-20 30 6 17 13-35-13Z','#c69a5b')+
    [0,1,2,3,4,5,6,7].map(plank).join('')+posts;
}
function boat() {
  return ellipse(0,12,28,8,'#225e5b3b')+path('M-29 0Q0 6 29-1Q18 18-6 16Q-21 12-29 0Z','#8f673f')+
    path('M-29 0Q-3-14 29-1Q3 9-29 0Z','#d3aa6f')+path('M-21 0Q0-9 21-1Q0 5-21 0Z','#6e613e')+
    stroke('M-10-5-8 4M4-5 6 4','#dfc58e',2.4)+stroke('M-5-5 22-20','#896641',2.5)+path('M20-22 28-24 24-16 21-17Z','#cfa871');
}

const eraThemes = Object.freeze([
  {name:'고조선',roof:'#8c7951',wall:'#c2a06b',accent:'#e1c077'},
  {name:'삼국',roof:'#716872',wall:'#a5644f',accent:'#e9bb69'},
  {name:'통일신라와 발해',roof:'#4f837d',wall:'#b77d59',accent:'#f0ce80'},
  {name:'고려 전기',roof:'#54867d',wall:'#c5b18b',accent:'#9bd4b7'},
  {name:'고려 후기',roof:'#667579',wall:'#c3a97d',accent:'#dcb878'},
  {name:'조선 전기',roof:'#617684',wall:'#b27059',accent:'#f0c96e'},
  {name:'조선 후기',roof:'#586d7a',wall:'#d0b38d',accent:'#dda869'},
  {name:'근현대',roof:'#58707d',wall:'#b27361',accent:'#a4d3d5'},
]);
const appearance = (era,development) => ({era:Math.max(0,Math.min(7,Math.floor(Number(era)||0))),level:Math.max(0,Math.min(3,Math.floor(Number(development)||0)))});

function shoreLamp(era,level) {
  const modern=era===7,height=level>=2?37:29;
  return ellipse(0,3,8,3,'#315c5033')+path(`M-3 3v-4h6v4Z`,'#9e947b')+
    stroke(`M0-1v-${height}`,'#5c6357',2.6)+
    (modern?path(`M-6 ${-height-12}H6v10H-6Z`,'#e8cf86','stroke="#616d67" stroke-width="1.2"')+stroke(`M-8 ${-height-12}h16M-7 ${-height+1}H7`,'#53645e',2):
    path(`M-7 ${-height-10}q7-5 14 0v10q-7 6-14 0Z`,era>=3?'#e3aa72':'#d8b871','stroke="#9c7850" stroke-width="1"')+stroke(`M-4 ${-height-9}v9m8-9v9`,'#f3dca3',1))+
    ellipse(0,-height-5,modern?3.2:2.5,4.3,'#fff0bb');
}

/** A decorative shore settlement, outside the exact buildable diamond. */
function shorePavilion(era,level) {
  const theme=eraThemes[era],w=level>=3?29:24;
  if(era===0)return ellipse(1,3,32,9,'#315f4a24')+path('M-24 3-17-18 13-20 25 3Z','#bca477','stroke="#846c44" stroke-width="1"')+
    path('M-17-18 0-37 15-18 0-14Z','#d5bb83','stroke="#937447" stroke-width="1.2"')+path('M-20-18 0-38 20-18 4-13Z','#a8965f')+
    path('M-6 3V-9q6-6 12 0V3Z','#775a3d')+stroke('M0-37v-7M-13-27l-3 4M13-26l3 4','#6d6341',1.6);
  const base=ellipse(1,4,w+8,9,'#305f4e27')+path(`M${-w-4} 1 0-12 ${w+4} 1 0 14Z`,'#a8a58b')+
    path(`M${-w} 0V-22H${w}V0L0 11Z`,theme.wall,'stroke="#6c6755" stroke-width="1"')+
    path(`M0-22H${w}V0L0 11Z`,'#806b56','opacity=".24"')+
    path(`M${-w-8}-23q14-1 ${w+8}-22 ${w-4} 21 ${w+8} 22L0-14Z`,theme.roof,'stroke="#465954" stroke-width="1.3"')+
    stroke(`M${-w-5}-24 0-43 ${w+5}-24M-4-35l-13 13m23-13 13 13`,theme.accent,1.3)+
    path('M-7 6V-11q7-6 14 0V6L0 10Z','#4c675c')+
    stroke(`M${-w+6}-10h7m-7 4h7M${w-13}-10h7`,theme.accent,1.3);
  if(era<7)return base+(level>=3?group(-w-10,0,.8,shoreLamp(era,level))+group(w+10,0,.8,shoreLamp(era,level)):'');
  return ellipse(1,4,w+8,9,'#305f4e27')+path(`M${-w-4} 1 0-12 ${w+4} 1 0 14Z`,'#b2b2a3')+
    path(`M${-w} 0V-34H${w}V0L0 11Z`,theme.wall,'stroke="#6c6755" stroke-width="1"')+
    path(`M${-w-3}-34H${w+3}v5H${-w-3}Z`,theme.roof)+
    [-16,-5,7,18].map(x=>path(`M${x}-24h6v8h-6Z`,'#b4d3ce','stroke="#775d4c" stroke-width=".7"')).join('')+
    path('M-6 7V-8H6V7L0 10Z','#4d6a6c')+stroke(`M${-w}-10h48m-48-19h48m-44 9h5m11 0h5m11 0h5`,'#e4b391',.8)+
    group(-w-8,2,.8,shoreLamp(era,level));
}

function developedHarbor(era,level) {
  if(level<1)return '';
  const theme=eraThemes[era],wood=era<2,wide=level>=2?1.2:1;
  let quay=group(0,0,wide,pier());
  if(!wood)quay+=path('M-39-10 19 19 38 9 34 17 18 25-42-5Z','#b0aa8b','stroke="#737c67" stroke-width=".8"')+
    stroke('M-29-5-26 3M-13 3l2 8m14-1 2 9m16-6v9','#d6cfaa',1.1);
  if(level>=2)quay+=group(-33,-9,.7,shoreLamp(era,level))+group(35,9,.7,shoreLamp(era,level))+
    path('M-15-18v-27m0 1 16 5-16 5Z',theme.accent,'stroke="#927a4d" stroke-width=".8"');
  if(level>=3)quay+=path('M-17-3h12v12h-12ZM-2 4h12v12H-2Z','#b28b55','stroke="#806341" stroke-width="1"')+
    stroke('M-17-3-5 9m-12 0 12-12M-2 4l12 12m-12 0L10 4','#d8b97b',1);
  return quay;
}

function tradeVessel(era,level) {
  if(level<2)return '';
  const hull=boat();
  if(era===7)return hull+path('M-9-6h22v-12H-9Z','#e8d7af','stroke="#806749" stroke-width=".8"')+
    path('M-3-18v-13H3v13Z','#6c7975')+path('M-4-32H4v4H-4Z','#465e61')+
    [-6,2,10].map(x=>circle(x,-11,1.6,'#577f89')).join('');
  return hull+stroke('M0-7v-45','#876740',2.3)+path('M2-48Q24-30 3-13Z','#f8df9e','stroke="#ba985d" stroke-width="1"')+
    stroke('M4-37q8 4 12 3M4-27q6 2 10 0','#d4b475',1.1)+
    (level>=3?path('M-2-45Q-21-28-3-16Z','#e7bf7a','stroke="#a58a56" stroke-width=".8"'):'');
}

function growthScenery(layout,era,level) {
  if(level<1)return '';
  const {size,originX:cx,centerY:cy}=layout,rx=34*size+34,ry=17*size+23;
  const harbor=group(cx+rx*.56,cy+ry*.82+34,.77,developedHarbor(era,level),'v9-shore-harbor');
  const pavilion=group(cx-rx*.78-18,cy+ry*.73+26,.69,shorePavilion(era,level),'v9-shore-settlement');
  const vessel=group(cx+rx*.85+32,cy+ry*.72+36,.7,tradeVessel(era,level),'v9-shore-trade-vessel');
  const civicLights=level>=3?group(cx-rx*.4,cy+ry*.86+36,.65,shoreLamp(era,level))+group(cx+rx*.2,cy+ry*.98+26,.65,shoreLamp(era,level)):'';
  return `<g class="v9-world-development" data-development="${level}" data-era="${era}">${harbor}${pavilion}${vessel}${civicLights}</g>`;
}

/** Background, distant islands, shoreline, and land depth; place before tile groups. */
export function worldUnderlay(layout, { era = 0, development = 0, prefix = 'world', identity = null } = {}) {
  const stage=appearance(era,development);
  const p=safePrefix(prefix), {size, originX:cx, centerY:cy, width, height}=layout;
  const rx=34*size+34, ry=17*size+23;
  const shape=silhouette(cx,cy,rx,ry);
  const outer=silhouette(cx,cy+9,rx+18,ry+10);
  const islets = [
    [cx-rx*.76,cy-ry*.68,.88,0], [cx+rx*.76,cy-ry*.65,.88,1],
    [cx-rx*.86,cy+ry*.63,.7,1], [cx+rx*.85,cy+ry*.69,.65,0]
  ].map(args=>islet(...args)).join('');
  const frontLeft = [0,.13,.29,.46,.61,.76,.9].map((t,i)=> {
    const x=cx-rx+rx*t, y=cy+ry*t;
    return path(`M${number(x+6)} ${number(y+6)}l${12+i%3*3} 8-2 13-${13+i%3*3}-8Z`,['#baa36b','#988954','#c2ac72'][i%3]);
  }).join('');
  const frontRight = [.1,.24,.41,.57,.74,.9].map((t,i)=> {
    const x=cx+rx-rx*t, y=cy+ry*t;
    return path(`M${number(x-8)} ${number(y+8)}l-17 9 2 12 16-9Z`,['#958453','#b0a06c','#8a7c51'][i%3]);
  }).join('');
  const ripples=[
    [cx-rx-51,cy-7,48,9],[cx+rx+35,cy+37,35,7],
    [cx-rx*.48,cy+ry+31,52,9],[cx+rx*.53,cy+ry+20,41,8]
  ].map(([x,y,w,h],i)=>`<g class="ambient-ripple ripple-${i%3}">${ellipse(x,y,w,h,'none',`stroke="#d9ead2" stroke-width="1.3" opacity=".42"`)}${ellipse(x,y,w+11,h+4,'none',`stroke="#d9ead2" stroke-width=".8" opacity=".19"`)}</g>`).join('');
  return `<g class="world-underlay" data-era="${stage.era}" data-development="${stage.level}" pointer-events="none" aria-hidden="true">
    <rect x="-800" y="-600" width="${width+1600}" height="${height+1200}" fill="url(#${p}-water)"/>
    <rect x="-800" y="-600" width="${width+1600}" height="${height+1200}" fill="url(#${p}-deep)"/>
    <rect x="-800" y="-600" width="${width+1600}" height="${height+1200}" fill="url(#${p}-current)"/>
    ${ellipse(cx-170,cy-160,350,200,`url(#${p}-glow)`)}
    ${ripples}${islets}
    ${path(outer,'#347c7047')}
    ${path(silhouette(cx,cy+22,rx+6,ry+4),'#205a5c29')}
    ${path(silhouette(cx,cy+15,rx+7,ry+2),'none',`stroke="#c9e4bc" stroke-width="8" opacity=".33"`)}
    ${path(shape,`url(#${p}-cliff)`,`transform="translate(0 21)"`)}
    ${path(`M${cx-rx} ${cy}L${cx} ${cy+ry} ${cx+rx} ${cy}v19L${cx} ${cy+ry+23} ${cx-rx} ${cy+19}Z`,`url(#${p}-cliff)`)}
    ${frontLeft}${frontRight}
    ${path(shape,`url(#${p}-sand)`,`stroke="#fff0c5" stroke-width="2.8" stroke-linejoin="round"`)}
    ${path(silhouette(cx,cy-2,rx-12,ry-8),`url(#${p}-grass)`)}
    ${stroke(`M${cx-rx+20} ${cy+4}L${cx-6} ${cy+ry-8}Q${cx} ${cy+ry-4} ${cx+7} ${cy+ry-8}L${cx+rx-21} ${cy+4}`,'#cfda8f',2.2,'opacity=".8"')}
    ${group(cx-rx-5,cy+13,.64,reeds())}${group(cx+rx-4,cy+14,.68,reeds())}
    ${stage.level===0?group(cx+rx*.41,cy+ry*.7+25,.76,pier()):''}
    ${group(cx+rx*.59,cy+ry*.78+28,.58,boat(),'shore-boat')}
    ${group(cx-rx*.18,cy+ry*.92+12,.65,rock())}${group(cx+rx*.05,cy+ry+13,.6,rock(1))}
    ${identity?villageUnderlayScenery(layout,identity):''}
  </g>`;
}

/** Ground at the tile's local origin. No animations or filters per cell. */
export function terrainTile(x, y, {occupied = false, buildingKind = '', showGrid = false, identity = null} = {}) {
  const h=hash(x,y,11);
  // A slow color field makes neighboring plots blend instead of a checkerboard.
  const wash=Math.sin(x*.29+y*.23)+Math.cos(x*.17-y*.31)*.55;
  const ground = identity?.id !== 'base' && /^#[0-9a-f]{6}$/i.test(identity?.palette?.grass || '') ? [1,3,5].map(offset=>parseInt(identity.palette.grass.slice(offset,offset+2),16)) : [158,194,111];
  const color=`rgb(${Math.round(ground[0]+wash*3)},${Math.round(ground[1]+wash*2)},${Math.round(ground[2]+wash*2)})`;
  let detail='';
  if(occupied && !['tree','pink-tree','flower','pond','farm','cotton','path','flag','lantern'].includes(buildingKind)) {
    detail=path('M-23-1-2-12 25 1 2 13Z','#d3c591','opacity=".88"') + stroke('M-16 1-3 8M8-5 16-1','#efe3b5',1.35,'opacity=".8"');
  } else if(!occupied) {
    // Only a few empty cells carry low ambient plants; all vanish when built on.
    if(h%31===3){
      detail=`<g class="ambient-shrub">`+ellipse(0,3,18,5,'#749c4b35')+
        path('M-12 2Q-17-2-10-4Q-8-8-2-6Q5-9 9-4Q17-5 16 1Q10 5-1 4Q-9 7-12 2Z','#678f48')+
        path('M-12-1Q-9-5-5-3Q-2-8 3-4Q9-8 12-2Q14 1 7 2Q2 5-2 1Q-9 3-12-1Z','#86aa59')+
        ellipse(-4,-3,3.4,1.7,'#b8ce81')+ellipse(7,-2,3,1.5,'#a1bf70')+
        stroke('M-9 2-13 5M6 3 9 5','#708f47',1)+`</g>`;
    } else if(h%17===5){
      const flowerColors=h%2?['#f7e8bc','#e4b591','#eed69b']:['#efe2aa','#f7f0d5','#d5c787'];
      detail=`<g class="ambient-flower-patch">`+path('M-17 2Q-12-6-2-4Q4-7 13-1Q18 4 6 7Q-6 9-17 2Z','#8fac5838')+
        [[-10,0],[-3,-3],[5,0],[11,4],[-3,5]].map(([px,py],i)=>
          stroke(`M${px} ${py+3}l1-5`,'#789b51',.8)+
          ellipse(px-1,py+2,2.7,1.1,'#8aa957')+
          circle(px+1,py-2,1.8,flowerColors[i%3])+circle(px+1,py-2,.65,'#b89a50')
        ).join('')+`</g>`;
    } else if(h%19===7){
      detail=`<g class="ambient-pebbles">`+ellipse(0,3,13,3.5,'#81985f24')+
        path('M-10 0-7-3-2-2 0 1-5 3Z','#babd95')+path('M2 3 4 0 10 1 11 4 6 6Z','#aeb58d')+
        stroke('M-7-3-2-2M4 0 9 1','#dfe0b8',1.2)+ellipse(13,-1,2.2,1.3,'#c9cea2')+
        stroke('M-11 4-14 1M-12 4-12-1','#7b9b53',.7)+`</g>`;
    } else if(h%4===0){
      const px=(h%3-1)*10,py=(h%5)-2;
      detail=stroke(`M${px-2} ${py+2}q-1-4-3-4m5 4q0-5 2-6m-1 6 4-3`,'#779e54',.8,'opacity=".5"');
      if(h%8===0)detail+=stroke(`M${px+9} ${py+3}q0-3 2-4m-2 4-3-2`,'#90ad60',.65,'opacity=".45"');
    }
    if(h%13===0)detail+=path('M-20 1-14-2-9 1-14 3Z','#d7dea0','opacity=".2"');
  }
  return `<path class="tile-top" d="M0 -17 34 0 0 17 -34 0Z" fill="${color}" stroke="${showGrid?'#72954f':color}" stroke-width="${showGrid?'.65':'.2'}"/>` + `<g class="terrain-details" pointer-events="none">${detail}</g>`;
}

/** Foreground decoration never covers the buildable diamond. */
export function worldForeground(layout, {era = 0, development = 0, prefix = 'world', identity = null} = {}) {
  const stage=appearance(era,development);era=stage.era;
  const {size,originX:cx,centerY:cy}=layout,rx=34*size+34,ry=17*size+23;
  const autumn=era===4||era===6;
  const frontGroves=[
    [cx-rx*.86-20,cy+ry*.63-7,.65,pine(1)], [cx-rx*.86+17,cy+ry*.63-2,.6,oak(autumn?2:1)],
    [cx+rx*.85+16,cy+ry*.69-7,.6,pine()], [cx+rx*.85-17,cy+ry*.69-2,.56,oak(autumn?2:0)]
  ].map(([x,y,s,body])=>group(x,y,s,body,'shore-tree')).join('');
  const smallDetails=[
    [cx-rx+12,cy+37,.52,rock(1)], [cx+rx-5,cy+23,.43,rock()],
    [cx-rx*.13,cy+ry+5,.6,flowers()], [cx+rx*.17,cy+ry*.91+16,.52,reeds()]
  ].map(([x,y,s,body])=>group(x,y,s,body)).join('');
  const waterLife=group(cx-rx*.6,cy+ry*.94,.8,
    ellipse(0,1,16,4,'#e6f0cc36')+path('M-7 0Q0-9 8 0Q1 6-7 0Z','#608e62')+path('M0 0 6-3 3 3Z','#397867')+circle(1,-2,2,'#e9d8aa'))+
    group(cx+rx+30,cy-ry*.07,.55,
    ellipse(0,4,18,4,'#dcf0d14a')+path('M-8 0Q-4-5 3-2L7-5Q14-4 12 1L8 3Q0 8-8 0Z','#e6e6bd')+path('M12-1 18 0 12 2Z','#d8a35f')+circle(11,-2,.8,'#466653'));
  return `<g class="world-foreground" pointer-events="none" aria-hidden="true">${frontGroves}${smallDetails}${waterLife}${growthScenery(layout,stage.era,stage.level)}${identity?villageForegroundScenery(layout,identity):''}</g>`;
}
