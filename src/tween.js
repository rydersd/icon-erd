// The shapes between two keyframes. Parts are paired by layer id. A part whose two drawings have the same make-up moves;
// any other part keeps its first drawing until the next keyframe.
// The easing and point matching are here; Array copies reuse their recipe helpers.
import { arrayMatrices, middleOf, ownCopy, translateNode } from './array.js';
import { OPERAND_KEYS, isUnion } from './boolean-ops.js';

/** how far along the way (0 to 1) at each moment between two keyframes */
export const EASES = {
  smooth: t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2,
  even: t => t,
  in: t => t * t,
  out: t => 1 - (1 - t) ** 2,
  spring: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
};

const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** for each of the fewer points, the point of the longer path it belongs to: in order, and as near as possible */
function partners(few, many, closed) {
  const slack = many.length - few.length, cost = few.map(() => []), via = few.map(() => []);
  few.forEach((point, i) => { for (let extra = 0; extra <= slack; extra++) {
    const own = closed && !i && extra ? Infinity : far(point, many[i + extra]); let best = i ? Infinity : 0, from = 0;
    if (i) for (let before = 0; before <= extra; before++) if (cost[i - 1][before] < best) { best = cost[i - 1][before]; from = before; }
    cost[i][extra] = best + own; via[i][extra] = from;
  } });
  const at = []; let extra = cost.at(-1).indexOf(Math.min(...cost.at(-1)));
  for (let i = few.length - 1; i >= 0; i--) { at[i] = i + extra; extra = via[i][extra]; }
  return at;
}
/** the same line with points put in where the longer path has more; past the end of an open line they wait at its end */
function filled(node, many) {
  const few = node.pts, at = partners(few, many, node.closed), pts = [], shorter = new Map();
  const wait = (point, count) => { for (let i = 0; i < count; i++) pts.push({ x: point.x, y: point.y }); };
  if (!node.closed) wait(few[0], at[0]);
  few.forEach((point, i) => {
    const last = i === few.length - 1, from = at[i], to = last ? many.length : at[i + 1], count = to - from - 1;
    pts.push({ ...point, ...(shorter.has(i) ? { in: shorter.get(i) } : {}) }); if (!count) return;
    if (last && !node.closed) { const { out, ...end } = point; pts[pts.length - 1] = end; wait(point, count); return; }
    const steps = Array.from({ length: count + 1 }, (_, k) => far(many[from + k], many[(from + k + 1) % many.length])), whole = steps.reduce((sum, step) => sum + step, 0);
    const next = few[(i + 1) % few.length], start = [point.x, point.y], end = [next.x, next.y], out = point.out || [0, 0], into = next.in || [0, 0], straight = !point.out && !next.in;
    let curve = [start, [start[0] + out[0], start[1] + out[1]], [end[0] + into[0], end[1] + into[1]], end], done = 0, walked = 0;
    for (let k = 0; k < count; k++) {
      walked += steps[k]; const reach = whole ? walked / whole : (k + 1) / (count + 1), t = done < 1 ? (reach - done) / (1 - done) : 0; done = reach;
      if (straight) { const [x, y] = mid(start, end, reach); pts.push({ x, y }); continue; }
      const [a, b, c, d] = curve, ab = mid(a, b, t), bc = mid(b, c, t), cd = mid(c, d, t), abc = mid(ab, bc, t), bcd = mid(bc, cd, t), here = mid(abc, bcd, t);
      pts.at(-1).out = [ab[0] - a[0], ab[1] - a[1]]; pts.push({ x: here[0], y: here[1], in: [abc[0] - here[0], abc[1] - here[1]], out: [bcd[0] - here[0], bcd[1] - here[1]] }); curve = [here, bcd, cd, d];
    }
    if (!straight) { const rest = [curve[2][0] - end[0], curve[2][1] - end[1]]; if (last) pts[0].in = rest; else shorter.set(i + 1, rest); }
  });
  return { ...node, pts, ...(Array.isArray(node.roundingAnchors) ? { roundingAnchors: node.roundingAnchors.map(index => at[index]) } : {}) };
}
const NO = Symbol('does not match');
/** a difference here means there is no way between the two */
const MAKEUP = new Set(['shape', 'op', 'kind', 'axis', 'closed', 'paint', 'pts', 'children', 'symmetry', 'array', 'off']);
/** these count or name something, so they have no halfway */
const WHOLE = new Set(['count', 'rows', 'columns', 'sides', 'points']), FIXED = new Set(['roundingAnchors', 'component']);
const START = { in: () => [0, 0], out: () => [0, 0], rotate: () => 0, scaleX: () => 1, scaleY: () => 1, opacity: () => 1, transform: ({ origin }) => ({ rotate: 0, scaleX: 1, scaleY: 1, ...(origin ? { origin } : {}) }) };
const plain = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const hex = value => typeof value === 'string' && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value) ? `#${value.slice(1).split('').map((part, index, parts) => parts.length === 3 ? part + part : part).join('')}`.toLowerCase() : null;
const mixHex = (a, b, t) => `#${[0, 2, 4].map(at => Math.round(parseInt(a.slice(at + 1, at + 3), 16) + (parseInt(b.slice(at + 1, at + 3), 16) - parseInt(a.slice(at + 1, at + 3), 16)) * t).toString(16).padStart(2, '0')).join('')}`;
function needsPivot(node) {
  const transform = node.transform;
  return !transform?.origin && (!!transform?.rotate || transform?.scaleX != null && transform.scaleX !== 1 || transform?.scaleY != null && transform.scaleY !== 1);
}
/** SVG path text has no halfway, so its copies are not worth taking apart */
const hasPathText = node => node.children ? node.children.some(hasPathText) : node.shape === 'path';
/** a node with an Array as the shapes that Detach makes of it; null when that takes more than the recipe */
function expandedNode(node, parent) {
  const places = arrayMatrices(node?.array); if (!places) return [node]; if (hasPathText(node)) return null;
  const turns = ['around', 'mirror'].includes(node.array.kind), middle = middleOf(node);
  if (turns && (!middle || needsPivot(node))) return null;
  const own = structuredClone(node); delete own.array;
  const copies = places.slice(1).map(place => ownCopy(node, place, middle || [0, 0], translateNode));
  if (parent && isUnion(parent)) return [own, ...copies];
  const whole = { op: 'union', ...(node.name && parent ? { name: node.name } : {}), children: [own, ...copies] };
  for (const key of OPERAND_KEYS) { if (node[key] != null) whole[key] = node[key]; for (const part of whole.children) delete part[key]; }
  return [whole];
}
function expandedChildren(children, parent) {
  let changed = false; const out = [];
  for (const node of children) {
    const parts = expandedNode(node, parent); if (!parts) return null;
    changed ||= parts.length !== 1 || parts[0] !== node; out.push(...parts);
  }
  return changed ? out : null;
}

