/**
 * Presentation-only cutout walking for the existing transparent paintings.
 * We reuse their pixels, not newly drawn animation frames: stable upper body,
 * a gently bending robe and two independently stepping lower-body crops.
 * No image URL or joint geometry comes from a student's saved data.
 */
import {historicalPortraitInfo} from './historical-portraits.mjs';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number=value=>Number(value.toFixed(4));
const safeKey=value=>String(value).replace(/[^a-zA-Z0-9_-]/g,'-');

// The amount of visible lower leg differs with the existing clothing. These
// are crop/hinge choices for the game pictures, never historical body claims.
const TROUSERS=new Set(['kimgu','ahnchangho','yundongju','cit-garam','cit-heukson','cit-soldol','cit-bau','cit-mulgyeol','cit-deulsaem','cit-deundol','cit-buldol','cit-neoreun','cit-maru','cit-yeonhwa','cit-neoul']);
const SHORT_ROBES=new Set(['ugeo','jinheung','gwanggaeto','jangbogo','daejoyeong','ganggamchan','choimuseon','jangyeongsil','yisunshin']);
const FULL_SKIRTS=new Set(['seondeok','saimdang','yugwansun']);

/** Small, allowlisted silhouette groups avoid cutting a long skirt at its hip. */
export function walkingSilhouette(character){
  if(!historicalPortraitInfo(character))return null;
  const id=character.id;
  if(TROUSERS.has(id))return {kind:'trousers',hemStart:-46,legTop:-40,legSwing:1,hemSway:.4};
  if(SHORT_ROBES.has(id))return {kind:'short-robe',hemStart:-36,legTop:-22,legSwing:.8,hemSway:.65};
  if(FULL_SKIRTS.has(id))return {kind:'full-skirt',hemStart:-33,legTop:-7,legSwing:.65,hemSway:1};
  return {kind:'long-robe',hemStart:-34,legTop:-12,legSwing:.8,hemSway:.85};
}

/**
 * The original feet anchor and 64 x 96 body box are retained. The upper image
 * is drawn last over the hidden hinges. Four overlapping strips keep the hem
 * continuous instead of rotating a hard rectangular slice at the waist.
 */
export function historicalWalkingBodyGlyph(character){
  const info=historicalPortraitInfo(character),silhouette=walkingSilhouette(character);
  if(!info||!silhouette)return '';
  const {x,y,width,height}=info.bodyBox;
  const scale=height/96,at=value=>number(value*scale),left=x,right=x+width;
  const hemStart=at(silhouette.hemStart),legTop=at(silhouette.legTop);
  const prefix='walk-cut-'+safeKey(character.id),overlap=at(.7);
  const image=`<image href="${esc(info.asset)}" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="xMidYMax meet" aria-hidden="true"/>`;
  const clip=(name,shape)=>`<clipPath id="${prefix}-${name}" clipPathUnits="userSpaceOnUse">${shape}</clipPath>`;
  // A stationary outer margin preserves held tools and a cape outside the
  // leg crops. The hips/feet are the only parts removed from that base image.
  const legEdge=at(silhouette.kind==='trousers'?20:24),bottom=at(3);
  const upperPath=`M${left-2} ${y-2}H${right+2}V${hemStart+overlap}H${left-2}Z`;
  const sidePath=`M${left-2} ${hemStart}H${-legEdge}V${bottom}H${left-2}ZM${legEdge} ${hemStart}H${right+2}V${bottom}H${legEdge}Z`;
  const legClips=clip('left',`<rect x="${-legEdge}" y="${legTop-overlap}" width="${legEdge+.15}" height="${bottom-legTop+overlap}"/>`)+clip('right',`<rect x="-.15" y="${legTop-overlap}" width="${legEdge+.15}" height="${bottom-legTop+overlap}"/>`);
  const bands=Array.from({length:4},(_,index)=>{
    const top=hemStart+(legTop-hemStart)*index/4,bandHeight=(legTop-hemStart)/4;
    return {name:'hem-'+index,top:top-overlap,height:bandHeight+overlap*2,weight:(index+1)/4};
  });
  const bandClips=bands.map(band=>clip(band.name,`<rect x="${-legEdge}" y="${number(band.top)}" width="${legEdge*2}" height="${number(band.height)}"/>`)).join('');
  const clippedImage=(name,className,style='')=>`<g class="${className}"${style?` style="${style}"`:''}><g clip-path="url(#${prefix}-${name})">${image}</g></g>`;
  return `<g class="historical-character-body historical-walking-body" data-character-id="${esc(character.id)}" data-reference-type="${esc(info.referenceType)}" data-walking-silhouette="${silhouette.kind}" style="--raster-leg-swing:${silhouette.legSwing};--raster-hem-sway:${silhouette.hemSway};--raster-hip:${legTop}px"><defs>${clip('upper',`<path d="${upperPath}"/>`)}${clip('sides',`<path d="${sidePath}"/>`)}${legClips}${bandClips}</defs>${clippedImage('sides','walking-raster-sides')}${clippedImage('left','walking-raster-leg walking-raster-left')}${clippedImage('right','walking-raster-leg walking-raster-right')}${bands.map(band=>clippedImage(band.name,'walking-raster-hem',`--hem-weight:${band.weight};--hem-hinge:${number(band.top)}px`)).join('')}${clippedImage('upper','walking-raster-upper')}</g>`;
}

