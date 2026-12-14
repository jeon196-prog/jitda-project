import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import DATA from '../public/game/game-data.mjs';
import {historicalPortraitInfo} from '../public/game/historical-portraits.mjs';
import {historicalWalkingBodyGlyph,walkingSilhouette,walkingPose,walkingFrames,rasterWalkStyle} from '../public/game/walking-art.mjs';

const timeline={duration:12,length:80,segments:[
  {kind:'idle',start:0,end:1,fromDistance:0,toDistance:0,face:1},
  {kind:'walk',start:1,end:3,fromDistance:0,toDistance:20,face:1},
  {kind:'walk',start:3,end:5,fromDistance:20,toDistance:40,face:1},
  {kind:'idle',start:5,end:7,fromDistance:40,toDistance:40,face:1},
  {kind:'walk',start:7,end:11,fromDistance:40,toDistance:80,face:-1},
  {kind:'idle',start:11,end:12,fromDistance:80,toDistance:80,face:-1},
]};

test('all 48 existing paintings use safe original pixels and keep their feet anchor',()=>{
  for(const character of DATA.characters){
    const before=structuredClone(character),info=historicalPortraitInfo(character),html=historicalWalkingBodyGlyph(character);
    assert.ok(info,character.id);assert.ok(walkingSilhouette(character));
    assert.match(html,/historical-character-body historical-walking-body/);
    assert.ok(html.includes(`href="${info.asset}"`),character.id);
    assert.equal(new Set([...html.matchAll(/href="([^"]+)"/g)].map(match=>match[1])).size,1);
    assert.match(html,/x="-32" y="-96" width="64" height="96"/);
    assert.match(html,/walking-raster-left/);assert.match(html,/walking-raster-right/);
    assert.equal((html.match(/class="walking-raster-hem"/g)||[]).length,4);
    assert.doesNotMatch(html,/NaN|Infinity|undefined|data:image|<script|onload=/);
    assert.deepEqual(character,before);
  }
  assert.equal(historicalWalkingBodyGlyph({id:'untrusted',asset:'https://example.invalid/person.png'}),'');
  assert.equal(walkingSilhouette({id:'untrusted'}),null);
});

test('skirts, short armor and trousers use different crop heights without changing historical faces',()=>{
  assert.equal(walkingSilhouette({id:'sejong'}).kind,'long-robe');
  assert.equal(walkingSilhouette({id:'yugwansun'}).kind,'full-skirt');
  assert.equal(walkingSilhouette({id:'yisunshin'}).kind,'short-robe');
  assert.equal(walkingSilhouette({id:'kimgu'}).kind,'trousers');
  assert.ok(walkingSilhouette({id:'kimgu'}).legTop<walkingSilhouette({id:'sejong'}).legTop);
  const html=historicalWalkingBodyGlyph({id:'sejong'});
  assert.match(html,/walking-raster-upper/);
  assert.doesNotMatch(html,/avatar-face|<circle|<ellipse/,'no replacement face or fabricated footwear is drawn');
});

test('one foot stays planted while the other lifts, and resting has a neutral pose',()=>{
  const first=walkingPose(Math.PI/2),second=walkingPose(Math.PI*1.5),rest=walkingPose();
  assert.ok(first.left.y<0);assert.equal(first.right.y,0);
  assert.ok(second.right.y<0);assert.equal(second.left.y,0);
  assert.equal(first.left.x,-first.right.x);assert.equal(second.left.x,-second.right.x);
  assert.deepEqual(rest.left,{x:0,y:0,angle:0});assert.deepEqual(rest.right,rest.left);
  assert.ok(Math.abs(first.body.y)<.5,'upper body does not jump off the ground');
});

test('walk samples are deterministic and neutral throughout actual route rests',()=>{
  const before=structuredClone(timeline),frames=walkingFrames(timeline);
  assert.deepEqual(frames,walkingFrames(timeline));assert.deepEqual(timeline,before);
  for(const time of [0,1,5,7,11,12]){
    const at=Number((time/12*100).toFixed(4)),frame=frames.find(frame=>frame.at===at);
    assert.ok(frame,`sample at ${time}`);assert.deepEqual(frame.left,{x:0,y:0,angle:0});assert.deepEqual(frame.right,frame.left);
  }
  assert.ok(frames.some(frame=>frame.left.y<0));assert.ok(frames.some(frame=>frame.right.y<0));
  assert.ok(frames.every((frame,index)=>!index||frame.at>frames[index-1].at));
  assert.deepEqual(walkingFrames({duration:0,segments:[]}),[]);
  const css=rasterWalkStyle(timeline,'safe-clock');
  for(const suffix of ['raster-left','raster-right','raster-hem','body','limb','shadow'])assert.ok(css.includes(`@keyframes safe-clock-${suffix}`));
  assert.doesNotMatch(css,/NaN|Infinity|requestAnimationFrame|setInterval/);
  const svgOnly=rasterWalkStyle(timeline,'svg-clock',{raster:false});
  assert.equal((svgOnly.match(/@keyframes/g)||[]).length,3);
  assert.doesNotMatch(svgOnly,/raster-left|raster-right|raster-hem/);
  assert.ok(frames.length<=40,'quarter samples retain contact/lift poses without an eight-sample loop');
});

test('cutout walking pauses with hover, keyboard focus, build grid, settings and reduced motion',()=>{
  const css=readFileSync(new URL('../public/game/walking-art.css',import.meta.url),'utf8');
  for(const selector of ['.crowd-person:hover','.crowd-person:focus','.crowd-paused','.show-grid','.village-motion.paused'])assert.ok(css.includes(selector));
  assert.match(css,/prefers-reduced-motion:reduce[\s\S]*animation:none!important; transform:none!important/);
  assert.match(css,/var\(--walk-duration,18s\)[\s\S]*var\(--walk-delay,0s\)/);
});
