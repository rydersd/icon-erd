/** Names made by the editor, rather than by the person drawing. */
import { bodyOf, isStack } from './modifier-stack.js';
export const automaticName = name => !String(name || '').trim() || /^(?:Layer|Part|Rectangle|Polyline|Pen path|Path|Compound path|Circle|Triangle|Ellipse|Line|Polygon|Arc|Union group|Subtract group|Boolean group|\w+ group) \d+$/.test(String(name).trim()) || /^(?:Artwork|Original)(?: lines)?$|^Group(?: \d+)?$/.test(String(name).trim());

const clone = value => structuredClone(value);
const rootItems = layer => isStack(layer?.node) ? [layer.node] : layer?.node?.op === 'union' && Array.isArray(layer.node.children) && !layer.node.component && !layer.node.fusion && !layer.node.deform?.length && !layer.node.array && !layer.node.pulses ? layer.node.children : [layer?.node].filter(Boolean);
const nodeAt = (glyph, layer, path) => path.reduce((node, index) => node.children[index], glyph.layers[layer].node);
/** a form so common that it says nothing by itself */
export const plain = node => node?.shape === 'circle' || node?.shape === 'ellipse' || node?.shape === 'rect' || node?.shape === 'pen' && node.pts?.length === 2 && node.pts.every(point => !point.in && !point.out);
const stem = name => String(name || '').split(':')[0].trim();
export const sameSet = (a, b) => !!stem(a?.name) && stem(a?.name) === stem(b?.name) && (String(a?.name).includes(':') || String(b?.name).includes(':'));

/** Each editable thing once; `row`: Layers shows it as a row of its own at the top level. A one-item layer carries both its layer and shape name. */
export function partRecords(glyph) {
  const out = [];
  const add = (node, layer, path, layerName, row) => { if (node) out.push({ node, layer, path, layerName, row }); };
  const inside = (node, layer, path) => {
    if (isStack(node)) { const stackPath = []; while (isStack(node)) { stackPath.push(0); node = node.children[0]; } for (const [index, child] of (node.children || []).entries()) { const next = [...path, ...stackPath, index]; add(child, layer, next, false, false); inside(child, layer, next); } return; }
    for (const [index, child] of (node?.children || []).entries()) { add(child, layer, [...path, index], false, false); inside(child, layer, [...path, index]); }
  };
  for (const [layer, entry] of (glyph.layers || []).entries()) {
    const items = rootItems(entry);
    if (items.length === 1) { const path = entry.node === items[0] ? [] : [0]; add(items[0], layer, path, true, true); inside(items[0], layer, path); }
    else if (items.length) { add(entry.node, layer, [], true, false); for (const [index, item] of items.entries()) { add(item, layer, [index], false, true); inside(item, layer, [index]); } }
  }
  return out;
}

export const partName = (glyph, part) => part.layerName && !automaticName(glyph.layers[part.layer]?.name) ? glyph.layers[part.layer].name : part.node.name || glyph.layers[part.layer]?.name || '';
export function renamePart(glyph, part, name) {
  const node = nodeAt(glyph, part.layer, part.path); node.name = name;
  if (node.ownLayer) node.ownLayer.name = name;
  if (part.layerName) glyph.layers[part.layer].name = name;
}