/** Pure samples are also useful when checking paused feet in a local review. */
export function walkingPose(phase=0){
  const wave=Math.sin(phase),clean=value=>Math.abs(value)<1e-8?0:number(value);
  return {
    left:{x:clean(wave*1.65),y:clean(-Math.max(0,wave)*1.8),angle:clean(-wave*5.5)},
    right:{x:clean(-wave*1.65),y:clean(-Math.max(0,-wave)*1.8),angle:clean(wave*5.5)},
    hem:clean(wave),body:{x:clean(-wave*.13),y:clean(-Math.abs(wave)*.42),angle:clean(-wave*.18)},
  };
}

/**
 * A cadence spans an entire uninterrupted walk, not each tile. A whole number
 * of cycles returns both feet to neutral before resting. The distance-based
 * phase keeps a slow citizen's stride shorter in time rather than sliding at
 * the same fixed cadence as a faster one.
 */
export function walkingFrames(timeline){
  if(!timeline||!Number.isFinite(timeline.duration)||timeline.duration<=0)return [];
  const frames=new Map(),sample=(time,phase=0)=>frames.set(number(time/timeline.duration*100),walkingPose(phase));
  for(let index=0;index<timeline.segments.length;index++){
    const segment=timeline.segments[index];
    if(segment.kind!=='walk'){
      sample(segment.start);sample(segment.end);continue;
    }
    const run=[segment];
    while(index+1<timeline.segments.length&&timeline.segments[index+1].kind==='walk')run.push(timeline.segments[++index]);
    const first=run[0],last=run.at(-1),distance=last.toDistance-first.fromDistance;
    if(distance<=0){sample(first.start);sample(last.end);continue;}
    const cycles=Math.max(1,Math.round(distance/10.5));
    // Quarter-cycle poses contain both contact poses and each lifted foot.
    // Place them over the whole run so tile boundaries do not restart a gait.
    // CSS interpolates between these small keyframes on classroom devices.
    const phases=new Set(Array.from({length:cycles*4+1},(_,step)=>step/(cycles*4)));
    for(const part of run){
      phases.add((part.fromDistance-first.fromDistance)/distance);
      phases.add((part.toDistance-first.fromDistance)/distance);
    }
    for(const phase of phases){
      const traveled=first.fromDistance+phase*distance;
      const part=run.find(part=>traveled<=part.toDistance+.000001)||last;
      const progress=(traveled-part.fromDistance)/(part.toDistance-part.fromDistance);
      sample(part.start+(part.end-part.start)*progress,phase*cycles*Math.PI*2);
    }
  }
  return [...frames].sort((a,b)=>a[0]-b[0]).map(([at,pose])=>({at,...pose}));
}

/** Add after the original walkStyle; the body/limb names deliberately override it. */
export function rasterWalkStyle(timeline,key,{raster=true}={}){
  const frames=walkingFrames(timeline),prefix=safeKey(key);
  if(!frames.length)return '';
  const keyframes=(suffix,css)=>`@keyframes ${prefix}-${suffix}{${frames.map(frame=>`${frame.at}%{${css(frame)}}`).join('')}}`;
  const leg=side=>frame=>`transform:translate(${frame[side].x}px,${frame[side].y}px) rotate(calc(${frame[side].angle}deg * var(--raster-leg-swing,1)))`;
  const rasterFrames=raster?keyframes('raster-left',leg('left'))+keyframes('raster-right',leg('right'))+
    keyframes('raster-hem',frame=>`transform:translateX(calc(${number(frame.hem*.55)}px * var(--hem-weight,1) * var(--raster-hem-sway,1))) skewX(calc(${number(frame.hem*1.1)}deg * var(--hem-weight,1) * var(--raster-hem-sway,1)))`):'';
  return rasterFrames+
    keyframes('body',frame=>`transform:translate(${frame.body.x}px,${frame.body.y}px) rotate(${frame.body.angle}deg)`)+
    keyframes('limb',frame=>`transform:rotate(calc(${number(frame.hem*5.5)}deg * var(--limb-swing,1)))`)+
    keyframes('shadow',frame=>`opacity:${number(.91-Math.abs(frame.hem)*.035)};transform:scaleX(${number(1-Math.abs(frame.hem)*.025)})`);
}
