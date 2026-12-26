/**
 * An array repeats one shape or group: `node.array`. Only the original is in the recipe; the copies are made when the icon
 * is drawn. Positions are in the space of the node's parent, so the copies follow the original when it is moved or turned.
 */
export const ARRAY_KINDS = ['row', 'grid', 'around', 'mirror'];
export const MOST = { count: 24, rows: 8, copies: 64 };
export const ANGLE_STEP = 15, SPACING_STEP = .5;
const round = v => Math.round(v * 1e4) / 1e4, clamp = (v, low, high) => Math.min(high, Math.max(low, v));
const number = (value, fallback = 0) => Number.isFinite(value) ? value : fallback;
const box = (x0, y0, x1, y1) => ({ x0: Math.min(x0, x1), y0: Math.min(y0, y1), x1: Math.max(x0, x1), y1: Math.max(y0, y1) });
const joined = (all, next) => !all ? next : !next ? all : box(Math.min(all.x0, next.x0), Math.min(all.y0, next.y0), Math.max(all.x1, next.x1), Math.max(all.y1, next.y1));
function rawBounds(node) {
  if (!node) return null;
  if (node.children) return node.children.reduce((all, child) => joined(all, rawBounds(child)), null);
  switch (node.shape) {
    case 'rect': case 'triangle': return box(number(node.x), number(node.y), number(node.x) + number(node.w, 1), number(node.y) + number(node.h, 1));
    case 'ellipse': return box(number(node.cx, 12) - Math.abs(number(node.rx, 1)), number(node.cy, 12) - Math.abs(number(node.ry, number(node.rx, 1))), number(node.cx, 12) + Math.abs(number(node.rx, 1)), number(node.cy, 12) + Math.abs(number(node.ry, number(node.rx, 1))));
    case 'circle': case 'polygon': case 'arc': {
      const radius = Math.abs(number(node.r, node.shape === 'circle' ? 1 : 6));
      return box(number(node.cx, 12) - radius, number(node.cy, 12) - radius, number(node.cx, 12) + radius, number(node.cy, 12) + radius);
    }
    case 'line': return box(number(node.x1), number(node.y1), number(node.x2), number(node.y2));
    case 'pen': return (node.pts || []).reduce((all, point) => Number.isFinite(point?.x) && Number.isFinite(point?.y) ? joined(all, box(point.x, point.y, point.x, point.y)) : all, null);
    case 'polyline': return (node.pts || []).reduce((all, point) => Array.isArray(point) && Number.isFinite(point[0]) && Number.isFinite(point[1]) ? joined(all, box(point[0], point[1], point[0], point[1])) : all, null);
    default: return null;
  }
}
/** the middle needed to turn or flip a detached copy without a drawing library */
export function middleOf(node) {
  const bounds = rawBounds(node); return bounds && [round((bounds.x0 + bounds.x1) / 2), round((bounds.y0 + bounds.y1) / 2)];
}

/** one matrix [a, b, c, d, tx, ty] for each place, the original first; null when there is nothing to repeat */
export function arrayMatrices(array) {
  if (!array || array.off) return null;
  const out = [], { kind, count = 1, rows = 1, spacing = 0, angle = 0, sweep = 360, x = 12, y = 12, axis = 'x' } = array;
  if (kind === 'mirror') {
    if (!angle) return [[1, 0, 0, 1, 0, 0], axis === 'y' ? [1, 0, 0, -1, 0, 2 * y] : [-1, 0, 0, 1, 2 * x, 0]];
    const t = (angle + (axis === 'y' ? 0 : 90)) * Math.PI / 90, c = Math.cos(t), s = Math.sin(t); return [[1, 0, 0, 1, 0, 0], [c, s, s, -c, x - x * c - y * s, y - x * s + y * c]];
  }
  if (kind === 'row') { const t = angle * Math.PI / 180; for (let i = 0; i < count; i++) out.push([1, 0, 0, 1, i * spacing * Math.cos(t), i * spacing * Math.sin(t)]); }
  else if (kind === 'grid') for (let r = 0; r < rows; r++) for (let c = 0; c < count; c++) out.push([1, 0, 0, 1, c * spacing, r * spacing]);
  else {
    const step = sweep >= 360 ? 360 / count : count > 1 ? sweep / (count - 1) : 0;
    for (let i = 0; i < count; i++) { const t = i * step * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); out.push([c, s, -s, c, x - x * c + y * s, y - x * s - y * c]); }
  }
  return out.length > 1 ? out : null;
}
/** a hidden Array counts as none for the tools */
export const hasArray = node => !!node?.array && !node.array.off;
export const repeats = node => !!arrayMatrices(node?.array);

