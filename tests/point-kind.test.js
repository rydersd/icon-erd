import test from 'node:test';
import assert from 'node:assert/strict';
import { isLinked, isSmooth, makeCorner, makeSmooth, setArm, tenths, turnArm } from '../src/point-kind.js';

const path = (middle, closed = false) => ({ shape: 'pen', closed, pts: [{ x: 0, y: 0 }, { x: 6, y: 0, ...middle }, { x: 6, y: 6 }] });

test('handles in line are linked; a break or a bend makes each move alone', () => {
  assert.equal(isLinked({ in: [-3, 0], out: [1, 0] }), true);
  assert.equal(isLinked({ in: [-3, 0], out: [1, 0], broken: true }), false);
  assert.equal(isLinked({ in: [-3, 0], out: [0, 1] }), false);
  assert.equal(isLinked({ out: [1, 0] }), false);
});
test('turning a linked handle turns the other and keeps its length; near the point the handle goes and the other stays', () => {
  const start = { x: 6, y: 0, in: [-3, 0], out: [2, 0] };
  assert.deepEqual(turnArm(start, 'out', [0, 2], 0.5), { x: 6, y: 0, in: [0, -3], out: [0, 2] });
  assert.deepEqual(turnArm(start, 'out', [0.2, 0.2], 0.5), { x: 6, y: 0, in: [-3, 0] });
  assert.deepEqual(turnArm({ ...start, broken: true }, 'out', [0, 2], 0.5), { x: 6, y: 0, in: [-3, 0], out: [0, 2], broken: true });
  // a handle that is short to begin with can still be adjusted
  assert.deepEqual(turnArm({ x: 6, y: 0, out: [0.4, 0] }, 'out', [0.3, 0], 0.5), { x: 6, y: 0, out: [0.3, 0] });
});
test('smooth and corner', () => {
  const node = path({}); assert.equal(isSmooth(node, 1), false); makeSmooth(node, 1); assert.equal(isSmooth(node, 1), true);
  const { in: a, out: b } = node.pts[1]; assert.ok(Math.abs(a[0] * b[1] - a[1] * b[0]) < 1e-3); assert.ok(Math.abs(Math.hypot(...a) - 2) < 1e-3);
  makeCorner(node, 1); assert.deepEqual(node.pts[1], { x: 6, y: 0 });
  const cusp = path({ in: [-3, 0], out: [0, 2], broken: true }); makeSmooth(cusp, 1); assert.equal(isSmooth(cusp, 1), true); assert.equal('broken' in cusp.pts[1], false);
  assert.ok(Math.abs(Math.hypot(...cusp.pts[1].in) - 3) < 1e-3); assert.ok(Math.abs(Math.hypot(...cusp.pts[1].out) - 2) < 1e-3);
});
test('the end of an open path has one handle, and a smooth point is no longer a rounded corner', () => {
  const node = path({}); makeSmooth(node, 0); assert.equal(node.pts[0].in, undefined); assert.ok(node.pts[0].out); assert.equal(isSmooth(node, 0), true);
  const tagged = { ...path({ r: 1 }, true), roundingAnchors: [0, 1] }; makeSmooth(tagged, 1); assert.deepEqual(tagged.roundingAnchors, [0]); assert.equal('r' in tagged.pts[1], false);
});
test('points on the same spot get no broken numbers', () => {
  const node = { shape: 'pen', closed: false, pts: [{ x: 1, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 1 }] }; makeSmooth(node, 1); assert.deepEqual(node.pts[1], { x: 1, y: 1 });
});
test('typing an angle or a length: the other handle follows when they are linked, and a missing handle is made', () => {
  const node = path({ in: [-3, 0], out: [2, 0] }); setArm(node, 1, 'out', { angle: 90 }); assert.deepEqual(node.pts[1], { x: 6, y: 0, in: [0, 3], out: [0, -2] });
  setArm(node, 1, 'out', { length: 4 }); assert.deepEqual(node.pts[1].out, [0, -4]); assert.deepEqual(node.pts[1].in, [0, 3]);
  setArm(node, 1, 'out', { length: 0 }); assert.equal(node.pts[1].out, undefined);
  setArm(node, 1, 'out', { angle: 0 }); assert.deepEqual(node.pts[1].out, [2, 0]); assert.deepEqual(node.pts[1].in, [0, 3]);
});
test('rounding to one decimal works on angle and length, so handles stay in line', () => {
  const arm = tenths([1.234, -1.234]); assert.ok(Math.abs(Math.hypot(...arm) - 1.7) < 1e-3); assert.ok(Math.abs(Math.atan2(-arm[1], arm[0]) * 180 / Math.PI - 45) < 0.02);
});
