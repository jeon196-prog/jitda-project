/** Pure camera and screen-space label layout. Never changes map or nation data. */
const finite = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const positive = (value, fallback) => finite(value) > 0 ? Number(value) : fallback;
const clamp = (value, minimum, maximum) => Math.max(minimum, Math.min(maximum, value));
const sizeOf = viewport => ({ width: positive(viewport?.width ?? viewport?.w, 1), height: positive(viewport?.height ?? viewport?.h, 1) });

/** Padding is in CSS pixels; the returned viewBox has the viewport's aspect. */
export function fitAtlasCamera(width, height, { bounds = { x: 0, y: 0, w: 1100, h: 1346 }, padding = 20 } = {}) {
  const viewport = sizeOf({ width, height });
  const box = { x: finite(bounds?.x), y: finite(bounds?.y), w: positive(bounds?.w, 1100), h: positive(bounds?.h, 1346) };
  const inset = clamp(finite(padding, 20), 0, Math.max(0, Math.min(viewport.width, viewport.height) / 2 - .5));
  const scale = Math.min((viewport.width - inset * 2) / box.w, (viewport.height - inset * 2) / box.h);
  const w = viewport.width / scale, h = viewport.height / scale;
  return { x: box.x + box.w / 2 - w / 2, y: box.y + box.h / 2 - h / 2, w, h };
}

export function focusAtlasCamera(center, width, height, { worldWidth = 600 } = {}) {
  const viewport = sizeOf({ width, height });
  const w = positive(worldWidth, 600), h = w * viewport.height / viewport.width;
  return { x: finite(center?.x ?? center?.[0]) - w / 2, y: finite(center?.y ?? center?.[1]) - h / 2, w, h };
}

const glyphWidth = (character, fontSize) => fontSize * (/\s/u.test(character) ? .36 : /[\u0000-\u007f]/u.test(character) ? .67 : 1.04);
function measureName(name, fontSize, available) {
  const lines = []; let line = '', width = 0, widest = 0;
  for (const character of Array.from(name)) {
    const next = glyphWidth(character, fontSize);
    if (line && width + next > available) { lines.push(line); widest = Math.max(widest, width); line = ''; width = 0; }
    line += character; width += next;
  }
  lines.push(line); widest = Math.max(widest, width);
  return { lines, width: Math.min(available + 20, Math.max(48, Math.ceil(widest + 20))), height: Math.ceil(lines.length * fontSize * 1.3 + 12) };
}

function intersection(a, b, gap = 0) {
  const width = Math.min(a.x + a.w + gap, b.x + b.w) - Math.max(a.x - gap, b.x);
  const height = Math.min(a.y + a.h + gap, b.y + b.h) - Math.max(a.y - gap, b.y);
  return width > 0 && height > 0 ? width * height : 0;
}

function nearestEdge(anchor, box) {
  let x = clamp(anchor.x, box.x, box.x + box.w), y = clamp(anchor.y, box.y, box.y + box.h);
  if (anchor.x >= box.x && anchor.x <= box.x + box.w && anchor.y >= box.y && anchor.y <= box.y + box.h) {
    const edges = [
      { x: box.x, y: anchor.y, distance: anchor.x - box.x },
      { x: box.x + box.w, y: anchor.y, distance: box.x + box.w - anchor.x },
      { x: anchor.x, y: box.y, distance: anchor.y - box.y },
      { x: anchor.x, y: box.y + box.h, distance: box.y + box.h - anchor.y },
    ].sort((a, b) => a.distance - b.distance);
    ({ x, y } = edges[0]);
  }
  return { x, y };
}

