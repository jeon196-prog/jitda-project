import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {photoFaceCropRect, maskPhotoFaceRGBA, inspectPhotoFaceImage, photoFaceEditorHTML} from '../public/game/photo-face-editor.mjs';
import {createPhotoFace} from '../public/game/photo-face.mjs';

const pngHeader = (width, height) => {
  const bytes = new Uint8Array(33), view = new DataView(bytes.buffer);
  bytes.set([137,80,78,71,13,10,26,10]); view.setUint32(8,13); bytes.set([73,72,68,82],12);
  view.setUint32(16,width); view.setUint32(20,height); return bytes;
};
const webpHeader = (width, height) => {
  const bytes = new Uint8Array(30), view = new DataView(bytes.buffer);
  bytes.set([82,73,70,70]);view.setUint32(4,22,true);bytes.set([87,69,66,80,86,80,56,88],8);view.setUint32(16,10,true);
  for(let c=0;c<3;c++){bytes[24+c]=((width-1) >>> (8*c))&255;bytes[27+c]=((height-1) >>> (8*c))&255;}
  return bytes;
};
test('face crop preserves 30:37 aspect and covers both landscape and portrait sources', () => {
  const landscape=photoFaceCropRect({width:1200,height:800});
  assert.equal(landscape.height,800);assert.equal(landscape.width/landscape.height,30/37);
  assert.equal(landscape.x,(1200-landscape.width)/2);assert.equal(landscape.y,0);
  const portrait=photoFaceCropRect({width:600,height:1200});
  assert.equal(portrait.width,600);assert.equal(portrait.height,740);assert.equal(portrait.x,0);assert.equal(portrait.y,230);
});
test('zoom and pan remain inside rotated source at every quarter turn', () => {
  for(const rotation of [-90,0,90,180,270,360,450])for(const zoom of [1,1.5,3,5,999])for(const offsetX of [-2,-1,0,1,2])for(const offsetY of [-2,0,2]){
    const crop=photoFaceCropRect({width:700,height:1100,rotation,zoom,offsetX,offsetY});
    assert.ok(crop.x>=0&&crop.y>=0);assert.ok(crop.x+crop.width<=crop.sourceWidth+1e-8);assert.ok(crop.y+crop.height<=crop.sourceHeight+1e-8);
    assert.ok(Math.abs(crop.width/crop.height-30/37)<1e-10);assert.ok(crop.rotation>=0&&crop.rotation<360);
  }
  const centered=photoFaceCropRect({width:700,height:1100,zoom:2});
  const right=photoFaceCropRect({width:700,height:1100,zoom:2,offsetX:1,offsetY:1});
  assert.equal(right.x+right.width,700);assert.equal(right.y+right.height,1100);assert.ok(right.x>centered.x);
});
test('crop helper rejects invalid geometry and normalizes untrusted slider values', () => {
  for(const value of [{},{width:0,height:2},{width:2,height:NaN},{width:2,height:3,rotation:45}])assert.throws(()=>photoFaceCropRect(value),TypeError);
  assert.deepEqual(photoFaceCropRect({width:100,height:100,zoom:'broken',offsetX:Infinity,offsetY:NaN}),photoFaceCropRect({width:100,height:100}));
});
test('only selected oval pixels reach the face filter; masked corners cannot carry photo content', () => {
  const first=new Uint8ClampedArray(64*64*4),second=new Uint8ClampedArray(64*64*4);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const offset=(y*64+x)*4;
    first.set([210,160,120,255],offset);second.set([210,160,120,255],offset);
    if((x<7||x>56)&&(y<7||y>56))second.set([20,100,240,255],offset);
  }
  const original=first.slice(),masked=maskPhotoFaceRGBA(first);
  assert.deepEqual(masked.slice(0,4),Uint8ClampedArray.of(0,0,0,0));
  assert.deepEqual(masked.slice((32*64+32)*4,(32*64+32)*4+4),Uint8ClampedArray.of(210,160,120,255));
  assert.deepEqual(first,original);assert.notEqual(masked,first);
  assert.ok(masked.some((value,index)=>index%4===3&&value>0&&value<255),'oval edge uses subpixel coverage');
  assert.deepEqual(createPhotoFace(masked),createPhotoFace(maskPhotoFaceRGBA(second)));
  for(const value of [null,[],new Uint8Array(64),new Uint16Array(64*64*4)])assert.throws(()=>maskPhotoFaceRGBA(value),TypeError);
});
test('photo header validation reads PNG JPEG and WebP without decoding or network access', () => {
  assert.deepEqual(inspectPhotoFaceImage(pngHeader(640,800),'image/png'),{width:640,height:800,mime:'image/png'});
  assert.deepEqual(inspectPhotoFaceImage(webpHeader(1024,768),'image/webp'),{width:1024,height:768,mime:'image/webp'});
  const jpeg=Uint8Array.of(255,216,255,224,0,4,0,0,255,192,0,8,8,3,32,2,128,1);
  assert.deepEqual(inspectPhotoFaceImage(jpeg,'image/jpeg'),{width:640,height:800,mime:'image/jpeg'});
  for(const [bytes,mime] of [[pngHeader(9000,9000),'image/png'],[pngHeader(0,600),'image/png'],[pngHeader(600,600),'image/jpeg'],[pngHeader(600,600),'image/svg+xml'],[new Uint8Array(12*1024*1024+1),'image/png'],[Uint8Array.of(255,216,255,192,255,255),'image/jpeg']])assert.throws(()=>inspectPhotoFaceImage(bytes,mime));
  const animated=webpHeader(800,800);animated[20]=2;assert.throws(()=>inspectPhotoFaceImage(animated,'image/webp'),/정지된/);
});
test('editor uses local actions, constrained file types and explicit face-only save', () => {
  const html=photoFaceEditorHTML();
  assert.match(html,/id="photo-face-crop" width="256" height="316"/);assert.match(html,/id="photo-face-save"[^>]*disabled/);
  assert.match(html,/accept="image\/jpeg,image\/png,image\/webp"/);assert.match(html,/같은 학급 친구와 선생님/);
  assert.match(html,/눈을 가로선에, 입을 아래 표시에/);assert.doesNotMatch(html,/data-action=|<form|https?:\/\//);
  const source=readFileSync(new URL('../public/game/photo-face-editor.mjs',import.meta.url),'utf8');
  assert.doesNotMatch(source,/\bfetch\s*\(|XMLHttpRequest|localStorage|sessionStorage|file\.name/);
  assert.match(source,/URL\.revokeObjectURL/);assert.match(source,/ticket !== generation/);assert.match(source,/root\.isConnected/);
});
