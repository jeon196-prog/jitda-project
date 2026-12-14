import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fitAtlasCamera, focusAtlasCamera, layoutAtlasLabels } from '../public/game/atlas/atlas-view.mjs';

const data = JSON.parse(readFileSync(new URL('../public/game/atlas/data/atlas.json', import.meta.url), 'utf8'));
const viewports = [{ width: 1366, height: 900 }, { width: 637, height: 704 }, { width: 375, height: 812 }];
const near = (a, b, message) => assert.ok(Math.abs(a - b) < 1e-8, `${message}: ${a} vs ${b}`);
const overlaps = (a, b) => a.screenX < b.screenX + b.screenWidth - .01 && b.screenX < a.screenX + a.screenWidth - .01 &&
  a.screenY < b.screenY + b.screenHeight - .01 && b.screenY < a.screenY + a.screenHeight - .01;
function assertClear(labels, viewport) {
  for (const [index, label] of labels.entries()) {
    assert.ok(label.fontSize >= 12);
    assert.ok(label.screenX >= -.01 && label.screenY >= -.01);
    assert.ok(label.screenX + label.screenWidth <= viewport.width + .01);
    assert.ok(label.screenY + label.screenHeight <= viewport.height + .01);
    for (const other of labels.slice(index + 1)) assert.equal(overlaps(label, other), false, `${label.id} overlaps ${other.id}`);
  }
}

for (const viewport of viewports) {
  test(`fit covers unchanged geographic bounds without SVG letterboxing at ${viewport.width}x${viewport.height}`, () => {
    const bounds = { x: 0, y: 0, w: 1100, h: 1346 };
    const before = structuredClone(bounds), camera = fitAtlasCamera(viewport.width, viewport.height, { bounds });
    near(camera.w / camera.h, viewport.width / viewport.height, 'aspect');
    assert.ok(camera.x <= 0 && camera.y <= 0 && camera.x + camera.w >= 1100 && camera.y + camera.h >= 1346);
    const scale = viewport.width / camera.w;
    assert.ok(-camera.x * scale >= 20 - 1e-8); assert.ok(-camera.y * scale >= 20 - 1e-8);
    assert.deepEqual(bounds, before);
  });

  test(`focus keeps the city centered with the measured viewport aspect at ${viewport.width}x${viewport.height}`, () => {
    const camera = focusAtlasCamera([562.55, 496.05], viewport.width, viewport.height);
    near(camera.x + camera.w / 2, 562.55, 'focus x'); near(camera.y + camera.h / 2, 496.05, 'focus y');
    near(camera.w / camera.h, viewport.width / viewport.height, 'focus aspect'); assert.equal(camera.w, 600);
  });

  test(`all 21 real slot labels remain readable, complete and separate at ${viewport.width}x${viewport.height}`, () => {
    const items = data.slots.map((slot, index) => ({ id: `student-${index}`, x: slot.center[0], y: slot.center[1], name: `${index + 1} 해오름역사문화배움나라`, own: index === 7, selected: index === 12 }));
    const camera = fitAtlasCamera(viewport.width, viewport.height), before = structuredClone({ items, camera });
    const labels = layoutAtlasLabels(items, camera, viewport);
    assert.equal(labels.length, 21); assert.equal(labels.filter(label => label.visible).length, 21);
    assertClear(labels, viewport);
    for (const label of labels) for (const item of items) {
      const x = (item.x - camera.x) * viewport.width / camera.w;
      const y = (item.y - camera.y) * viewport.height / camera.h;
      assert.equal(overlaps(label, { screenX: x - 28, screenY: y - 28 * 1.35, screenWidth: 56, screenHeight: 56 }), false,
        `${label.id} overlaps the city at ${item.id}`);
    }
    for (let index = 0; index < items.length; index++) {
      assert.equal(labels[index].name, items[index].name); assert.equal(labels[index].lines.join(''), items[index].name);
      assert.equal(labels[index].anchorX, items[index].x); assert.equal(labels[index].anchorY, items[index].y);
      near(labels[index].worldFontSize * viewport.height / camera.h, 13, 'screen font size');
    }
    assert.deepEqual({ items, camera }, before);
    assert.deepEqual(layoutAtlasLabels(items, camera, viewport), labels, 'layout is deterministic');
    const reversed = new Map(layoutAtlasLabels([...items].reverse(), camera, viewport).map(label => [label.id, label]));
    for (const label of labels) assert.deepEqual(reversed.get(label.id), label, 'input order does not relocate a country');
  });

  test(`dense 21-country names can use empty screen space at ${viewport.width}x${viewport.height}`, () => {
    const camera = fitAtlasCamera(viewport.width, viewport.height);
    const items = Array.from({ length: 21 }, (_, index) => ({ id: `country-${index}`, x: 550, y: 600, name: '열다섯글자나라명도가려지지않게', own: index === 8, selected: index === 16 }));
    const labels = layoutAtlasLabels(items, camera, viewport, { fontSize: 12 });
    assertClear(labels, viewport);
    assert.equal(labels.length, 21); assert.ok(labels.every(label => label.lines.join('') === items[0].name));
  });
}

test('selected and own names reserve their closest available boxes first', () => {
  const viewport = { width: 637, height: 704 }, camera = fitAtlasCamera(viewport.width, viewport.height);
  const selected = { id: 'selected', x: 550, y: 500, name: '선택한나라', selected: true };
  const alone = layoutAtlasLabels([selected], camera, viewport)[0];
  const together = layoutAtlasLabels([{ id: 'ordinary', x: 550, y: 500, name: '다른친구나라' }, selected], camera, viewport);
  assert.deepEqual(together.find(label => label.id === selected.id), alone);
});

test('zoomed off-screen countries retain their original anchors without crowding the screen edges', () => {
  const viewport = { width: 375, height: 812 }, camera = focusAtlasCamera([700, 950], viewport.width, viewport.height, { worldWidth: 300 });
  const labels = layoutAtlasLabels([{ id: 'far', x: 100, y: 100, name: '멀리있는나라' }, { id: 'near', x: 700, y: 950, name: '보이는나라' }], camera, viewport);
  assert.equal(labels[0].visible, false); assert.equal(labels[1].visible, true);
  assert.equal(labels[0].anchorX, 100); assert.equal(labels[0].anchorY, 100);
  assertClear([labels[1]], viewport);
});

test('empty or provisional viewport measurements stay finite while preserving a minimum font size', () => {
  for (const [width, height] of [[0, 0], [-1, NaN], [undefined, Infinity], [1, 1]]) {
    const camera = fitAtlasCamera(width, height), focused = focusAtlasCamera(null, width, height);
    for (const value of [...Object.values(camera), ...Object.values(focused)]) assert.ok(Number.isFinite(value));
  }
  assert.deepEqual(layoutAtlasLabels([], {}, {}), []);
  const label = layoutAtlasLabels([{ id: 'x', x: 0, y: 0, name: '작은나라' }], {}, {}, { fontSize: 2 })[0];
  assert.equal(label.fontSize, 12); assert.ok(Number.isFinite(label.x));
});