function chooseBox(label, placed, cities, viewport, margin) {
  const gap = 4, minX = margin, maxX = Math.max(minX, viewport.width - margin - label.w);
  const minY = margin, maxY = Math.max(minY, viewport.height - margin - label.h);
  const xs = [label.preferredX, minX, maxX], ys = [label.preferredY, minY, maxY];
  for (const obstacle of [...placed, ...cities]) {
    xs.push(obstacle.x - label.w - gap, obstacle.x + obstacle.w + gap);
    ys.push(obstacle.y - label.h - gap, obstacle.y + obstacle.h + gap);
  }
  const positions = (values, minimum, maximum) => [...new Set(values.map(value => Math.round(clamp(value, minimum, maximum) * 100) / 100))].sort((a, b) => a - b);
  let best;
  for (const x of positions(xs, minX, maxX)) for (const y of positions(ys, minY, maxY)) {
    const box = { x, y, w: label.w, h: label.h };
    let collisions = 0, overlap = 0, cityOverlap = 0;
    for (const other of placed) { const area = intersection(box, other, gap); if (area) { collisions++; overlap += area; } }
    for (const city of cities) cityOverlap += intersection(box, city, 2);
    const distance = (x - label.preferredX) ** 2 + (y - label.preferredY) ** 2;
    // A feasible clear box always wins over a closer box touching a city/name.
    const candidate = { ...box, collisions, overlap, cityOverlap, distance };
    if (!best || collisions < best.collisions || (collisions === best.collisions &&
      (overlap < best.overlap || (overlap === best.overlap &&
      (cityOverlap < best.cityOverlap || (cityOverlap === best.cityOverlap && distance < best.distance)))))) best = candidate;
  }
  return best;
}

/**
 * items: {id,x,y,name,own,selected}; viewport: {width,height} in CSS pixels.
 * Returned x/y are a label's WORLD top-left; width/height are WORLD units.
 * anchorX/Y keep the original city position, leaderX/Y touch the label edge.
 * Use worldFontSize and centered SVG text; screen sizes stay >=12px at any zoom.
 * Labels wholly outside the camera remain near their anchors with visible=false.
 */
export function layoutAtlasLabels(items = [], camera = {}, viewport = {}, { fontSize = 13, cityRadius = 28 } = {}) {
  const size = sizeOf(viewport), font = Math.max(12, finite(fontSize, 13));
  const view = { x: finite(camera.x), y: finite(camera.y), w: positive(camera.w, 1100), h: positive(camera.h, 1346) };
  const sx = size.width / view.w, sy = size.height / view.h, margin = Math.min(10, size.width / 8, size.height / 8);
  const labels = (Array.isArray(items) ? items : []).map((item, index) => {
    const anchorX = finite(item.x), anchorY = finite(item.y);
    const ax = (anchorX - view.x) * sx, ay = (anchorY - view.y) * sy;
    const name = String(item.name ?? '');
    // Narrow screens need sea-space columns. Long names wrap instead of making
    // one wide ribbon across every city; ordinary short country names stay whole.
    const textWidth = size.width < 480 ? (size.width - margin * 2 - 8) / 3 - 20 : size.width - margin * 2 - 20;
    const measured = measureName(name, font, Math.max(1, textWidth));
    const visible = ax >= -35 && ax <= size.width + 35 && ay >= -60 && ay <= size.height + 35;
    return { id: item.id, name, lines: measured.lines, index, anchorX, anchorY, ax, ay,
      w: measured.width, h: measured.height, preferredX: ax - measured.width / 2,
      preferredY: ay + 45 * sy - measured.height / 2, own: Boolean(item.own), selected: Boolean(item.selected), visible };
  });
  // City art is independently scaled to a readable pixel size by the renderer.
  const radius = Math.max(0, finite(cityRadius, 28));
  const cities = labels.filter(label => label.visible).map(label => ({
    x: label.ax - radius, y: label.ay - radius * 1.35,
    w: radius * 2, h: radius * 2,
  }));
  const priority = [...labels].filter(label => label.visible).sort((a, b) =>
    Number(b.selected) - Number(a.selected) || Number(b.own) - Number(a.own) || a.ay - b.ay || a.ax - b.ax || String(a.id).localeCompare(String(b.id)));
  const placed = [];
  for (const label of priority) {
    label.box = chooseBox(label, placed, cities, size, margin);
    placed.push(label.box);
  }
  return labels.map(label => {
    const box = label.box || { x: label.preferredX, y: label.preferredY, w: label.w, h: label.h };
    const leader = nearestEdge({ x: label.ax, y: label.ay }, box);
    return {
      id: label.id, name: label.name, lines: label.lines, visible: label.visible,
      x: view.x + box.x / sx, y: view.y + box.y / sy, width: box.w / sx, height: box.h / sy,
      anchorX: label.anchorX, anchorY: label.anchorY, leaderX: view.x + leader.x / sx, leaderY: view.y + leader.y / sy,
      screenX: box.x, screenY: box.y, screenWidth: box.w, screenHeight: box.h,
      leaderScreenX: leader.x, leaderScreenY: leader.y, fontSize: font, worldFontSize: font / sy,
    };
  });
}