/** the spacing at which the copies do not touch, for the size of the shape and the way the array goes */
export function roomySpacing(bounds, { kind = 'row', angle = 0 } = {}) {
  const [, , w, h] = bounds || [0, 0, 4, 4], t = angle * Math.PI / 180, size = kind === 'grid' ? Math.max(w, h) : Math.abs(Math.cos(t)) * w + Math.abs(Math.sin(t)) * h;
  return clamp(Math.ceil((size + 1.5) / SPACING_STEP - 1e-9) * SPACING_STEP, 1, 24);
}
/** the array a shape starts with: a row of three, far enough apart not to touch */
export function newArray(bounds, center) {
  return { kind: 'row', count: 3, rows: 2, spacing: roomySpacing(bounds), angle: 0, sweep: 360, x: round(center.x), y: round(center.y) };
}
/** the array with some values changed, each kept in its range */
export function changeArray(array, change) {
  const next = { ...array, ...change };
  next.count = clamp(Math.round(next.count), 2, next.kind === 'grid' ? MOST.rows : MOST.count); next.rows = clamp(Math.round(next.rows ?? 2), 1, MOST.rows);
  next.spacing = clamp(round(next.spacing), SPACING_STEP, 24); next.angle = ((Math.round(next.angle) % 360) + 360) % 360; next.sweep = clamp(Math.round(next.sweep), ANGLE_STEP, 360);
  return next;
}
export function validateArray(array) {
  const whole = (v, most) => Number.isInteger(v) && v >= 1 && v <= most;
  if (typeof array !== 'object' || !ARRAY_KINDS.includes(array.kind) || !whole(array.count, MOST.count) || array.rows != null && !whole(array.rows, MOST.rows)) throw Error('invalid array');
  if (array.kind === 'mirror' && !['x', 'y'].includes(array.axis)) throw Error('invalid array');
  if (array.off != null && typeof array.off !== 'boolean') throw Error('invalid array');
  for (const key of ['spacing', 'angle', 'sweep', 'x', 'y']) if (array[key] != null && !Number.isFinite(array[key])) throw Error('invalid array');
  if (array.kind === 'grid' && array.count * (array.rows ?? 1) > MOST.copies) throw Error('an array has too many copies');
}
/** an array inside something that is moved or scaled as a whole */
export function placeArray(node, { dx = 0, dy = 0, scale = 1 }) {
  const a = node?.array; if (!a) return;
  if (a.x != null) a.x = round(a.x * scale + dx); if (a.y != null) a.y = round(a.y * scale + dy); if (a.spacing != null) a.spacing = round(a.spacing * scale);
}
/** moves a recipe; only a shape made of SVG path text needs `translateD` */
export function translateNode(n, dx, dy, translateD, axisOf = symmetry => {
  const axis = symmetry?.axis || {}; return { x: number(axis.x, 12), y: number(axis.y, 12), angle: number(axis.angle) };
}) {
  if(n?.component) n.component.origin = [round(n.component.origin[0]+dx),round(n.component.origin[1]+dy)];
  if (!n) return;
  if (n.transform && Array.isArray(n.transform.origin)) n.transform.origin = [round(n.transform.origin[0] + dx), round(n.transform.origin[1] + dy)];
  if (n.symmetry && (n.symmetry.mirror || (n.symmetry.rotate || 1) > 1)) { const a = axisOf(n.symmetry); n.symmetry.axis = { x: round(a.x + dx), y: round(a.y + dy), angle: a.angle }; }
  if (n.children) { n.children.forEach(c => { placeArray(c, { dx, dy }); translateNode(c, dx, dy, translateD, axisOf); }); return; }
  switch (n.shape) {
    case 'rect': case 'triangle': n.x = round(n.x + dx); n.y = round(n.y + dy); break;
    case 'ellipse': case 'circle': case 'polygon': case 'arc': n.cx = round(n.cx + dx); n.cy = round(n.cy + dy); break;
    case 'line': n.x1 = round(n.x1 + dx); n.y1 = round(n.y1 + dy); n.x2 = round(n.x2 + dx); n.y2 = round(n.y2 + dy); break;
    case 'polyline': n.pts = n.pts.map(p => [round(p[0] + dx), round(p[1] + dy)].concat(p.length > 2 ? [p[2]] : [])); break;
    case 'pen': n.pts.forEach(q => { q.x = round(q.x + dx); q.y = round(q.y + dy); }); break;
    case 'path': try { n.d = translateD(n.d, dx, dy); } catch (e) {} break;
  }
}
/**
 * One copy as a shape of its own: the same recipe moved, turned or flipped to where the copy was. `middle` is what the node
 * turns around when its transform names no origin; `translate(node, dx, dy)` moves a recipe.
 */
export function ownCopy(node, [a, b, c, d, tx, ty], middle, translate) {
  const copy = structuredClone(node); delete copy.array; if (copy.name) copy.name += ' copy';
  const from = copy.transform?.origin?.length === 2 ? copy.transform.origin : middle, to = [round(a * from[0] + c * from[1] + tx), round(b * from[0] + d * from[1] + ty)];
  translate(copy, round(to[0] - from[0]), round(to[1] - from[1]));
  const flip = a * d - b * c < 0 ? a < 0 ? 'flipX' : 'flipY' : null, turn = Math.atan2(b, a) * 180 / Math.PI - (flip === 'flipX' ? 180 : 0);
  if (!flip && Math.abs(turn) < 1e-6 && !copy.transform) return copy;
  const t = copy.transform = { ...copy.transform, origin: to }, rotate = (flip ? -(t.rotate || 0) : t.rotate || 0) + turn;
  t.rotate = round(((rotate + 540) % 360) - 180); if (flip) t[flip] = !t[flip];
  return copy;
}
