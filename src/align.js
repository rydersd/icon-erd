/** Align and distribute: what moves how far. A box is { x0, y0, x1, y1 } on the canvas; an anchor is a box without size. */
const r4 = v => Math.round(v * 1e4) / 1e4 || 0;
export const WAYS = { left: ['x', 0], center: ['x', .5], right: ['x', 1], top: ['y', 0], middle: ['y', .5], bottom: ['y', 1] };
/**
 * A move { dx, dy } for each box. Several align to their common edge or middle, one alone to `frame`. With `together`,
 * all boxes move by the same amount so their common box aligns to `frame`; without a frame they stay put. With
 * `distribute`, three or more spread evenly by that edge and the outermost stay; null when there are too few. `pixel`
 * puts each aligned line on a whole unit.
 */
export function alignMoves(boxes, way, { distribute = false, pixel = false, together = false, frame = null } = {}) {
  const [axis, part] = WAYS[way], at = box => box[axis + 0] + (box[axis + 1] - box[axis + 0]) * part, whole = v => pixel ? Math.round(v) : v, move = by => axis === 'x' ? { dx: r4(by), dy: 0 } : { dx: 0, dy: r4(by) };
  if (together) {
    if (!frame) return boxes.map(() => move(0));
    const around = { [axis + 0]: Math.min(...boxes.map(box => box[axis + 0])), [axis + 1]: Math.max(...boxes.map(box => box[axis + 1])) };
    return boxes.map(() => move(whole(at(frame)) - at(around)));
  }
  if (distribute) {
    if (boxes.length < 3) return null; const order = boxes.map((box, i) => [at(box), i]).sort((a, b) => a[0] - b[0]), first = whole(order[0][0]), step = (whole(order.at(-1)[0]) - first) / (order.length - 1), out = [];
    order.forEach(([was, i], k) => { out[i] = move(whole(first + step * k) - was); }); return out;
  }
  const around = boxes.length > 1 || !frame ? { [axis + 0]: Math.min(...boxes.map(box => box[axis + 0])), [axis + 1]: Math.max(...boxes.map(box => box[axis + 1])) } : frame, target = whole(at(around));
  return boxes.map(box => move(target - at(box)));
}
