import test from 'node:test';
import assert from 'node:assert/strict';
import paper from 'paper/dist/paper-core.js';
import { closesAt, fitStroke, recognize } from '../src/freehand.js';
import { reshape } from '../src/reshape.js';
import { penPath } from '../src/pen-slice.js';

new paper.Project();
let seed = 1; const noise = by => { seed = seed * 16807 % 2147483647; return (seed / 2147483647 - .5) * 2 * by; };
/** a hand: many points along a polyline or function, with tremor */
const hand = (path, by = .05, step = .15) => { const n = Math.ceil(path.length / step); return Array.from({ length: n + 1 }, (_, i) => { const p = path.getPointAt(Math.min(path.length, i * path.length / n)); return { x: p.x + noise(by), y: p.y + noise(by) }; }); };
const poly = (pts, closed = false) => new paper.Path({ insert: false, segments: pts, closed }), curve = segments => new paper.Path({ insert: false, segments: segments.map(([p, i, o]) => new paper.Segment(p, i, o)) });
const grid = p => ({ x: Math.round(p.x), y: Math.round(p.y) }), xy = pts => pts.map(p => [p.x, p.y]), off = (pts, path, closed = false) => { const got = penPath(paper, { pts, closed }); let worst = 0; for (let i = 0; i <= 60; i++) { const p = got.getPointAt(got.length * i / 60); worst = Math.max(worst, path.getNearestPoint(p).getDistance(p)); } return worst; };

