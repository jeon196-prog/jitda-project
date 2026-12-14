// A face is a small, opaque indexed bitmap. Original photos, filenames and URLs
// never belong in the saved game state or in the generated SVG markup.
export const PHOTO_FACE_SIZE = 64;
const PIXEL_COUNT = PHOTO_FACE_SIZE * PHOTO_FACE_SIZE;
const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const FACE_KEYS = ['height', 'palette', 'pixels', 'version', 'width'];
const PNG_CACHE = new Map();
const CACHE_LIMIT = 32;

function encodeBase64(bytes) {
  let output = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const remaining = bytes.length - i;
    const n = (bytes[i] << 16) | ((bytes[i + 1] || 0) << 8) | (bytes[i + 2] || 0);
    output += BASE64[n >>> 18] + BASE64[(n >>> 12) & 63]
      + (remaining > 1 ? BASE64[(n >>> 6) & 63] : '=')
      + (remaining > 2 ? BASE64[n & 63] : '=');
  }
  return output;
}

function decodePixels(value) {
  if (typeof value !== 'string' || value.length !== 5464
      || !/^[A-Za-z0-9+/]{5462}==$/.test(value)) return null;
  const bytes = new Uint8Array(PIXEL_COUNT);
  let offset = 0;
  for (let i = 0; i < value.length; i += 4) {
    const n = (BASE64.indexOf(value[i]) << 18) | (BASE64.indexOf(value[i + 1]) << 12)
      | ((value[i + 2] === '=' ? 0 : BASE64.indexOf(value[i + 2])) << 6)
      | (value[i + 3] === '=' ? 0 : BASE64.indexOf(value[i + 3]));
    bytes[offset++] = n >>> 16;
    if (offset < PIXEL_COUNT) bytes[offset++] = n >>> 8;
    if (offset < PIXEL_COUNT) bytes[offset++] = n;
  }
  return encodeBase64(bytes) === value ? bytes : null;
}

function readFace(value) {
  try {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) return null;
    const keys = Reflect.ownKeys(value);
    if (keys.length !== FACE_KEYS.length || keys.some(key => typeof key !== 'string')
        || [...keys].sort().some((key, i) => key !== FACE_KEYS[i])) return null;
    for (const key of keys) {
      const property = Object.getOwnPropertyDescriptor(value, key);
      if (!property || !property.enumerable || !Object.hasOwn(property, 'value')) return null;
    }
    if (value.version !== 1 || value.width !== PHOTO_FACE_SIZE || value.height !== PHOTO_FACE_SIZE
        || !Array.isArray(value.palette) || value.palette.length < 1 || value.palette.length > 64) return null;
    // Array metadata or accessors cannot hitch a ride in a supposedly tiny image.
    if (Reflect.ownKeys(value.palette).length !== value.palette.length + 1) return null;
    const palette = [];
    for (let i = 0; i < value.palette.length; i++) {
      const property = Object.getOwnPropertyDescriptor(value.palette, String(i));
      if (!property || !property.enumerable || !Object.hasOwn(property, 'value')
          || typeof property.value !== 'string' || !/^#[0-9a-f]{6}$/.test(property.value)) return null;
      palette.push(property.value);
    }
    const indices = decodePixels(value.pixels);
    if (!indices || indices.some(index => index >= palette.length)) return null;
    return { palette, indices };
  } catch {
    return null;
  }
}

export function validatePhotoFace(value) {
  return readFace(value) !== null;
}

export function clonePhotoFace(value) {
  const face = readFace(value);
  return face ? { version: 1, width: PHOTO_FACE_SIZE, height: PHOTO_FACE_SIZE,
    palette: face.palette, pixels: encodeBase64(face.indices) } : null;
}

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, index) => {
  let crc = index;
  for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  return crc >>> 0;
});
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 255] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function joinBytes(parts) {
  const output = new Uint8Array(parts.reduce((length, part) => length + part.length, 0));
  let offset = 0;
  for (const part of parts) { output.set(part, offset); offset += part.length; }
  return output;
}
function bigEndian(number) {
  return Uint8Array.of(number >>> 24, number >>> 16, number >>> 8, number);
}
function pngChunk(type, data) {
  const body = joinBytes([Uint8Array.from(type, letter => letter.charCodeAt(0)), data]);
  return joinBytes([bigEndian(data.length), body, bigEndian(crc32(body))]);
}
function storeZlib(bytes) {
  // Our fixed 4160-byte scanline stream fits in a single DEFLATE stored block.
  const length = bytes.length;
  const inverse = (~length) & 0xffff;
  let a = 1, b = 0;
  for (const byte of bytes) { a = (a + byte) % 65521; b = (b + a) % 65521; }
  return joinBytes([Uint8Array.of(0x78, 0x01, 0x01, length & 255, length >>> 8,
    inverse & 255, inverse >>> 8), bytes, bigEndian(((b << 16) | a) >>> 0)]);
}

