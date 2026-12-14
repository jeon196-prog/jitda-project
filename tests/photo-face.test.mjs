import test from 'node:test';
import assert from 'node:assert/strict';
import { inflateSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { PHOTO_FACE_SIZE, validatePhotoFace, clonePhotoFace, photoFacePngDataUrl, createPhotoFace } from '../public/game/photo-face.mjs';

const fixture = () => ({ version: 1, width: 64, height: 64,
  palette: ['#000000', '#e4aa83', '#ffffff'],
  pixels: Buffer.from(Uint8Array.from({ length: 4096 }, (_, i) => i % 3)).toString('base64') });
function rgbaFixture() {
  return Uint8ClampedArray.from({ length: 4096 * 4 }, (_, i) => {
    const pixel = Math.floor(i / 4), channel = i % 4;
    return channel === 3 ? 255 : channel === 0 ? 70 + (pixel % 64) * 2 : channel === 1 ? 40 + Math.floor(pixel / 64) * 3 : 150;
  });
}
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function pngChunks(url) {
  assert.ok(url.startsWith('data:image/png;base64,'));
  const png = Buffer.from(url.slice('data:image/png;base64,'.length), 'base64');
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  const chunks = [];
  for (let i = 8; i < png.length;) {
    const size = png.readUInt32BE(i), body = png.subarray(i + 4, i + 8 + size);
    assert.equal(crc32(body), png.readUInt32BE(i + 8 + size), 'each PNG chunk CRC is valid');
    chunks.push({ type: body.subarray(0, 4).toString('ascii'), bytes: body.subarray(4) });
    i += 12 + size;
    assert.ok(i <= png.length);
  }
  return chunks;
}

test('face wire format has exact small fields and is deep cloned', () => {
  assert.equal(PHOTO_FACE_SIZE, 64);
  const face = fixture(), clone = clonePhotoFace(face);
  assert.equal(validatePhotoFace(face), true);
  assert.deepEqual(clone, face);
  assert.notEqual(clone, face);
  assert.notEqual(clone.palette, face.palette);
  clone.palette[0] = '#ffffff';
  assert.equal(face.palette[0], '#000000');
});
test('strict input rejects remote content, dimensions, unbounded palettes and noncanonical base64', () => {
  const invalid = [null, [], 'https://example.com/face.png', { ...fixture(), src: 'https://example.com' },
    { ...fixture(), url: 'data:image/svg+xml,<svg onload="alert(1)"></svg>' },
    { ...fixture(), width: 65 }, { ...fixture(), height: '64' }, { ...fixture(), version: 2 },
    { ...fixture(), palette: [] }, { ...fixture(), palette: Array(65).fill('#000000') },
    { ...fixture(), palette: ['#FFFFFF'] }, { ...fixture(), palette: ['#fff'] },
    { ...fixture(), palette: ['url(javascript:alert(1))'] }, { ...fixture(), palette: [0] },
    { ...fixture(), pixels: fixture().pixels + '\n' }, { ...fixture(), pixels: fixture().pixels.slice(0, -2) },
    { ...fixture(), pixels: fixture().pixels.replace(/=$/, '_') },
    { ...fixture(), pixels: Buffer.alloc(4096, 3).toString('base64') },
    { ...fixture(), pixels: Buffer.alloc(4095).toString('base64') },
    { ...fixture(), pixels: Buffer.alloc(4097).toString('base64') },
  ];
  const noncanonical = fixture();
  noncanonical.pixels = noncanonical.pixels.slice(0, -3) + 'B==';
  invalid.push(noncanonical);
  const inherited = Object.create(fixture());
  invalid.push(inherited);
  const symbol = fixture(); symbol[Symbol('metadata')] = 'hidden'; invalid.push(symbol);
  const hidden = fixture(); Object.defineProperty(hidden, 'filename', { value: 'student.jpg' }); invalid.push(hidden);
  const getter = fixture(); Object.defineProperty(getter, 'pixels', { enumerable: true, get() { throw Error('must not run'); } }); invalid.push(getter);
  const hole = fixture(); hole.palette = new Array(1); invalid.push(hole);
  const paletteMetadata = fixture(); paletteMetadata.palette.filename = 'photo.jpg'; invalid.push(paletteMetadata);
  for (const value of invalid) {
    assert.equal(validatePhotoFace(value), false);
    assert.equal(clonePhotoFace(value), null);
    assert.equal(photoFacePngDataUrl(value), null);
  }
});
test('indexed PNG has valid chunks, exact palette and lossless scanline indices', () => {
  const face = fixture();
  const before = structuredClone(face);
  const first = photoFacePngDataUrl(face), chunks = pngChunks(first);
  assert.deepEqual(chunks.map(chunk => chunk.type), ['IHDR', 'PLTE', 'IDAT', 'IEND']);
  assert.equal(chunks[0].bytes.readUInt32BE(0), 64);
  assert.equal(chunks[0].bytes.readUInt32BE(4), 64);
  assert.deepEqual([...chunks[0].bytes.subarray(8)], [8, 3, 0, 0, 0]);
  assert.deepEqual([...chunks[1].bytes], [0, 0, 0, 228, 170, 131, 255, 255, 255]);
  const inflated = inflateSync(chunks[2].bytes), expected = Buffer.from(face.pixels, 'base64');
  assert.equal(inflated.length, 4160);
  for (let y = 0; y < 64; y++) {
    assert.equal(inflated[y * 65], 0);
    assert.deepEqual(inflated.subarray(y * 65 + 1, (y + 1) * 65), expected.subarray(y * 64, (y + 1) * 64));
  }
  assert.equal(first, photoFacePngDataUrl(structuredClone(face)));
  assert.deepEqual(face, before);
  assert.equal(chunks[3].bytes.length, 0);
});
test('cache keys include palette and continue returning deterministic output after bounded churn', () => {
  const original = fixture(), first = photoFacePngDataUrl(original);
  for (let i = 0; i < 40; i++) {
    const face = fixture(); face.palette[0] = '#' + i.toString(16).padStart(6, '0');
    const url = photoFacePngDataUrl(face);
    if (i > 0) assert.notEqual(url, first);
  }
  assert.equal(photoFacePngDataUrl(original), first);
});
test('all three photo filters are deterministic bounded images with distinct rendering and no input mutation', () => {
  const rgba = rgbaFixture(), original = rgba.slice(), styles = ['soft', 'ink', 'warm'];
  const images = styles.map(style => createPhotoFace(rgba, { style }));
  for (let i = 0; i < images.length; i++) {
    const image = images[i];
    assert.equal(validatePhotoFace(image), true);
    assert.ok(image.palette.length >= 1 && image.palette.length <= 64);
    assert.ok(Buffer.byteLength(JSON.stringify(image)) < 6400, 'saved face stays near six KiB');
    assert.deepEqual(createPhotoFace(rgba, { style: styles[i] }), image);
    pngChunks(photoFacePngDataUrl(image));
  }
  assert.notDeepEqual(images[0], images[1]); assert.notDeepEqual(images[0], images[2]);
  assert.deepEqual(rgba, original);
  assert.deepEqual(createPhotoFace(new Uint8Array(rgba)), images[0]);
});
test('transparent source pixels are flattened and cannot expose hidden image data', () => {
  const first = new Uint8ClampedArray(4096 * 4), second = first.slice();
  for (let i = 0; i < 4096; i++) { first[i * 4] = 255; second[i * 4 + 2] = 255; }
  assert.deepEqual(createPhotoFace(first), createPhotoFace(second));
  assert.equal(createPhotoFace(first).palette.length, 1);
  const half = rgbaFixture(); for (let i = 0; i < 4096; i++) half[i * 4 + 3] = 128;
  assert.equal(validatePhotoFace(createPhotoFace(half)), true);
});
test('filter rejects wrong buffers and styles, and shared module has no browser or server dependencies', () => {
  for (const value of [null, [], new Uint16Array(4096 * 4), new Uint8Array(4096 * 4 - 1), new DataView(new ArrayBuffer(4096 * 4))])
    assert.throws(() => createPhotoFace(value), TypeError);
  assert.throws(() => createPhotoFace(rgbaFixture(), { style: 'svg' }), TypeError);
  const source = readFileSync(new URL('../public/game/photo-face.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /\b(?:Buffer|document|window|fetch|atob|btoa)\b|^\s*import\s/m);
});
