/**
 * An array repeats one shape or group: `node.array`. Only the original is in the recipe; the copies are made when the icon
 * is drawn. Positions are in the space of the node's parent, so the copies follow the original when it is moved or turned.
 */
export const ARRAY_KINDS = ['row', 'grid', 'around', 'mirror'];
export const MOST = { count: 24, rows: 8, copies: 64 };
export const ANGLE_STEP = 15, SPACING_STEP = .5;
const round = v => Math.round(v * 1e4) / 1e4, clamp = (v, low, high) => Math.min(high, Math.max(low, v));

/** one matrix [a, b, c, d, tx, ty] for each place, the original first; null when there is nothing to repeat */
export function arrayMatrices(array) {
  if (!array) return null;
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
export const repeats = node => !!arrayMatrices(node?.array);

/** the array a shape starts with: a row of three, far enough apart not to touch */
export function newArray(bounds, center) {
  const size = bounds ? bounds[2] : 4;
  return { kind: 'row', count: 3, rows: 2, spacing: clamp(Math.ceil((size + 1.5) / SPACING_STEP) * SPACING_STEP, 1, 24), angle: 0, sweep: 360, x: round(center.x), y: round(center.y) };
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
  for (const key of ['spacing', 'angle', 'sweep', 'x', 'y']) if (array[key] != null && !Number.isFinite(array[key])) throw Error('invalid array');
  if (array.kind === 'grid' && array.count * (array.rows ?? 1) > MOST.copies) throw Error('an array has too many copies');
}
/** an array inside something that is moved or scaled as a whole */
export function placeArray(node, { dx = 0, dy = 0, scale = 1 }) {
  const a = node?.array; if (!a) return;
  if (a.x != null) a.x = round(a.x * scale + dx); if (a.y != null) a.y = round(a.y * scale + dy); if (a.spacing != null) a.spacing = round(a.spacing * scale);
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