export function photoFacePngDataUrl(value) {
  const face = readFace(value);
  if (!face) return null;
  const cacheKey = face.palette.join('') + ':' + value.pixels;
  if (PNG_CACHE.has(cacheKey)) {
    const output = PNG_CACHE.get(cacheKey);
    PNG_CACHE.delete(cacheKey);
    PNG_CACHE.set(cacheKey, output);
    return output;
  }
  const colors = new Uint8Array(face.palette.length * 3);
  face.palette.forEach((color, index) => {
    for (let channel = 0; channel < 3; channel++) colors[index * 3 + channel] = parseInt(color.slice(1 + channel * 2, 3 + channel * 2), 16);
  });
  const scanlines = new Uint8Array((PHOTO_FACE_SIZE + 1) * PHOTO_FACE_SIZE);
  for (let y = 0; y < PHOTO_FACE_SIZE; y++) scanlines.set(face.indices.subarray(y * PHOTO_FACE_SIZE, (y + 1) * PHOTO_FACE_SIZE), y * (PHOTO_FACE_SIZE + 1) + 1);
  const png = joinBytes([
    Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10),
    pngChunk('IHDR', Uint8Array.of(0, 0, 0, PHOTO_FACE_SIZE, 0, 0, 0, PHOTO_FACE_SIZE, 8, 3, 0, 0, 0)),
    pngChunk('PLTE', colors), pngChunk('IDAT', storeZlib(scanlines)), pngChunk('IEND', new Uint8Array()),
  ]);
  const output = 'data:image/png;base64,' + encodeBase64(png);
  PNG_CACHE.set(cacheKey, output);
  if (PNG_CACHE.size > CACHE_LIMIT) PNG_CACHE.delete(PNG_CACHE.keys().next().value);
  return output;
}

const clamp = value => Math.max(0, Math.min(255, Math.round(value)));
const luminance = rgb => rgb[0] * .299 + rgb[1] * .587 + rgb[2] * .114;

function filteredPixels(rgba, style) {
  const source = new Uint8Array(PIXEL_COUNT * 3);
  const background = [249, 238, 215];
  for (let i = 0; i < PIXEL_COUNT; i++) {
    const alpha = rgba[i * 4 + 3] / 255;
    for (let c = 0; c < 3; c++) source[i * 3 + c] = clamp(rgba[i * 4 + c] * alpha + background[c] * (1 - alpha));
  }
  const output = new Uint8Array(source.length);
  for (let y = 0; y < PHOTO_FACE_SIZE; y++) for (let x = 0; x < PHOTO_FACE_SIZE; x++) {
    const index = (y * PHOTO_FACE_SIZE + x) * 3;
    const center = source.subarray(index, index + 3);
    const sum = [0, 0, 0];
    let total = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = Math.max(0, Math.min(PHOTO_FACE_SIZE - 1, x + dx));
      const ny = Math.max(0, Math.min(PHOTO_FACE_SIZE - 1, y + dy));
      const neighbor = (ny * PHOTO_FACE_SIZE + nx) * 3;
      const difference = Math.abs(source[neighbor] - center[0]) + Math.abs(source[neighbor + 1] - center[1]) + Math.abs(source[neighbor + 2] - center[2]);
      const weight = (dx === 0 && dy === 0 ? 2 : (dx && dy ? .6 : 1)) / (1 + difference * difference / 1800);
      for (let c = 0; c < 3; c++) sum[c] += source[neighbor + c] * weight;
      total += weight;
    }
    const smooth = sum.map((v, c) => (v / total) * .75 + center[c] * .25);
    const gray = luminance(smooth);
    const saturation = style === 'ink' ? .85 : 1.06;
    let edge = 0;
    if (style === 'ink') {
      const left = (y * PHOTO_FACE_SIZE + Math.max(0, x - 1)) * 3;
      const right = (y * PHOTO_FACE_SIZE + Math.min(PHOTO_FACE_SIZE - 1, x + 1)) * 3;
      const up = (Math.max(0, y - 1) * PHOTO_FACE_SIZE + x) * 3;
      const down = (Math.min(PHOTO_FACE_SIZE - 1, y + 1) * PHOTO_FACE_SIZE + x) * 3;
      const gradient = Math.abs(luminance(source.subarray(left, left + 3)) - luminance(source.subarray(right, right + 3)))
        + Math.abs(luminance(source.subarray(up, up + 3)) - luminance(source.subarray(down, down + 3)));
      edge = Math.min(.28, Math.max(0, gradient - 26) / 400);
    }
    for (let c = 0; c < 3; c++) {
      let color = gray + (smooth[c] - gray) * saturation;
      color = 128 + (color - 128) * (style === 'ink' ? 1.09 : 1.035) + 5;
      if (style === 'warm') color += [7, 2, -5][c];
      output[index + c] = clamp(color * (1 - edge));
    }
  }
  return output;
}