const form = node => {
  if (!node) return null;
  if (isStack(node)) return form(bodyOf(node));
  if (node.shape === 'pen') return ['pen', !!node.closed, node.pts?.length || 0, ...(node.pts || []).map(point => `${point.in ? 1 : 0}${point.out ? 1 : 0}`)];
  if (node.shape) return [node.shape, node.shape === 'circle' ? 1 : node.shape === 'ellipse' ? Math.round(((node.rx ?? node.w / 2) / ((node.ry ?? node.h / 2) || 1)) * 100) : node.shape === 'rect' ? Math.round((node.w / (node.h || 1)) * 100) : ''];
  return ['group', node.op || 'union', ...(node.children || []).map(form)];
};
const equalForm = (a, b) => JSON.stringify(form(a)) === JSON.stringify(form(b));
const pointStreams = node => {
  if (isStack(node)) return pointStreams(bodyOf(node));
  if (node?.shape === 'pen') { const points = node.pts || []; return [points.map(point => [point.x, point.y]), points.flatMap(point => [point.in || null, point.out || null])]; }
  if (node?.shape === 'circle') { const r = node.r ?? node.radius ?? 0, x = node.cx ?? node.x ?? 0, y = node.cy ?? node.y ?? 0; return [[[x - r, y], [x + r, y], [x, y - r], [x, y + r]]]; }
  if (node?.shape === 'ellipse') { const x = node.cx ?? (node.x ?? 0) + (node.w ?? 0) / 2, y = node.cy ?? (node.y ?? 0) + (node.h ?? 0) / 2, rx = node.rx ?? (node.w ?? 0) / 2, ry = node.ry ?? (node.h ?? 0) / 2; return [[[x - rx, y], [x + rx, y], [x, y - ry], [x, y + ry]]]; }
  if (node?.shape === 'rect') { const { x = 0, y = 0, w = 0, h = 0 } = node; return [[[x, y], [x + w, y], [x + w, y + h], [x, y + h]]]; }
  return [0, 1].map(index => (node?.children || []).flatMap(child => pointStreams(child)[index] || []));
};
const centred = points => { const x = points.reduce((sum, point) => sum + point[0], 0) / points.length, y = points.reduce((sum, point) => sum + point[1], 0) / points.length, scale = Math.sqrt(points.reduce((sum, point) => sum + (point[0] - x) ** 2 + (point[1] - y) ** 2, 0) / points.length) || 1; return { x, y, scale, points: points.map(point => [(point[0] - x) / scale, (point[1] - y) / scale]) }; };
/** Similarity comparison: translation, rotation, mirror and even scale disappear; a skew does not. */
const matchingTransforms = (left, right) => {
  if (left.length !== right.length || !left.length) return false;
  const leftFit = centred(left), rightFit = centred(right), a = leftFit.points, b = rightFit.points, fits = [];
  for (const flip of [1, -1]) {
    let dot = 0, cross = 0;
    for (let i = 0; i < a.length; i++) { const x = a[i][0] * flip, y = a[i][1]; dot += x * b[i][0] + y * b[i][1]; cross += x * b[i][1] - y * b[i][0]; }
    const angle = Math.atan2(cross, dot), c = Math.cos(angle), s = Math.sin(angle);
    let worst = 0;
    for (let i = 0; i < a.length; i++) { const x = a[i][0] * flip, y = a[i][1], dx = x * c - y * s - b[i][0], dy = x * s + y * c - b[i][1]; worst = Math.max(worst, Math.hypot(dx, dy)); }
    if (worst <= .015) fits.push({ flip, c, s, scale: rightFit.scale / leftFit.scale });
  }
  return fits;
};
const matchesPoints = (left, right) => matchingTransforms(left, right).length > 0;
const matchesHandles = (left, right, transforms) => {
  if (left.length !== right.length) return false;
  return transforms.some(({ flip, c, s, scale }) => left.every((point, index) => {
    const other = right[index]; if (!point || !other) return point === other;
    const x = point[0] * flip * scale, y = point[1] * scale;
    return Math.hypot(x * c - y * s - other[0], x * s + y * c - other[1]) <= Math.max(.01, Math.hypot(other[0], other[1]) * .01);
  }));
};
const shifted = (points, at, backwards) => points.map((_, index) => points[(at + (backwards ? -index : index) + points.length * 2) % points.length]);
export function samePart(a, b) {
  if (!equalForm(a, b)) return false;
  const left = pointStreams(a), right = pointStreams(b);
  if (a?.shape === 'pen' && a.closed) return right[0].length ? [...right[0].keys()].some(at => { const anchors = shifted(right[0], at, false), reverse = shifted(right[0], at, true), fit = matchingTransforms(left[0], anchors), reverseFit = matchingTransforms(left[0], reverse); return (fit.length && matchesHandles(left[1], right[1], fit)) || (reverseFit.length && matchesHandles(left[1], right[1], reverseFit)); }) : false;
  const transforms = matchingTransforms(left[0], right[0]);
  return transforms.length > 0 && matchesHandles(left[1] || [], right[1] || [], transforms);
}

