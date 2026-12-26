/** Pulses: a shape streams out along a straight path. Every moment follows from the time in the loop, so nothing is simulated or stored. */
import { itemsOf, listsItems } from './layer-objects.js';
import { isUnion } from './boolean-ops.js';

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const round = value => Math.round(value * 1e4) / 1e4;
const active = pulses => !!pulses && !pulses.off;
export const pulsing = node => active(node?.pulses);

/** where each pulse is, and how visible, at `progress` (0 to 1) through the loop */
export function pulsePlaces(pulses, progress) {
  if (!active(pulses)) return [];
  const { count, runs, grow, x, y } = pulses;
  return Array.from({ length: count }, (_, i) => {
    const u = ((i / count + progress * runs) % 1 + 1) % 1;
    const opacity = u < .25 ? u / .25 : u > 2 / 3 ? (1 - u) / (1 / 3) : 1;
    return { x: u * x, y: u * y, scale: 1 + grow * u, opacity };
  });
}

/** the visible pieces of a pulse travelling along a line */
export function pulseSpans(pulses, progress) {
  if (!active(pulses) || !pulses.along) return [];
  const { count, runs, length } = pulses;
  return Array.from({ length: count }, (_, i) => {
    const u = ((i / count + progress * runs) % 1 + 1) % 1, head = u * (1 + length);
    let from = clamp(head - length, 0, 1), to = clamp(head, 0, 1), visible = to - from;
    if (!(visible > 0)) return null;
    if (pulses.reverse) [from, to] = [1 - to, 1 - from];
    return { from, to, opacity: Math.min(1, visible / (length / 2)) };
  }).filter(Boolean);
}

/** the places as matrices, growing about `middle`; null without pulses. In a moment, `place` is that of one pulse and `at` the time for all of them. */
export function pulseMatrices(pulses, middle) {
  if (!active(pulses) || pulses.along) return null;
  return (pulses.place ? [pulses.place] : pulsePlaces(pulses, pulses.at ?? 0)).map(({ x, y, scale }) => [scale, 0, 0, scale, x + middle.x * (1 - scale), y + middle.y * (1 - scale)]);
}

const within = node => node ? [node, ...(node.children || []).flatMap(within)] : [];
export const hasPulses = glyph => !!glyph?.layers?.some(layer => within(layer.node).some(pulsing));

/** a path whose pulse can travel on its own centerline */
export function isLine(node) {
  if (!node) return false;
  if (node.shape) return ((node.shape === 'pen' || node.shape === 'polyline') && node.closed !== true) || node.shape === 'line' || node.shape === 'arc';
  return isUnion(node) && !!node.children?.length && node.children.every(isLine);
}

/** `room`: how far it is from the shape to the right edge */
export const newPulses = (room = 10, along = false) => ({ count: along ? 1 : 3, runs: 1, grow: 0, x: clamp(Math.floor(room), 3, 10), y: 0, ...(along ? { along: true, length: .3 } : {}) });

export function changePulses(pulses, change) {
  const next = { ...pulses, ...change };
  next.count = clamp(Math.round(next.count), 1, 8);
  next.runs = clamp(Math.round(next.runs), 1, 4);
  next.grow = clamp(round(next.grow), 0, 2);
  next.x = round(Number.isFinite(next.x) ? next.x : 0);
  next.y = round(Number.isFinite(next.y) ? next.y : 0);
  if (next.along) next.length = clamp(round(Number.isFinite(next.length) ? next.length : .3), .1, .9);
  return next;
}

export function validatePulses(pulses) {
  if (!pulses || typeof pulses !== 'object' || Array.isArray(pulses)
    || !Number.isInteger(pulses.count) || pulses.count < 1 || pulses.count > 8
    || !Number.isInteger(pulses.runs) || pulses.runs < 1 || pulses.runs > 4
    || !Number.isFinite(pulses.grow) || pulses.grow < 0 || pulses.grow > 2
    || !Number.isFinite(pulses.x) || !Number.isFinite(pulses.y)
    || pulses.along != null && pulses.along !== true
    || pulses.length != null && (!Number.isFinite(pulses.length) || pulses.length < .1 || pulses.length > .9)
    || pulses.along && pulses.length == null
    || pulses.reverse != null && typeof pulses.reverse !== 'boolean'
    || pulses.off != null && typeof pulses.off !== 'boolean') throw Error('invalid pulses');
}

/** One moment: a layer of its own for each pulse, because each has its own opacity. Inside a group they move without fading, because the group is drawn as one. Without pulses it is the glyph itself. */
export function pulsesAt(glyph, progress) {
  if (!hasPulses(glyph)) return glyph;
  const ids = new Set(glyph.layers.map(layer => layer.id)), idFor = (layer, name) => { let id = `${layer.id}-${name}`; while (ids.has(id)) id += '-'; ids.add(id); return id; };
  const timed = node => pulsing(node) ? { ...inner(node), pulses: { ...node.pulses, at: progress } } : inner(node), inner = node => node.children ? { ...node, children: node.children.map(timed) } : node;
  const withoutPulses = node => { const { pulses, ...rest } = inner(node); return rest; };
  return { ...glyph, layers: glyph.layers.flatMap(layer => {
    if (!within(layer.node).some(pulsing)) return [layer];
    const items = itemsOf(layer), list = listsItems(layer), still = items.filter(node => !pulsing(node)).map(inner);
    const holding = node => list ? { ...layer.node, children: [node] } : node;
    const moving = items.flatMap((node, at) => !pulsing(node) ? [] : node.pulses.along
      ? pulseSpans(node.pulses, progress).map((travel, i) => ({ ...layer, id: idFor(layer, `pulse-${at}-${i}`), opacity: (layer.opacity ?? 1) * travel.opacity, travel: { from: travel.from, to: travel.to }, node: holding(withoutPulses(node)) }))
      : pulsePlaces(node.pulses, progress).map((place, i) => ({ ...layer, id: idFor(layer, `pulse-${at}-${i}`), opacity: (layer.opacity ?? 1) * place.opacity, node: holding({ ...inner(node), pulses: { ...node.pulses, place } }) })));
    return [...moving, ...(still.length ? [{ ...layer, node: list ? { ...layer.node, children: still } : still[0] }] : [])];
  }) };
}