function quantize(colors) {
  const histogram = new Map();
  for (let i = 0; i < colors.length; i += 3) {
    const key = ((colors[i] >>> 3) << 10) | ((colors[i + 1] >>> 3) << 5) | (colors[i + 2] >>> 3);
    let point = histogram.get(key);
    if (!point) { point = { count: 0, sum: [0, 0, 0], color: null }; histogram.set(key, point); }
    point.count++;
    for (let c = 0; c < 3; c++) point.sum[c] += colors[i + c];
  }
  const points = [...histogram.values()];
  for (const point of points) point.color = point.sum.map(value => value / point.count);
  function box(items) {
    const range = [0, 1, 2].map(c => Math.max(...items.map(p => p.color[c])) - Math.min(...items.map(p => p.color[c])));
    const channel = range.indexOf(Math.max(...range));
    const count = items.reduce((n, p) => n + p.count, 0);
    return { items, range: range[channel], channel, count };
  }
  const boxes = [box(points)];
  while (boxes.length < 64) {
    let best = -1, score = -1;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      const candidate = b.items.length > 1 ? b.range * Math.sqrt(b.count) : -1;
      if (candidate > score) { best = i; score = candidate; }
    }
    if (best < 0) break;
    const current = boxes[best];
    current.items.sort((a, b) => a.color[current.channel] - b.color[current.channel]);
    let count = 0, split = 1;
    for (let i = 0; i < current.items.length - 1; i++) {
      count += current.items[i].count;
      split = i + 1;
      if (count >= current.count / 2) break;
    }
    boxes.splice(best, 1, box(current.items.slice(0, split)), box(current.items.slice(split)));
  }
  const palette = [];
  const paletteRgb = [];
  for (const b of boxes) {
    const rgb = [0, 1, 2].map(c => clamp(b.items.reduce((sum, p) => sum + p.sum[c], 0) / b.count));
    const hex = '#' + rgb.map(value => value.toString(16).padStart(2, '0')).join('');
    if (!palette.includes(hex)) { palette.push(hex); paletteRgb.push(rgb); }
  }
  const pixels = new Uint8Array(PIXEL_COUNT);
  const nearest = new Map();
  for (let i = 0; i < PIXEL_COUNT; i++) {
    const offset = i * 3;
    const key = (colors[offset] << 16) | (colors[offset + 1] << 8) | colors[offset + 2];
    if (!nearest.has(key)) {
      let chosen = 0, distance = Infinity;
      for (let p = 0; p < paletteRgb.length; p++) {
        const rgb = paletteRgb[p];
        const d = (colors[offset] - rgb[0]) ** 2 * .299 + (colors[offset + 1] - rgb[1]) ** 2 * .587 + (colors[offset + 2] - rgb[2]) ** 2 * .114;
        if (d < distance) { distance = d; chosen = p; }
      }
      nearest.set(key, chosen);
    }
    pixels[i] = nearest.get(key);
  }
  return { palette, pixels };
}

export function createPhotoFace(rgba, { style = 'soft' } = {}) {
  if (!(rgba instanceof Uint8Array || rgba instanceof Uint8ClampedArray) || rgba.length !== PIXEL_COUNT * 4)
    throw new TypeError('64×64 RGBA 이미지가 필요합니다.');
  if (!['soft', 'ink', 'warm'].includes(style)) throw new TypeError('알 수 없는 얼굴 필터입니다.');
  const image = quantize(filteredPixels(rgba, style));
  return { version: 1, width: PHOTO_FACE_SIZE, height: PHOTO_FACE_SIZE,
    palette: image.palette, pixels: encodeBase64(image.pixels) };
}
