import {avatarSVG} from './avatar-art.mjs';
import {PHOTO_FACE_SIZE, createPhotoFace, clonePhotoFace} from './photo-face.mjs';

const MAX_BYTES = 12 * 1024 * 1024;
const MAX_PIXELS = 32 * 1000 * 1000;
const SOURCE_EDGE = 1600;
const FACE_ASPECT = 30 / 37;
const MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const finite = (number, fallback) => Number.isFinite(Number(number)) ? Number(number) : fallback;
const clamp = (number, min, max) => Math.max(min, Math.min(max, number));

// The crop is expressed in the rotated source image, before reducing it to 64px.
export function photoFaceCropRect({width, height, zoom = 1, offsetX = 0, offsetY = 0, rotation = 0} = {}) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0
      || !Number.isFinite(rotation) || rotation % 90 !== 0) throw new TypeError('이미지 크기와 회전을 확인해 주세요.');
  const turn = ((rotation % 360) + 360) % 360;
  const rotatedWidth = turn % 180 ? height : width;
  const rotatedHeight = turn % 180 ? width : height;
  const scale = clamp(finite(zoom, 1), 1, 5);
  const cropWidth = Math.min(rotatedWidth, rotatedHeight * FACE_ASPECT) / scale;
  const cropHeight = cropWidth / FACE_ASPECT;
  return {
    x: (rotatedWidth - cropWidth) * (clamp(finite(offsetX, 0), -1, 1) + 1) / 2,
    y: (rotatedHeight - cropHeight) * (clamp(finite(offsetY, 0), -1, 1) + 1) / 2,
    width: cropWidth, height: cropHeight, rotation: turn,
    sourceWidth: rotatedWidth, sourceHeight: rotatedHeight,
  };
}

// This circle becomes the same tall ellipse when the 64px bitmap is displayed
// in the character's 30:37 face. Remove the unselected corners before filtering.
export function maskPhotoFaceRGBA(rgba) {
  if (!(rgba instanceof Uint8Array || rgba instanceof Uint8ClampedArray)
      || rgba.length !== PHOTO_FACE_SIZE * PHOTO_FACE_SIZE * 4) throw new TypeError('64×64 RGBA 이미지가 필요합니다.');
  const result = new Uint8ClampedArray(rgba);
  const radius = PHOTO_FACE_SIZE / 2;
  for (let y = 0; y < PHOTO_FACE_SIZE; y++) for (let x = 0; x < PHOTO_FACE_SIZE; x++) {
    let coverage = 0;
    for (const dy of [.25, .75]) for (const dx of [.25, .75])
      if ((x + dx - radius) ** 2 + (y + dy - radius) ** 2 <= radius ** 2) coverage++;
    const offset = (y * PHOTO_FACE_SIZE + x) * 4;
    if (!coverage) result.fill(0, offset, offset + 4);
    else result[offset + 3] = Math.round(result[offset + 3] * coverage / 4);
  }
  return result;
}

function checkedDimensions(width, height, mime) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1
      || width * height > MAX_PIXELS) throw new Error('사진 크기가 너무 커요. 3,200만 화소 이하의 사진을 골라 주세요.');
  return {width, height, mime};
}