function blend(a, b, t, key, parentA, parentB) {
  if (FIXED.has(key)) return a;
  if (key === 'pulses') {
    if (!plain(a) || !plain(b)) return a;
    return { ...a, x: blend(a.x, b.x, t, 'x'), y: blend(a.y, b.y, t, 'y'), grow: blend(a.grow, b.grow, t, 'grow') };
  }
  if (['color', 'strokeColor', 'fillColor'].includes(key)) {
    const from = hex(a), to = hex(b);
    if (from && to) return mixHex(from, to, t);
  }
  if (key === 'colorToken' && (a !== b || hex(parentA?.color) !== hex(parentB?.color))) return undefined;
  if (key === 'fillToken' && (a !== b || hex(parentA?.fillColor) !== hex(parentB?.fillColor))) return undefined;
  if (key === 'strokeToken' && (a !== b || hex(parentA?.strokeColor) !== hex(parentB?.strokeColor))) return undefined;
  if (a === undefined && b !== undefined && START[key]) a = START[key](b);
  if (b === undefined && a !== undefined && START[key]) b = START[key](a);
  if (typeof a === 'number' && typeof b === 'number') return WHOLE.has(key) ? Math.round(a + (b - a) * t) : a + (b - a) * t;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length === b.length) {
      const out = a.map((value, index) => blend(value, b[index], t)); if (!out.includes(NO)) return out;
    }
    if (key === 'children') {
      const from = expandedChildren(a, parentA), to = expandedChildren(b, parentB);
      if (from || to) return blend(from || a, to || b, t, key, parentA, parentB);
    }
    return MAKEUP.has(key) ? NO : a;
  }
  if (plain(a) && plain(b)) {
    if (a.pts?.length && b.pts?.length && !a.closed === !b.closed) { if (a.pts.length < b.pts.length) a = filled(a, b.pts); else if (b.pts.length < a.pts.length) b = filled(b, a.pts); }
    const out = {};
    for (const name of new Set([...Object.keys(a), ...Object.keys(b)])) { const value = blend(a[name], b[name], t, name, a, b); if (value === NO) return NO; if (value !== undefined) out[name] = value; }
    return out;
  }
  return MAKEUP.has(key) && (a || null) !== (b || null) ? NO : a;
}

/** `all` is false when a part, or the icon itself, switches instead of moving */
export function between(a, b, t) {
  const next = new Map(b.layers.map(layer => [layer.id, layer])), out = {}; let all = a.layers.length === b.layers.length;
  const mix = (from, to, key) => { const value = blend(from, to, t, key); if (value !== NO) return value; all = false; return from; };
  for (const key of Object.keys(a)) if (key !== 'layers') out[key] = mix(a[key], b[key], key);
  if (!a.symmetry !== !b.symmetry) all = false;
  out.layers = a.layers.map(layer => { if (next.has(layer.id)) return mix(layer, next.get(layer.id)); all = false; return layer; });
  return { drawing: out, all };
}
