/**
 * Corner or smooth, for the anchors of a pen path. The two handles of a smooth point are in line and turn together. A point
 * whose handles are out of line, or that is marked `broken`, is a corner: each handle moves alone.
 */
const r4 = v => Math.round(v * 1e4) / 1e4 || 0;
const size = v => Math.hypot(v[0], v[1]);
const along = (v, length) => { const l = size(v); return [r4(v[0] / l * length), r4(v[1] / l * length)]; };
const opposite = { in: 'out', out: 'in' };
const IN_LINE = Math.cos(2 * Math.PI / 180);
const has = (point, side) => Array.isArray(point[side]) && size(point[side]) > 1e-6;

export const isLinked = point => !point.broken && has(point, 'in') && has(point, 'out') && -(point.in[0] * point.out[0] + point.in[1] * point.out[1]) >= IN_LINE * size(point.in) * size(point.out);
/** the sides of an anchor that have a line: the ends of an open path have one */
export const sidesOf = (node, i) => ['in', 'out'].filter(side => node.closed || (side === 'in' ? i > 0 : i < node.pts.length - 1));
export function isSmooth(node, i) { const sides = sidesOf(node, i), point = node.pts[i]; return sides.length === 2 ? isLinked(point) : sides.some(side => has(point, side)); }

/** `start` with one handle dragged to v; closer to the anchor than `near` that handle goes, and the other stays as it was. `at` is where the pointer is, before snapping */
export function turnArm(start, side, v, near = 0, at = v) {
  const point = { ...start }, other = opposite[side], length = size(v);
  if (size(at) < Math.min(near, has(start, side) ? size(start[side]) / 2 : near) || !length) { delete point[side]; return point; }
  point[side] = [r4(v[0]), r4(v[1])]; if (isLinked(start)) point[other] = along([-v[0], -v[1]], size(start[other]));
  return point;
}

/** whether the step from v to `next` goes over the anchor itself, which would turn the handle over */
export const overAnchor = (v, next) => { const step = [next[0] - v[0], next[1] - v[1]]; return v[0] * next[0] + v[1] * next[1] <= 0 && Math.abs(v[0] * next[1] - v[1] * next[0]) < .05 * size(step); };

const neighbour = (node, i, side) => node.pts[(i + (side === 'in' ? -1 : 1) + node.pts.length) % node.pts.length];
const toward = (node, i, side) => { const next = neighbour(node, i, side), at = node.pts[i]; return [next.x - at.x, next.y - at.y]; };
function untag(node, i) { delete node.pts[i].r; delete node.pts[i].corner; if (!Array.isArray(node.roundingAnchors)) return; node.roundingAnchors = node.roundingAnchors.filter(index => index !== i); }

export function makeCorner(node, i) { const point = node.pts[i]; delete point.in; delete point.out; delete point.broken; }
/** handles in line: the ones there keep their length, a missing one gets a third of its line */
export function makeSmooth(node, i) {
  const point = node.pts[i], sides = sidesOf(node, i), unit = v => size(v) > 1e-6 ? [v[0] / size(v), v[1] / size(v)] : [0, 0], less = (a, b) => [a[0] - b[0], a[1] - b[1]];
  let way = [0, 0]; // from the incoming side to the outgoing side
  if (has(point, 'in') && has(point, 'out')) { way = less(unit(point.out), unit(point.in)); if (size(way) < 1e-6) way = [-point.out[1], point.out[0]]; }
  else if (has(point, 'out')) way = point.out; else if (has(point, 'in')) way = less([0, 0], point.in);
  else way = sides.length === 2 ? less(toward(node, i, 'out'), toward(node, i, 'in')) : sides[0] === 'out' ? toward(node, i, 'out') : less([0, 0], toward(node, i, 'in'));
  if (size(way) < 1e-6) return false;
  for (const side of sides) { const length = has(point, side) ? size(point[side]) : size(toward(node, i, side)) / 3; if (length > 1e-6) point[side] = along(side === 'out' ? way : less([0, 0], way), length); }
  delete point.broken; untag(node, i); return true;
}

const polar = ([x, y]) => ({ angle: Math.atan2(-y, x) * 180 / Math.PI, length: size([x, y]) });
const vector = ({ angle, length }) => [r4(Math.cos(angle * Math.PI / 180) * length), r4(-Math.sin(angle * Math.PI / 180) * length)];
/** a handle with its angle and length rounded to one decimal */
export const tenths = v => { const { angle, length } = polar(v); return vector({ angle: Math.round(angle * 10) / 10, length: Math.round(length * 10) / 10 }); };
/**
 * Sets the angle (degrees, counterclockwise) or the length of a handle. `map` turns a handle into what is seen on the canvas
 * and `back` undoes that; both are the identity for a path that is not transformed.
 */
export function setArm(node, i, side, change, map = v => v, back = v => v) {
  const start = node.pts[i], aim = toward(node, i, side), base = has(start, side) ? start[side] : size(aim) > 1e-6 ? along(aim, size(aim) / 3) : [side === 'in' ? -1 : 1, 0];
  const next = { ...polar(map(base)), ...change }; node.pts[i] = turnArm(start, side, next.length > 0 ? back(vector(next)) : [0, 0]);
}