// Check signatures and dimensions before asking the browser to decode a photo.
export function inspectPhotoFaceImage(bytes, mime) {
  if (!(bytes instanceof Uint8Array) || !MIME_TYPES.includes(mime))
    throw new Error('JPG, PNG, WebP 사진만 사용할 수 있어요.');
  if (!bytes.length || bytes.length > MAX_BYTES) throw new Error('12MB 이하의 사진을 골라 주세요.');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const text = (offset, length) => String.fromCharCode(...bytes.subarray(offset, offset + length));
  if (mime === 'image/png' && bytes.length >= 33 && bytes[0] === 137
      && text(1, 7) === 'PNG\r\n\u001a\n' && text(12, 4) === 'IHDR' && view.getUint32(8) === 13)
    return checkedDimensions(view.getUint32(16), view.getUint32(20), mime);
  if (mime === 'image/jpeg' && bytes.length >= 4 && bytes[0] === 255 && bytes[1] === 216) {
    let offset = 2;
    while (offset + 1 < bytes.length) {
      if (bytes[offset++] !== 255) break;
      while (offset < bytes.length && bytes[offset] === 255) offset++;
      const marker = bytes[offset++];
      if (marker === 0xda || marker === 0xd9) break;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) continue;
      if (offset + 2 > bytes.length) break;
      const length = view.getUint16(offset);
      if (length < 2 || offset + length > bytes.length) break;
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        if (length < 8) break;
        return checkedDimensions(view.getUint16(offset + 5), view.getUint16(offset + 3), mime);
      }
      offset += length;
    }
  }
  if (mime === 'image/webp' && bytes.length >= 20 && text(0, 4) === 'RIFF' && text(8, 4) === 'WEBP'
      && view.getUint32(4, true) + 8 <= bytes.length) {
    const kind = text(12, 4), length = view.getUint32(16, true);
    if (20 + length <= bytes.length) {
      if (kind === 'VP8X' && length >= 10) {
        if (bytes[20] & 2) throw new Error('움직이는 사진 대신 정지된 사진을 골라 주세요.');
        return checkedDimensions(1 + bytes[24] + (bytes[25] << 8) + (bytes[26] << 16),
          1 + bytes[27] + (bytes[28] << 8) + (bytes[29] << 16), mime);
      }
      if (kind === 'VP8 ' && length >= 10 && bytes[23] === 0x9d && bytes[24] === 0x01 && bytes[25] === 0x2a)
        return checkedDimensions(view.getUint16(26, true) & 0x3fff, view.getUint16(28, true) & 0x3fff, mime);
      if (kind === 'VP8L' && length >= 5 && bytes[20] === 0x2f)
        return checkedDimensions(1 + bytes[21] + ((bytes[22] & 0x3f) << 8),
          1 + (bytes[22] >>> 6) + (bytes[23] << 2) + ((bytes[24] & 0x0f) << 10), mime);
    }
  }
  throw new Error('사진을 읽지 못했어요. 다른 JPG, PNG, WebP 사진을 골라 주세요.');
}

export function photoFaceEditorHTML() {
  return `<section id="photo-face-editor" class="photo-face-editor" aria-label="사진으로 내 캐릭터 얼굴 만들기">
    <div class="photo-face-intro"><span class="photo-face-kicker">나를 닮은 역사 탐험가</span><h3>내 얼굴을 쏙, 캐릭터에!</h3><p>정면을 바라본 사진을 골라요.<br>옷과 머리카락은 지금 캐릭터 모습 그대로예요.</p></div>
    <label class="photo-face-file-label" for="photo-face-file"><span aria-hidden="true">＋</span><span><strong>사진 고르기</strong><small>JPG · PNG · WebP / 최대 12MB</small></span><input id="photo-face-file" type="file" accept="image/jpeg,image/png,image/webp" aria-label="얼굴에 사용할 사진 고르기"></label>
    <div class="photo-face-layout"><div class="photo-face-crop-side"><div class="photo-face-step"><b>1</b><strong>얼굴 위치 맞추기</strong></div>
      <div class="photo-face-crop-frame"><canvas id="photo-face-crop" width="256" height="316" aria-label="선택한 사진의 얼굴 영역"></canvas>
      <svg class="photo-face-guide" viewBox="0 0 256 316" aria-hidden="true"><path fill="#142f3290" fill-rule="evenodd" d="M0 0H256V316H0Z M128 2a126 156 0 1 0 .01 0Z"/><ellipse cx="128" cy="158" rx="125" ry="155" fill="none" stroke="#fff6da" stroke-width="2" stroke-dasharray="7 5"/><path d="M25 174H231" stroke="#ffedb4" stroke-width="1.6" stroke-dasharray="5 5"/><path d="M99 253h58" stroke="#ffedb4" stroke-width="2" stroke-linecap="round"/></svg>
      <span id="photo-face-empty" class="photo-face-empty">사진을 고르면<br>여기에 보여요</span></div>
      <p class="photo-face-guide-note">눈을 가로선에, 입을 아래 표시에 맞춰요.</p>
      <div class="photo-face-small-actions"><button type="button" data-face-action="rotate" disabled>↻ 90° 회전</button><button type="button" data-face-action="reset" disabled>위치 초기화</button></div>
      <div class="photo-face-sliders"><label for="photo-face-zoom"><span>확대 <output id="photo-face-zoom-value">1.0배</output></span><input id="photo-face-zoom" type="range" min="1" max="5" step="0.05" value="1" disabled></label><label for="photo-face-x"><span>좌우 위치 <output id="photo-face-x-value">가운데</output></span><input id="photo-face-x" type="range" min="-1" max="1" step="0.01" value="0" disabled></label><label for="photo-face-y"><span>위아래 위치 <output id="photo-face-y-value">가운데</output></span><input id="photo-face-y" type="range" min="-1" max="1" step="0.01" value="0" disabled></label></div>
    </div><div class="photo-face-preview-side"><div class="photo-face-step"><b>2</b><strong>내 캐릭터에서 확인하기</strong></div><div id="photo-face-preview" class="photo-face-preview" aria-label="사진 얼굴을 적용한 캐릭터 미리 보기"></div><span class="photo-face-preview-caption">내 옷 · 장신구 그대로</span>
      <label class="photo-face-style-label" for="photo-face-style">그림 느낌 고르기<select id="photo-face-style" aria-label="그림 느낌 고르기" disabled><option value="soft">부드러운 그림</option><option value="ink">또렷한 윤곽</option><option value="warm">따뜻한 색감</option></select></label><p class="photo-face-preview-note">작은 얼굴 그림으로 바뀌어요.<br>미리 보기를 보며 위치를 맞춰 주세요.</p></div></div>
    <p id="photo-face-status" class="photo-face-status" role="status" aria-live="polite">아직 저장하지 않았어요. 마음에 들 때 아래 버튼을 눌러요.</p>
    <div class="photo-face-privacy"><span aria-hidden="true">◇</span><p>원본 사진은 이 기기 안에서만 처리해요. 외부 AI로 보내지 않아요.<br><strong>저장한 얼굴 그림은 같은 학급 친구와 선생님이 볼 수 있어요.</strong></p></div>
    <div class="photo-face-footer"><button id="photo-face-cancel" type="button" data-face-action="cancel">취소</button><button id="photo-face-save" type="button" data-face-action="save" disabled>이 얼굴 사용하기</button></div>
  </section>`;
}

