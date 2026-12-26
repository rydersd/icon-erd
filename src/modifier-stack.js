import { OPERAND_KEYS } from './boolean-ops.js';
import { ap, apv, inv } from './affine.js';
import { legacySymmetry, localAxis, unevenScale } from './own-mirror.js';
import { lineDirection } from './mirror-line.js';

export const LIMITS = { all: 6, each: 3, copies: 200 };
const clone = value => structuredClone(value), r4 = value => Math.round(value * 1e4) / 1e4;
const ownKeys = ['op', 'stack', 'children', 'symmetry', 'transform', 'array', 'pulses']; // of a wrapper itself; all else is about the whole
const ownerKeys = ['name', 'edge', 'hidden', ...OPERAND_KEYS];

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

/** a node's own turn and size as a matrix; a node that is turned has its origin pinned before it gets here */
const matrixOf = t => {
  const [x, y] = t.origin || [12, 12], sx = (t.scaleX == null ? 1 : +t.scaleX) * (t.flipX ? -1 : 1), sy = (t.scaleY == null ? 1 : +t.scaleY) * (t.flipY ? -1 : 1), a = (+t.rotate || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return [c * sx, s * sx, -s * sy, c * sy, x - (c * sx * x - s * sy * y), y - (s * sx * x + c * sy * y)];
};
/** a mirror or array in another space, where it does the same; a grid stays level and an Array around keeps its direction */
const through = (M, { kind, value, ...rest }) => {
  if (kind === 'array') { const at = ap(M, { x: value.x ?? 12, y: value.y ?? 12 }), a = (value.angle || 0) * Math.PI / 180, dir = apv(M, { x: Math.cos(a), y: Math.sin(a) }); return { ...rest, kind, value: { ...value, x: r4(at.x), y: r4(at.y), ...(value.kind === 'row' ? { angle: r4((Math.atan2(dir.y, dir.x) * 180 / Math.PI + 360) % 360), spacing: r4(value.spacing * Math.hypot(dir.x, dir.y)) } : {}) } }; }
  const { x = 12, y = 12, angle = 0 } = value.axis || {}, dir = apv(M, lineDirection(value.mirror, angle)), turned = value.mirror === 'y' ? Math.atan2(dir.y, dir.x) : Math.atan2(dir.x, -dir.y);
  const { oneSided, ...kept } = value; // a side of the canvas means nothing in another space: the side it is drawn on stays
  return { ...rest, kind, value: { ...kept, ...(oneSided ? { half: true } : {}), axis: localAxis(value.mirror, [1, 0, 0, 1, 0, 0], ap(M, { x, y }), turned * 180 / Math.PI) } };
};
/** What is done to the shape, from the inside out: mirrors, arrays, and the turns in between. `counted`: a member of the stack. */
function stepsOf(node) {
  const nodes = []; for (let at = node; at; at = isStack(at) ? at.children[0] : null) nodes.unshift(at);
  return nodes.flatMap(({ symmetry, transform, array }) => [
    ...(symmetry ? [{ kind: 'mirror', value: symmetry, counted: !!symmetry.mirror }] : []), ...(transform ? [{ kind: 'turn', value: transform }] : []),
    ...(array ? [array.kind === 'mirror' ? { kind: 'mirror', value: { ...legacySymmetry(array), ...(array.off ? { off: true } : {}) }, counted: true } : { kind: 'array', value: array, counted: true }] : []),
  ]);
}
/** The shape with these steps, in as few nodes as possible: one node holds a mirror, a turn and an array, in that order. The shape itself stays the same object; `node` is used up. */
function build(node, steps) {
  steps = clone(steps);
  const owner = {}, take = (at, keys) => { for (const key of keys) if (at[key] != null) { owner[key] ??= at[key]; delete at[key]; } if (at.pulses && !at.pulses.along) { owner.pulses ??= at.pulses; delete at.pulses; } };
  let at = node; while (isStack(at)) { take(at, Object.keys(at).filter(key => !ownKeys.includes(key))); at = at.children[0]; } take(at, ownerKeys); delete at.symmetry; delete at.transform; delete at.array;
  for (const step of steps) {
    const key = { mirror: 'symmetry', turn: 'transform', array: 'array' }[step.kind];
    if (step.kind === 'mirror' && step.counted && at.transform && !at.symmetry && !at.array && !step.value.oneSided && !unevenScale(at)) { at.symmetry = through(inv(matrixOf(at.transform)), step).value; continue; }
    if (at.array || step.kind !== 'array' && at.transform || step.kind === 'mirror' && at.symmetry) at = { op: 'union', stack: true, children: [at] };
    at[key] = step.value;
  }
  return Object.assign(at, owner);
}

/** One more on top; `value` is in the space of the node's parent. */
export const addModifier = (node, kind, value) => build(node, [...stepsOf(node), { kind, value, counted: true }]);
export function removeModifier(node, index) {
  const steps = stepsOf(node), gone = steps.filter(step => step.counted)[index]; return gone ? build(node, steps.filter(step => step !== gone)) : node;
}
/** Another place in the order. Lines and centers stay where they are on the canvas. */
export function moveModifier(node, from, to) {
  const steps = stepsOf(node), all = steps.filter(step => step.counted); if (!all[from] || !all[to] || from === to) return node;
  let step = all[from]; const at = steps.indexOf(step), end = steps.indexOf(all[to]), out = to > from, crossed = out ? steps.slice(at + 1, end + 1) : steps.slice(end, at).reverse();
  for (const { kind, value } of crossed) if (kind === 'turn') step = through(out ? matrixOf(value) : inv(matrixOf(value)), step);
  steps.splice(at, 1); steps.splice(end, 0, step); return build(node, steps);
}

const copies = array => (array.kind === 'grid' ? array.count * (array.rows || 1) : array.count) || 1;
/** hidden ones count too: their eye can show them at any time */
export const copiesIn = node => stackOf(node).reduce((count, entry) => count * (entry.kind === 'array' ? copies(entry.value) : 2), 1);
/** a wrapper that holds more than its shape, or nothing, is an ordinary group from then on */
export function tidyStacks(glyph) {
  const walk = node => { if (node?.stack && node.children?.length !== 1) delete node.stack; for (const child of node?.children || []) walk(child); };
  for (const layer of glyph.layers) walk(layer.node);
}
/** why there is no room for another; `takesOver`: the mirror of the icon becomes one of its own first */
export function whyFull(node, kind, takesOver = false) {
  const all = stackOf(node), ofKind = all.filter(entry => entry.kind === kind).length + (takesOver && kind === 'mirror' ? 1 : 0);
  if (all.length + (takesOver ? 1 : 0) >= LIMITS.all) return 'Six is the most.';
  if (ofKind >= LIMITS.each) return `Three ${kind === 'mirror' ? 'mirrors' : 'arrays'} is the most.`;
  if (copiesIn(node) * (takesOver ? 2 : 1) * (kind === 'mirror' ? 2 : 3) > LIMITS.copies) return 'That would be more than 200 copies.';
  return null;
}