test('a hand-drawn line becomes two points, a corner stays a corner, both on the grid', () => {
  assert.deepEqual(fitStroke(hand(poly([[3, 4], [19, 6]])), { snap: grid }), [{ x: 3, y: 4 }, { x: 19, y: 6 }]);
  assert.deepEqual(fitStroke(hand(poly([[4, 18], [12, 5], [20, 18]])), { snap: grid }), [{ x: 4, y: 18 }, { x: 12, y: 5 }, { x: 20, y: 18 }]);
});
test('a curve is smooth, close to the hand, and has few anchors', () => {
  const path = curve([[[3, 12], null, [3, -8]], [[12, 12], [-3, 8], [3, -8]], [[21, 12], [-3, 8], null]]), pts = fitStroke(hand(path), {});
  assert.ok(pts.length <= 6, `${pts.length} anchors`); assert.ok(off(pts, path) < .3); for (const p of pts.slice(1, -1)) assert.ok(p.in && p.out && Math.abs(p.in[0] * p.out[1] - p.in[1] * p.out[0]) < .02 * Math.hypot(...p.in) * Math.hypot(...p.out) + .01);
});
test('a stroke that comes back to its start is closed, also when it runs past it', () => {
  const round = hand(new paper.Path.Circle({ center: [12, 12], radius: 6, insert: false })), end = closesAt(round, .8); assert.ok(end > round.length * .8); assert.equal(closesAt(hand(poly([[3, 3], [20, 3]])), .8), -1);
  const pts = fitStroke(round.slice(0, end + 1), { closed: true }); assert.ok(pts.length >= 3 && pts.length <= 8, `${pts.length}`); assert.ok(off(pts, new paper.Path.Circle({ center: [12, 12], radius: 6, insert: false }), true) < .35);
  const over = [...round, ...round.slice(1, 6)], cut = closesAt(over, .8); assert.ok(cut >= round.length - 8 && cut < over.length);
  const box = hand(poly([[5, 5], [19, 5], [19, 17], [5, 17], [5, 5]])); assert.deepEqual(xy(fitStroke(box.slice(0, closesAt(box, .8) + 1), { closed: true, snap: grid })).sort().join(' '), [[5, 5], [19, 5], [19, 17], [5, 17]].sort().join(' '));
  const middle = hand(poly([[12, 5], [19, 5], [19, 17], [5, 17], [5, 5], [12, 5]])); assert.equal(fitStroke(middle, { closed: true, snap: grid }).length, 4); // starting in the middle of a side leaves no anchor there
});
test('tiny strokes and strokes that collapse on the grid do not make broken paths', () => {
  assert.equal(fitStroke([{ x: 5, y: 5 }, { x: 5.1, y: 5.1 }], { snap: grid }), null); assert.equal(fitStroke([{ x: 5, y: 5 }], {}), null);
});
test('holding recognizes a line, an arc, a circle, an ellipse and a rectangle, and nothing else', () => {
  const kind = path => recognize(paper, hand(path, .12))?.kind;
  assert.equal(kind(poly([[3, 4], [19, 8]])), 'line'); assert.equal(kind(new paper.Path.Arc({ from: [4, 14], through: [12, 6], to: [20, 14], insert: false })), 'arc');
  assert.equal(kind(new paper.Path.Circle({ center: [12, 12], radius: 6, insert: false })), 'circle'); assert.equal(kind(new paper.Path.Ellipse({ center: [12, 12], radius: [9, 4], insert: false })), 'ellipse'); assert.equal(kind(poly([[5, 5], [19, 5], [19, 14], [5, 14], [5, 5]])), 'rect');
  assert.equal(kind(poly([[4, 4], [10, 18], [14, 4], [20, 18]])), undefined); assert.equal(kind(poly([[4, 18], [12, 4], [20, 18], [4, 18]])), undefined);
});
test('a held shape is on the grid and follows the Pencil', () => {
  const circle = recognize(paper, hand(new paper.Path.Circle({ center: [12.2, 11.9], radius: 5.8, insert: false }), .1), { snap: grid, step: 1 }); assert.deepEqual(circle.node({ x: 18, y: 12 }, { x: 18, y: 12 }), { shape: 'circle', cx: 12, cy: 12, r: 6 }); assert.equal(circle.node({ x: 18, y: 12 }, { x: 20, y: 12 }).r, 8);
  const rect = recognize(paper, hand(poly([[5, 5], [19, 5], [19, 14], [5, 14], [5, 5]]), .1), { snap: grid, step: 1 }); assert.deepEqual(rect.node({ x: 5, y: 5 }, { x: 5, y: 5 }), { shape: 'rect', x: 5, y: 5, w: 14, h: 9 }); assert.deepEqual(rect.node({ x: 5, y: 5 }, { x: 3, y: 4 }), { shape: 'rect', x: 3, y: 4, w: 16, h: 10 });
  const line = recognize(paper, hand(poly([[3, 4], [19, 8]]), .1), { snap: grid, step: 1 }); assert.deepEqual(line.node({ x: 19, y: 8 }, { x: 19, y: 12 }).pts, [{ x: 3, y: 4 }, { x: 19, y: 12 }]);
  const arc = recognize(paper, hand(new paper.Path.Arc({ from: [4, 14], through: [12, 6], to: [20, 14], insert: false }), .05), { snap: grid, step: 1 }), node = arc.node({ x: 20, y: 14 }, { x: 20, y: 14 }); assert.deepEqual([xy(node.pts)[0], xy(node.pts).at(-1)], [[4, 14], [20, 14]]); assert.ok(off(node.pts, new paper.Path.Circle({ center: [12, 14], radius: 8, insert: false })) < .5);
});
const pen = (pts, closed = false, more = {}) => ({ shape: 'pen', name: 'p', closed, pts: pts.map(([x, y]) => ({ x, y })), ...more });
test('drawing over the middle of a line replaces just that part', () => {
  const node = pen([[2, 12], [22, 12]]); assert.equal(reshape(paper, node, hand(curve([[[8, 12], null, [2, -5]], [[16, 12], [-2, -5], null]]), .02), { reach: .6 }), true);
  const [first, second] = node.pts, last = node.pts.at(-1); assert.deepEqual([first.x, first.y, last.x, last.y], [2, 12, 22, 12]); assert.ok(Math.abs(second.x - 8) < .3 && Math.abs(second.y - 12) < .01); const path = penPath(paper, node); assert.ok(path.bounds.y < 9.5); assert.ok(path.getNearestPoint([5, 12]).getDistance([5, 12]) < .01 && path.getNearestPoint([19, 12]).getDistance([19, 12]) < .01);
  const back = pen([[2, 12], [22, 12]]); reshape(paper, back, hand(curve([[[16, 12], null, [-2, -5]], [[8, 12], [2, -5], null]]), .02), { reach: .6 }); assert.ok(penPath(paper, back).bounds.y < 9.5); assert.deepEqual([back.pts[0].x, back.pts.at(-1).x], [2, 22]);
});
test('a stroke that leaves an open line replaces the end it goes towards', () => {
  const node = pen([[2, 12], [12, 12], [22, 12]], false, { roundingAnchors: [0, 1, 2] }); assert.equal(reshape(paper, node, hand(poly([[12, 12], [16, 13], [20, 20]]), .02), { reach: .6, snap: grid }), true); assert.deepEqual(xy(node.pts).slice(0, 2), [[2, 12], [12, 12]]); assert.deepEqual(xy(node.pts).at(-1), [20, 20]); assert.deepEqual(node.roundingAnchors, [0, 1]);
  const other = pen([[2, 12], [22, 12]]); reshape(paper, other, hand(poly([[12, 12], [4, 20]]), .02), { reach: .6, snap: grid }); assert.deepEqual([xy(other.pts)[0], xy(other.pts).at(-1)], [[4, 20], [22, 12]]);
});
test('a closed shape is reshaped on the side the stroke is on, wherever its path starts', () => {
  for (const turn of [0, 1, 2, 3]) {
    const corners = [[5, 5], [19, 5], [19, 17], [5, 17]], node = pen([...corners.slice(turn), ...corners.slice(0, turn)], true); assert.equal(reshape(paper, node, hand(curve([[[8, 5], null, [1, -3]], [[16, 5], [-1, -3], null]]), .02), { reach: .6 }), true);
    const path = penPath(paper, node); assert.equal(node.closed, true); assert.ok(path.bounds.y < 4 && path.bounds.y > 2); assert.ok(Math.abs(path.bounds.bottom - 17) < .01); assert.ok(path.contains([12, 4]) && path.contains([6, 16]) && path.contains([18, 16]));
  }
  const node = pen([[5, 5], [19, 5], [19, 17], [5, 17]], true), before = structuredClone(node); assert.equal(reshape(paper, node, hand(poly([[12, 5], [12, 1]]), .02), { reach: .6 }), false); assert.deepEqual(node, before);
});