export function mountPhotoFaceEditor({container, getAvatarOptions, onSave, onCancel}) {
  const root = container?.querySelector('#photo-face-editor');
  if (!root || typeof onSave !== 'function') throw new TypeError('얼굴 편집기를 열지 못했어요.');
  const find = selector => root.querySelector(selector);
  const fileInput = find('#photo-face-file'), crop = find('#photo-face-crop'), preview = find('#photo-face-preview');
  const status = find('#photo-face-status'), empty = find('#photo-face-empty');
  const zoomInput = find('#photo-face-zoom'), xInput = find('#photo-face-x'), yInput = find('#photo-face-y'), styleInput = find('#photo-face-style');
  const saveButton = find('#photo-face-save'), cancelButton = find('#photo-face-cancel');
  const controls = [zoomInput, xInput, yInput, styleInput, ...root.querySelectorAll('[data-face-action="rotate"], [data-face-action="reset"]')];
  const source = document.createElement('canvas'), oriented = document.createElement('canvas'), tiny = document.createElement('canvas');
  tiny.width = tiny.height = PHOTO_FACE_SIZE;
  let disposed = false, generation = 0, sourceReady = false, loading = false, saving = false;
  let rotation = 0, zoom = 1, offsetX = 0, offsetY = 0, face = null, drawFrame = 0;
  const objectUrls = new Set(), pendingBitmaps = new Set(), pendingImages = new Map(), listeners = [];
  const alive = () => !disposed && root.isConnected && container.contains(root);
  const listen = (element, event, handler) => { element.addEventListener(event, handler); listeners.push([element, event, handler]); };
  const setStatus = (message, error = false) => { if (alive()) { status.textContent = message; status.classList.toggle('is-error', error); } };
  function updateDisabled() {
    if (!alive()) return;
    fileInput.disabled = loading || saving;
    for (const control of controls) control.disabled = !sourceReady || loading || saving;
    saveButton.disabled = !sourceReady || !face || loading || saving;
    cancelButton.disabled = saving;
    saveButton.textContent = saving ? '얼굴 저장 중…' : '이 얼굴 사용하기';
    root.setAttribute('aria-busy', String(loading || saving));
  }
  function drawOriented() {
    const swap = rotation % 180 !== 0;
    oriented.width = swap ? source.height : source.width;
    oriented.height = swap ? source.width : source.height;
    const context = oriented.getContext('2d');
    context.translate(oriented.width / 2, oriented.height / 2);
    context.rotate(rotation * Math.PI / 180);
    context.drawImage(source, -source.width / 2, -source.height / 2);
  }
  function updateLabels() {
    find('#photo-face-zoom-value').textContent = zoom.toFixed(1) + '배';
    find('#photo-face-x-value').textContent = Math.abs(offsetX) < .02 ? '가운데' : (offsetX < 0 ? '왼쪽 ' : '오른쪽 ') + Math.round(Math.abs(offsetX) * 100) + '%';
    find('#photo-face-y-value').textContent = Math.abs(offsetY) < .02 ? '가운데' : (offsetY < 0 ? '위쪽 ' : '아래쪽 ') + Math.round(Math.abs(offsetY) * 100) + '%';
  }
  function render() {
    drawFrame = 0;
    if (!alive()) return;
    const context = crop.getContext('2d', {willReadFrequently: true});
    context.fillStyle = '#eee7d5'; context.fillRect(0, 0, crop.width, crop.height);
    if (sourceReady) {
      const rect = photoFaceCropRect({width: source.width, height: source.height, zoom, offsetX, offsetY, rotation});
      context.imageSmoothingEnabled = true; context.imageSmoothingQuality = 'high';
      context.drawImage(oriented, rect.x, rect.y, rect.width, rect.height, 0, 0, crop.width, crop.height);
      const small = tiny.getContext('2d', {willReadFrequently: true});
      small.clearRect(0, 0, PHOTO_FACE_SIZE, PHOTO_FACE_SIZE);
      small.imageSmoothingEnabled = true; small.imageSmoothingQuality = 'high';
      small.drawImage(oriented, rect.x, rect.y, rect.width, rect.height, 0, 0, PHOTO_FACE_SIZE, PHOTO_FACE_SIZE);
      face = createPhotoFace(maskPhotoFaceRGBA(small.getImageData(0, 0, PHOTO_FACE_SIZE, PHOTO_FACE_SIZE).data), {style: styleInput.value});
    }
    const options = typeof getAvatarOptions === 'function' ? getAvatarOptions() : {};
    preview.innerHTML = avatarSVG({...options, ...(face ? {photoFace: face} : {})}, 230);
    empty.hidden = sourceReady;
    updateLabels(); updateDisabled();
  }
  function scheduleRender() {
    if (alive() && !drawFrame) drawFrame = requestAnimationFrame(() => {
      try { render(); } catch { face = null; setStatus('사진을 표시하지 못했어요. 다른 사진을 골라 주세요.', true); updateDisabled(); }
    });
  }
  function resetPosition() { zoom = 1; offsetX = offsetY = 0; zoomInput.value = '1'; xInput.value = yInput.value = '0'; }
  function releaseSources() {
    sourceReady = false; face = null;
    source.width = source.height = oriented.width = oriented.height = 0;
  }
  async function decode(file, ticket) {
    const originalBytes = new Uint8Array(await file.arrayBuffer());
    inspectPhotoFaceImage(originalBytes, file.type);
    if (!alive() || ticket !== generation) return null;
    if (typeof createImageBitmap === 'function') {
      let bitmap;
      try { bitmap = await createImageBitmap(file, {imageOrientation: 'from-image'}); }
      catch { /* Older browsers may need an HTMLImageElement decoder. */ }
      if (bitmap) {
        pendingBitmaps.add(bitmap);
        if (!alive() || ticket !== generation) { bitmap.close(); pendingBitmaps.delete(bitmap); return null; }
        return bitmap;
      }
    }
    if (!alive() || ticket !== generation) return null;
    const url = URL.createObjectURL(file); objectUrls.add(url);
    try {
      const image = new Image();
      await new Promise((resolve, reject) => {
        let settled = false;
        const finish = error => {
          if (settled) return;
          settled = true; image.onload = image.onerror = null; pendingImages.delete(image);
          if (error) reject(error); else resolve();
        };
        pendingImages.set(image, () => { finish(new Error('사진 선택이 취소되었어요.')); image.src = ''; });
        image.onload = () => finish(); image.onerror = () => finish(new Error('사진을 읽지 못했어요. 다른 사진을 골라 주세요.'));
        image.src = url;
      });
      if (!alive() || ticket !== generation) { image.src = ''; return null; }
      return image;
    } finally { URL.revokeObjectURL(url); objectUrls.delete(url); }
  }
  async function chooseFile() {
    if (!alive() || saving) return;
    const file = fileInput.files?.[0];
    if (!file) return;
    const ticket = ++generation;
    for (const cancel of [...pendingImages.values()]) cancel();
    loading = true; releaseSources();
    setStatus('이 기기에서 얼굴 사진을 준비하고 있어요…'); render(); updateDisabled();
    let image = null;
    try {
      if (!MIME_TYPES.includes(file.type)) throw new Error('JPG, PNG, WebP 사진만 사용할 수 있어요.');
      if (!file.size || file.size > MAX_BYTES) throw new Error('12MB 이하의 사진을 골라 주세요.');
      image = await decode(file, ticket);
      if (!image || !alive() || ticket !== generation) return;
      const width = image.naturalWidth || image.width, height = image.naturalHeight || image.height;
      checkedDimensions(width, height, file.type);
      const scale = Math.min(1, SOURCE_EDGE / Math.max(width, height));
      source.width = Math.max(1, Math.round(width * scale)); source.height = Math.max(1, Math.round(height * scale));
      const context = source.getContext('2d'); context.imageSmoothingEnabled = true; context.imageSmoothingQuality = 'high';
      context.drawImage(image, 0, 0, source.width, source.height);
      rotation = 0; resetPosition(); sourceReady = true; drawOriented();
      render(); setStatus('사진은 아직 저장되지 않았어요. 얼굴 위치와 그림 느낌을 확인해 주세요.');
    } catch (error) {
      if (alive() && ticket === generation) { releaseSources(); render(); setStatus(error instanceof Error ? error.message : '사진을 읽지 못했어요.', true); }
    } finally {
      if (image) {
        if (typeof image.close === 'function') { image.close(); pendingBitmaps.delete(image); }
        else image.src = '';
      }
      if (alive() && ticket === generation) { loading = false; fileInput.value = ''; updateDisabled(); }
    }
  }
  async function saveFace() {
    if (!alive() || saving || loading || !sourceReady) return;
    try { if (drawFrame) { cancelAnimationFrame(drawFrame); drawFrame = 0; } render(); }
    catch { setStatus('얼굴 그림을 만들지 못했어요. 다른 사진으로 다시 시도해 주세요.', true); return; }
    const selected = clonePhotoFace(face);
    if (!selected) return;
    saving = true; updateDisabled(); setStatus('얼굴 그림을 저장하고 있어요…');
    try {
      const result = await onSave(selected);
      if (alive()) setStatus(result === false ? '저장하지 못했어요. 연결을 확인하고 다시 눌러 주세요.' : '얼굴 그림을 저장했어요.', result === false);
    } catch { setStatus('저장하지 못했어요. 연결을 확인하고 다시 눌러 주세요.', true); }
    finally { if (alive()) { saving = false; updateDisabled(); } }
  }
  listen(fileInput, 'change', chooseFile);
  for (const [input, key] of [[zoomInput, 'zoom'], [xInput, 'x'], [yInput, 'y']]) listen(input, 'input', () => {
    if (!alive() || saving || loading || !sourceReady) return;
    if (key === 'zoom') zoom = clamp(finite(input.value, 1), 1, 5);
    if (key === 'x') offsetX = clamp(finite(input.value, 0), -1, 1);
    if (key === 'y') offsetY = clamp(finite(input.value, 0), -1, 1);
    scheduleRender();
  });
  listen(styleInput, 'change', () => { if (alive() && !saving && !loading) scheduleRender(); });
  listen(root, 'click', event => {
    const button = event.target.closest('[data-face-action]');
    if (!button || !root.contains(button) || button.disabled || !alive()) return;
    event.preventDefault(); event.stopPropagation();
    const action = button.dataset.faceAction;
    if (action === 'cancel' && !saving) { destroy(); if (typeof onCancel === 'function') onCancel(); }
    if (action === 'save') void saveFace();
    if (!sourceReady || saving || loading) return;
    if (action === 'rotate') { rotation = (rotation + 90) % 360; resetPosition(); drawOriented(); scheduleRender(); }
    if (action === 'reset') { resetPosition(); scheduleRender(); }
  });
  function destroy() {
    if (disposed) return;
    disposed = true; generation++;
    if (drawFrame) cancelAnimationFrame(drawFrame);
    drawFrame = 0;
    for (const [element, event, handler] of listeners) element.removeEventListener(event, handler);
    listeners.length = 0;
    for (const url of objectUrls) URL.revokeObjectURL(url);
    objectUrls.clear();
    for (const bitmap of pendingBitmaps) bitmap.close();
    pendingBitmaps.clear();
    for (const cancel of [...pendingImages.values()]) cancel();
    pendingImages.clear();
    releaseSources(); tiny.width = tiny.height = 0; crop.width = crop.height = 0;
    fileInput.value = ''; while(preview.firstChild)preview.removeChild(preview.firstChild);
  }
  render();
  return {destroy};
}
