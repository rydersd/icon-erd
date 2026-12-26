import test from 'node:test';
import assert from 'node:assert/strict';
import { evenWave, isWave } from '../src/even-wave.js';

const ID = [1, 0, 0, 1, 0, 0], near = (a, b, by = 2e-3) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);
const line = (pts, more = {}) => ({ shape: 'pen', name: 'air', closed: false, pts: pts.map(([x, y, arms = {}]) => ({ x, y, ...arms })), ...more });
/** drawn by hand: uneven gaps, uneven heights, handles that lean */
const drawn = () => line([[2, 10.4, { out: [1, -1] }], [5, 6, { in: [-1, 0.3], out: [2, 0] }], [11, 11, { in: [-1.5, 0], out: [1, 0.2] }], [14, 6.6, { in: [-1, 0], out: [1, 0] }], [20, 10, { in: [-2, 0.5] }]]);

test('crests and troughs get equal gaps and equal heights, and the ends keep their place along the line', () => {
  const node = drawn(); assert.equal(evenWave(node, ID), true); assert.deepEqual(node.pts.map(p => p.x), [2, 6.5, 11, 15.5, 20]);
  const low = node.pts[0].y, high = node.pts[1].y; near(low, (10.4 + 11 + 10) / 3); near(high, (6 + 6.6) / 2); assert.deepEqual(node.pts.map(p => p.y), [low, high, low, high, low]);
});
test('the handles follow a sine: level at every crest, all of one length, and none past an end', () => {
  const node = drawn(); evenWave(node, ID); const { pts } = node; assert.equal(pts[0].in, undefined); assert.equal(pts.at(-1).out, undefined);
  for (const [i, p] of pts.entries()) { if (i) { near(p.in[0], -.3642 * 4.5); near(p.in[1], 0); } if (i < 4) { near(p.out[0], .3642 * 4.5); near(p.out[1], 0); } }
  const a = pts[0], b = pts[1], mid = (a.y - b.y) / 2; for (const t of [.1, .25, .5, .8]) { const at = k => (1 - t) ** 3 * a[k] + 3 * (1 - t) ** 2 * t * (a[k] + a.out['xy'.indexOf(k)]) + 3 * (1 - t) * t * t * (b[k] + b.in['xy'.indexOf(k)]) + t ** 3 * b[k]; near(at('y'), b.y + mid + mid * Math.cos(Math.PI * (at('x') - a.x) / 4.5), .02); }
});
test('an end that stops halfway up stays halfway, half a gap from its neighbor', () => {
  const node = line([[0, 8], [3, 6], [8, 10], [12, 6.2], [14, 8.1]]); evenWave(node, ID); const xs = node.pts.map(p => p.x), gap = 14 / 3; xs.forEach((x, i) => near(x, [0, gap / 2, gap * 1.5, gap * 2.5, 14][i])); near(node.pts[0].y, (node.pts[1].y + node.pts[2].y) / 2); near(node.pts[0].y, node.pts[4].y); assert.ok(node.pts[0].out[1] < 0 && node.pts[0].out[0] > 0, 'it leaves uphill');
});
test('the wave is measured as it is shown: a slope, a turned or stretched shape', () => {
  const tilt = 30 * Math.PI / 180, M = [Math.cos(tilt) * 2, Math.sin(tilt) * 2, -Math.sin(tilt) * 1.5, Math.cos(tilt) * 1.5, 3, 4], node = drawn(); assert.equal(evenWave(node, M), true);
  const shown = node.pts.map(p => ({ x: M[0] * p.x + M[2] * p.y + M[4], y: M[1] * p.x + M[3] * p.y + M[5] })), gaps = shown.slice(2).map((p, i) => Math.hypot(p.x - shown[i].x, p.y - shown[i].y)); for (const gap of gaps) near(gap, gaps[0], .01);
  const almost = line([[2, 10], [5, 6.2], [9, 10.3], [14, 6.6]]); evenWave(almost, ID); near(almost.pts[0].y, almost.pts[2].y); near(almost.pts[1].y, almost.pts[3].y);
});
test('it does nothing a second time, and only takes a wave', () => {
  const node = drawn(); evenWave(node, ID); const once = structuredClone(node); assert.equal(evenWave(node, ID), false); assert.deepEqual(node, once);
  assert.equal(isWave(drawn(), ID), true); for (const other of [line([[0, 0], [5, 5], [10, 0]]), line([[0, 0], [3, 3], [6, 5], [9, 6]]), line([[0, 0], [5, 0], [10, 0], [15, 0]]), { ...drawn(), closed: true }, line([[0, 0], [6, 5], [3, 0], [9, 5]]), { shape: 'rect', x: 0, y: 0, w: 2, h: 2 }, { op: 'union', children: [] }]) { const had = structuredClone(other); assert.equal(isWave(other, ID), false, JSON.stringify(other)); assert.equal(evenWave(other, ID), false); assert.deepEqual(other, had); }
});
test('marks on the points stay', () => {
  const node = drawn(); node.pts[1].corner = { style: 'round', size: 1 }; node.array = { kind: 'row', count: 3 }; evenWave(node, ID); assert.deepEqual(node.pts[1].corner, { style: 'round', size: 1 }); assert.equal(node.array.count, 3);
});
test('a level wave stays level, wherever it begins and however short it is', () => {
  const at = ys => line(ys.map((y, i) => [2 + i * 3, y])); for (const ys of [[12, 8, 16, 8, 16, 12], [12, 8, 16, 12], [8, 16, 8, 16, 8, 16], [8, 16, 8, 16], [16, 8, 16, 8, 16], [12, 8, 16, 8, 16, 8, 12]]) {
    const node = at(ys); assert.equal(isWave(node, ID), true, String(ys)); evenWave(node, ID); node.pts.forEach((p, i) => near(p.y, ys[i], .01)); near(node.pts[0].x, 2); near(node.pts.at(-1).x, 2 + (ys.length - 1) * 3);
  }
});