/** What every copy of a part has in common, cheap to compare: its kind, and how far its points are from their middle. */
const kindOf = node => isStack(node) ? kindOf(bodyOf(node)) : node?.shape === 'pen' ? `p${node.pts?.length || 0}${node.closed ? 'z' : ''}` : node?.shape || `g${node?.op || 'union'}(${(node?.children || []).map(kindOf).join()})`;
const farOf = node => {
  if (isStack(node)) return farOf(bodyOf(node));
  if (node?.shape !== 'pen') return (node?.children || []).flatMap(farOf);
  const points = node.pts || [], x = points.reduce((sum, point) => sum + point.x, 0) / points.length, y = points.reduce((sum, point) => sum + point.y, 0) / points.length, away = points.map(point => Math.hypot(point.x - x, point.y - y)).sort((a, b) => a - b), size = away.at(-1) || 1;
  return away.map(value => value / size);
};
/** samePart for many comparisons in one run; nodes can change afterwards */
export const partMatcher = () => {
  const kinds = new WeakMap(), fars = new WeakMap(), get = (map, make, node) => { let value = map.get(node); if (value === undefined) { value = make(node); map.set(node, value); } return value; };
  return (a, b) => {
    if (get(kinds, kindOf, a) !== get(kinds, kindOf, b)) return false;
    const far = get(fars, farOf, a), other = get(fars, farOf, b); return far.every((value, i) => Math.abs(value - other[i]) <= .03) && samePart(a, b);
  };
};
const related = (a, b, left, right, same) => {
  if (sameSet(a, b)) return true; let shared = 0;
  for (const part of left) if (!plain(part.node) && right.some(other => same(part.node, other.node)) && ++shared >= 2) return true;
  return false;
};
/** The parts of another icon that a part can be, in order: with twins on both sides the first is the first. Empty when it is not clear which one is meant. */
const counterpart = (part, own, parts, same) => {
  const there = parts.filter(other => same(part.node, other.node)); if (!there.length) return null;
  const twins = own.filter(other => same(part.node, other.node)); return twins.length === there.length ? there[twins.indexOf(part)] : null;
};

/** Return changed copies; library input remains safe for undo/history to own. */
export function shareName(glyph, node, others, { carried } = {}) {
  const name = node?.name; if (automaticName(name)) return [];
  const result = [], same = partMatcher(), own = partRecords(glyph), part = own.find(each => each.node === node); if (!part) return [];
  for (const other of others || []) {
    const parts = partRecords(other), found = counterpart(part, own, parts, same); if (!found) continue;
    const old = partName(other, found); if (!automaticName(old) && !carried?.(other, old, found) || !related(glyph, other, own, parts, same)) continue;
    const next = clone(other); renamePart(next, found, name); result.push(next);
  }
  return result;
}

/** Fill only editor-made names, preferring the newest supplied icon. */
export function takeNames(glyph, others) {
  const own = partRecords(glyph), targets = own.filter(part => automaticName(partName(glyph, part))); if (!targets.length) return 0;
  const same = partMatcher(), peers = (others || []).map(other => [other, partRecords(other)]).filter(([other, parts]) => related(glyph, other, own, parts, same)), found = [];
  for (const target of targets) for (const [other, parts] of peers) {
    const source = counterpart(target, own, parts, same), name = source && partName(other, source); if (!name || automaticName(name)) continue;
    found.push([target, name]); break;
  }
  for (const [target, name] of found) renamePart(glyph, target, name);
  return found.length;
}
