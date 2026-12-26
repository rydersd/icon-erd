import { OPERAND_KEYS } from './boolean-ops.js';
import { ap, apv, mul } from './affine.js';
import { localAxis } from './own-mirror.js';
import { lineDirection } from './mirror-line.js';

export const LIMITS = { all: 6, each: 3, copies: 200 };
const clone = value => structuredClone(value);
const ownerKeys = ['name', 'edge', 'hidden', ...OPERAND_KEYS];
const present = (node, key) => node[key] != null;

/** Only these one-child unions are modifier wrappers. Ordinary groups stay ordinary groups. */
export const isStack = node => node?.stack === true && node.op === 'union' && node.children?.length === 1;
export function bodyOf(node) { let body = node; while (isStack(body)) body = body.children[0]; return body; }

/** Modifiers are evaluated from the shape outwards. Old mirror Arrays still read as mirrors. */
export function stackOf(node) {
  const nodes = []; let at = node;
  while (at) { nodes.unshift(at); if (!isStack(at)) break; at = at.children[0]; }
  return nodes.flatMap(holder => {
    const out = [];
    if (holder.symmetry?.mirror) out.push({ node: holder, kind: 'mirror', value: holder.symmetry, legacy: false });
    if (holder.array?.kind === 'mirror') out.push({ node: holder, kind: 'mirror', value: holder.array, legacy: true });
    else if (holder.array) out.push({ node: holder, kind: 'array', value: holder.array, legacy: false });
    return out;
  });
}

/** Values that describe the whole object ride on its outer wrapper. */
export function transferToWrapper(node) {
  const wrapper = { op: 'union', stack: true, children: [node] };
  for (const key of ownerKeys) if (present(node, key)) { wrapper[key] = node[key]; delete node[key]; }
  if (node.pulses && !node.pulses.along) { wrapper.pulses = node.pulses; delete node.pulses; }
  return wrapper;
}
const restoreOwner = (node, owner) => {
  for (const key of ownerKeys) if (present(owner, key)) node[key] = clone(owner[key]);
  if (owner.pulses && !owner.pulses.along) node.pulses = clone(owner.pulses);
  return node;
};

const put = (node, kind, value) => {
  if (kind === 'mirror' && !node.symmetry && !node.array) { node.symmetry = clone(value); return node; }
  if (kind === 'array' && !node.array) { node.array = clone(value); return node; }
  const wrapper = transferToWrapper(node);
  if (kind === 'mirror') wrapper.symmetry = clone(value); else wrapper.array = clone(value);
  return wrapper;
};

/** Add one outer modifier. Mirror then Array uses the old, compact node form. */
export function addModifier(node, kind, value) {
  if (!node || !['mirror', 'array'].includes(kind)) return node;
  return put(node, kind, value);
}

const ownerOf = node => {
  let at = node, owner = {};
  while (at) {
    for (const key of ownerKeys) if (present(at, key) && !present(owner, key)) owner[key] = at[key];
    if (at.pulses && !at.pulses.along && !owner.pulses) owner.pulses = at.pulses;
    if (!isStack(at)) break; at = at.children[0];
  }
  return owner;
};
const bareOf = node => {
  const bare = clone(bodyOf(node)); delete bare.symmetry; delete bare.array;
  return restoreOwner(bare, ownerOf(node));
};
const nodeMatrix = node => {
  const t = node?.transform; if (!t || (!(+t.rotate) && (t.scaleX == null || +t.scaleX === 1) && (t.scaleY == null || +t.scaleY === 1) && !t.flipX && !t.flipY)) return [1, 0, 0, 1, 0, 0];
  const [x, y] = t.origin || [12, 12], sx = (t.scaleX == null ? 1 : +t.scaleX) * (t.flipX ? -1 : 1), sy = (t.scaleY == null ? 1 : +t.scaleY) * (t.flipY ? -1 : 1), a = (+t.rotate || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return [c * sx, s * sx, -s * sy, c * sy, x - (c * sx * x - s * sy * y), y - (s * sx * x + c * sy * y)];
};
const framesOf = node => {
  const out = new Map();
  const walk = (at, parent) => { const full = mul(parent, nodeMatrix(at)); out.set(at, { full, parent }); for (const child of at.children || []) walk(child, full); };
  walk(node, [1, 0, 0, 1, 0, 0]); return out;
};
const axisOf = value => value.axis ? { x: value.axis.x ?? 12, y: value.axis.y ?? 12, angle: value.axis.angle || 0 } : { x: value.x ?? 12, y: value.y ?? 12, angle: value.angle || 0 };
const canvasAngle = (mirror, direction) => mirror === 'y' ? Math.atan2(direction.y, direction.x) * 180 / Math.PI : Math.atan2(direction.x, -direction.y) * 180 / Math.PI;
const mirrorIn = (value, source, target) => {
  const mirror = value.mirror || value.axis, axis = axisOf(value), point = ap(source, axis), direction = apv(source, lineDirection(mirror, axis.angle));
  return { mirror, rotate: 1, axis: localAxis(mirror, target, point, canvasAngle(mirror, direction)), ...(value.off ? { off: true } : {}) };
};
const rebuild = (node, entries) => {
  const frames = framesOf(node), base = bareOf(node); let out = base;
  for (const entry of entries) {
    const direct = entry.kind === 'mirror' ? !out.symmetry && !out.array : !out.array;
    const target = entry.kind === 'mirror' ? direct ? nodeMatrix(out) : [1, 0, 0, 1, 0, 0] : [1, 0, 0, 1, 0, 0];
    const source = entry.kind === 'mirror' ? frames.get(entry.node)?.full || [1, 0, 0, 1, 0, 0] : frames.get(entry.node)?.parent || [1, 0, 0, 1, 0, 0];
    out = put(out, entry.kind, entry.kind === 'mirror' ? mirrorIn(entry.value, source, target) : entry.value);
  }
  return out;
};

export function removeModifier(node, index) {
  const entries = stackOf(node); if (index < 0 || index >= entries.length) return node;
  return rebuild(node, entries.filter((_, i) => i !== index));
}
export function moveModifier(node, from, to) {
  const entries = stackOf(node); if (from < 0 || from >= entries.length || to < 0 || to >= entries.length || from === to) return node;
  const [entry] = entries.splice(from, 1); entries.splice(to, 0, entry); return rebuild(node, entries);
}

const copies = array => !array || array.off || array.kind === 'mirror' ? 1 : (array.kind === 'grid' ? array.count * (array.rows || 1) : array.count) || 1;
export const copiesIn = node => stackOf(node).reduce((count, entry) => count * (entry.kind === 'array' ? copies(entry.value) : entry.value.off ? 1 : 2), 1);
export function whyFull(node, kind) {
  const all = stackOf(node), ofKind = all.filter(entry => entry.kind === kind).length;
  if (all.length >= LIMITS.all) return 'Six is the most.';
  if (ofKind >= LIMITS.each) return `Three ${kind === 'mirror' ? 'mirrors' : 'arrays'} is the most.`;
  if (copiesIn(node) * (kind === 'mirror' ? 2 : 3) > LIMITS.copies) return 'That would be more than 200 copies.';
  return null;
}
