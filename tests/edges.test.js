import test from 'node:test';
import assert from 'node:assert/strict';
import { between, edgeLine, extend, makeParallel, makeSquare, pulledWith, pullsAt, slideWith, withoutEdges } from '../src/edges.js';

const ONE = [1, 0, 0, 1, 0, 0], pen = (pts, closed = false) => ({ shape: 'pen', name: 'path', closed, pts: pts.map(([x, y, more]) => ({ x, y, ...more })) }), edge = (node, index, M = ONE) => ({ node, index, M });
const near = (a, b, by = 2e-3) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`), place = (node, i, [x, y]) => { near(node.pts[i].x, x); near(node.pts[i].y, y); };
/** a handle: open at the top, its sides a little apart in direction and its bottom askew */
const HANDLE = () => pen([[8, 6], [10, 14], [14.5, 14.5], [12.5, 6]]);

test('parallel: the first edge stays, a loose end stays, and the corner slides along the bottom', () => {
  const node = HANDLE(), bottom = edgeLine(edge(node, 1)).angle; assert.ok(makeParallel([edge(node, 0), edge(node, 2)])); near(between(edge(node, 0), edge(node, 2)), 0, .01); place(node, 0, [8, 6]); place(node, 1, [10, 14]); place(node, 3, [12.5, 6]); near(edgeLine(edge(node, 1)).angle, bottom, .02); assert.equal(makeParallel([edge(node, 0), edge(node, 2)]), false);
});
test('a right angle at both ends of the bottom, and the sides keep their direction', () => {
  const node = HANDLE(); makeParallel([edge(node, 0), edge(node, 2)]); const side = edgeLine(edge(node, 0)).angle, result = makeSquare([edge(node, 1)]); assert.deepEqual(result, { changed: true, ends: 2, of: 2 }); near(between(edge(node, 0), edge(node, 1)), 90, .01); near(between(edge(node, 2), edge(node, 1)), 90, .01); near(edgeLine(edge(node, 0)).angle, side, .02); place(node, 0, [8, 6]); place(node, 3, [12.5, 6]); assert.equal(makeSquare([edge(node, 1)]).changed, false);
});
test('between sides that are not parallel only one end becomes square, and that is reported', () => {
  const node = pen([[4, 4], [5, 14], [14, 13], [18, 4]]), result = makeSquare([edge(node, 1)]); assert.deepEqual(result, { changed: true, ends: 1, of: 2 }); near(Math.max(between(edge(node, 0), edge(node, 1)), between(edge(node, 2), edge(node, 1))), 90, .01);
});
test('two edges become square to each other, neighbors around their corner', () => {
  const corner = pen([[4, 4], [4, 12], [13, 14]]); assert.ok(makeSquare([edge(corner, 0), edge(corner, 1)]).changed); near(between(edge(corner, 0), edge(corner, 1)), 90, .01); place(corner, 1, [4, 12]); near(edgeLine(edge(corner, 1)).length, Math.hypot(9, 2));
  const one = pen([[2, 2], [10, 2]]), other = pen([[5, 5], [6, 15]]); makeSquare([edge(one, 0), edge(other, 0)]); near(between(edge(one, 0), edge(other, 0)), 90, .01); place(other, 0, [5.5, 10 - Math.hypot(1, 10) / 2]); assert.equal(makeSquare([edge(one, 0)]).ends, 0);
});
test('three sides at once: each goes to the closer of parallel and square', () => {
  const node = HANDLE(); assert.ok(makeSquare([edge(node, 0), edge(node, 1), edge(node, 2)]).changed); near(between(edge(node, 0), edge(node, 2)), 0, .01); near(between(edge(node, 0), edge(node, 1)), 90, .01);
  const box = pen([[4, 4], [15, 5], [14, 16], [3, 14]], true); makeSquare([0, 1, 2, 3].map(i => edge(box, i))); for (const i of [1, 3]) near(between(edge(box, 0), edge(box, i)), 90, .02); near(between(edge(box, 0), edge(box, 2)), 0, .02);
});
test('edges of paths that are turned and scaled are compared as they look', () => {
  const turned = [Math.cos(.4) * 2, Math.sin(.4) * 2, -Math.sin(.4), Math.cos(.4), 3, -2], one = pen([[2, 2], [10, 3]]), other = pen([[1, 1], [4, 5]]); assert.ok(makeParallel([edge(one, 0), edge(other, 0, turned)])); near(between(edge(one, 0), edge(other, 0, turned)), 0, .02);
});
test('a curve turns as a whole, and nothing turns over', () => {
  const line = pen([[2, 2], [2, 12]]), curve = pen([[10, 12, { out: [2, -3] }], [11, 2, { in: [2, 3] }]]), way = Math.sign(curve.pts[1].y - curve.pts[0].y); makeParallel([edge(line, 0), edge(curve, 0)]); near(curve.pts[0].x, curve.pts[1].x); assert.equal(Math.sign(curve.pts[1].y - curve.pts[0].y), way); near(Math.hypot(...curve.pts[0].out), Math.hypot(2, 3)); assert.ok(curve.pts[0].out[0] > 0);
});
test('an end does not run away along a line that is almost in the same direction', () => {
  const node = pen([[2, 2], [12, 2], [22, 3], [22, 12]]); makeParallel([edge(node, 2), edge(node, 1)]); for (const { x, y } of node.pts) assert.ok(x > -8 && x < 32 && y > -8 && y < 32);
});
test('without an edge a closed path opens, an open one is divided, and single points go', () => {
  const box = { ...pen([[0, 0], [10, 0], [10, 10], [0, 10]], true), roundingAnchors: [0, 2] }, [open] = withoutEdges(box, [1]); assert.equal(open.closed, false); assert.deepEqual(open.pts.map(({ x, y }) => [x, y]), [[10, 10], [0, 10], [0, 0], [10, 0]]); assert.deepEqual(open.roundingAnchors, [2]); assert.equal(open.name, 'path');
  assert.deepEqual(withoutEdges(box, [0, 2]).map(({ name, pts }) => [name, pts.map(({ x, y }) => [x, y])]), [['path 1', [[10, 0], [10, 10]]], ['path 2', [[0, 10], [0, 0]]]]);
  const line = pen([[0, 0, { out: [1, 1] }], [5, 0, { in: [-1, 1] }], [9, 0], [12, 0]]); assert.deepEqual(withoutEdges(line, [0]).map(({ pts }) => pts), [[{ x: 5, y: 0 }, { x: 9, y: 0 }, { x: 12, y: 0 }]]); assert.equal(withoutEdges(line, [1]).length, 2); assert.deepEqual(withoutEdges(pen([[0, 0], [5, 0]]), [0]), []);
});
test('an end goes along the line of its edge, and the other end stays', () => {
  const node = pen([[8, 6], [9, 10], [14, 10]]), pulled = pulledWith({ ...edge(node, 0), end: 0 }, []); assert.equal(pulled.length, 1); near(pulled[0].way.x, -1 / Math.hypot(1, 4)); assert.equal(extend(pulled, Math.hypot(1, 4)), Math.hypot(1, 4)); place(node, 0, [7, 2]); place(node, 1, [9, 10]); near(edgeLine(edge(node, 0)).angle, 104.04, .01);
  extend(pulled, 0); place(node, 0, [8, 6]); const by = extend(pulled, -50); near(by, .1 - Math.hypot(1, 4)); assert.ok(node.pts[0].y < 10 && node.pts[0].y > 9.8);
});
test('sides that face the same way go together, so the end between them stays square', () => {
  const node = pen([[8, 6], [10, 14], [14.5, 14.5], [12.5, 6]]); makeParallel([edge(node, 0), edge(node, 2)]); makeSquare([edge(node, 1)]); const sides = [edge(node, 0), edge(node, 2)], lengths = sides.map(e => edgeLine(e).length);
  extend(pulledWith({ ...sides[0], end: 1 }, sides), 2); sides.forEach((e, i) => near(edgeLine(e).length, lengths[i] + 2)); near(between(edge(node, 0), edge(node, 1)), 90, .02); place(node, 0, [8, 6]); place(node, 3, [12.5, 6]);
  const box = pen([[4, 4], [10, 4], [10, 10], [4, 10]], true), all = [0, 1, 2, 3].map(i => edge(box, i)); extend(pulledWith({ ...all[0], end: 1 }, all), 3); assert.deepEqual(box.pts.map(({ x, y }) => [x, y]), [[4, 4], [13, 4], [13, 10], [4, 10]]);
  const line = pen([[2, 2], [5, 2], [9, 2]]), both = [edge(line, 0), edge(line, 1)]; extend(pulledWith({ ...both[1], end: 1 }, both), 1); assert.deepEqual(line.pts.map(({ x }) => x), [2, 5, 10]);
});
test('a curve goes on in the direction it has at its end, and a turned path as it looks', () => {
  const curve = pen([[2, 10, { out: [0, -4] }], [8, 4, { in: [-3, 0] }]]); extend(pulledWith({ ...edge(curve, 0), end: 1 }, []), 2); place(curve, 1, [10, 4]); assert.deepEqual(curve.pts[1].in, [-3, 0]);
  const half = pen([[2, 10, { out: [0, -4] }], [5, 2]]), was = Math.atan2(2 - 6, 5 - 2); extend(pulledWith({ ...edge(half, 0), end: 1 }, []), 5); place(half, 1, [8, -2]); near(Math.atan2(half.pts[1].y - 6, half.pts[1].x - 2), was);
  const M = [0, 2, -2, 0, 5, 5], turned = pen([[1, 1], [4, 1]]); extend(pulledWith({ ...edge(turned, 0, M), end: 1 }, []), 2); place(turned, 1, [5, 1]);
});
test('points slide along the lines beside them, each along its own, and one between them goes along', () => {
  const node = pen([[7, 6], [9, 16], [12, 17], [15, 16], [17, 6]]), moved = [1, 2, 3].map(index => ({ node, index, M: ONE, from: { ...node.pts[index] }, pulls: pullsAt(node, index, ONE, i => i === 0 || i === 4) })); assert.deepEqual(moved.map(p => p.pulls.length), [1, 0, 1]); const angles = [0, 3].map(i => edgeLine(edge(node, i)).angle), reach = Math.hypot(2, 10);
  const slid = slideWith(moved, moved[0].pulls[0]); extend(slid, reach / 9); extend(slid, reach / 5); place(node, 1, [9.4, 18]); place(node, 3, [14.6, 18]); place(node, 2, [12.4, 19]); [0, 3].forEach((i, k) => near(edgeLine(edge(node, i)).angle, angles[k], .01)); near(extend(slid, -99), .1 - reach);
});
test('points whose lines run against each other go the same way', () => {
  const node = pen([[4, 2], [4, 10], [10, 10], [10, 18]]), moved = [1, 2].map(index => ({ node, index, M: ONE, from: { ...node.pts[index] }, pulls: pullsAt(node, index, ONE, i => i === 0 || i === 3) })), slid = slideWith(moved, moved[0].pulls[0]); extend(slid, 3); place(node, 1, [4, 13]); place(node, 2, [10, 13]); near(extend(slid, 99), 7.9); place(node, 2, [10, 17.9]);
});
test('a curve is no line to slide along', () => {
  const node = pen([[2, 10, { out: [0, -4] }], [8, 4, { in: [-3, 0] }], [14, 4]]); assert.equal(pullsAt(node, 1, ONE, () => true).length, 1); assert.equal(pullsAt(node, 0, ONE, () => true).length, 0);
});
