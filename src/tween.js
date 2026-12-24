// The shapes between two keyframes. Parts are paired by layer id. A part whose two drawings have the same make-up moves;
// any other part keeps its first drawing until the next keyframe.
const NO = Symbol('does not match');
/** a difference here means there is no way between the two */
const MAKEUP = new Set(['shape', 'op', 'kind', 'axis', 'closed', 'paint', 'pts', 'children', 'symmetry', 'array']);
const START = { in: () => [0, 0], out: () => [0, 0], rotate: () => 0, scaleX: () => 1, scaleY: () => 1, opacity: () => 1, transform: ({ origin }) => ({ rotate: 0, scaleX: 1, scaleY: 1, ...(origin ? { origin } : {}) }) };
const plain = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function blend(a, b, t, key) {
  if (a === undefined && b !== undefined && START[key]) a = START[key](b);
  if (b === undefined && a !== undefined && START[key]) b = START[key](a);
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * t;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return MAKEUP.has(key) ? NO : a;
    const out = a.map((value, index) => blend(value, b[index], t)); return out.includes(NO) ? NO : out;
  }
  if (plain(a) && plain(b)) {
    const out = {};
    for (const name of new Set([...Object.keys(a), ...Object.keys(b)])) { const value = blend(a[name], b[name], t, name); if (value === NO) return NO; if (value !== undefined) out[name] = value; }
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
