import test from 'node:test';
import assert from 'node:assert/strict';
import { nearestTarget, reversePath } from '../src/pen-target.js';

test('the nearest anchor within reach is taken, never one beyond it', () => {
  const anchors = [{ id: 'a', x: 0, y: 0 }, { id: 'b', x: 1, y: 0 }];
  assert.equal(nearestTarget(anchors, { x: 0.8, y: 0 }, 1).id, 'b');
  assert.equal(nearestTarget(anchors, { x: 0.5, y: 0 }, 1).id, 'a');
  assert.equal(nearestTarget(anchors, { x: 2, y: 0 }, 1).id, 'b');
  assert.equal(nearestTarget(anchors, { x: 2.01, y: 0 }, 1), null);
});

test('turning a path around twice gives the same path', () => {
  const node = { pts: [{ x: 0, y: 0, out: [1, 2], r: 3 }, { x: 5, y: 5, in: [-1, 0] }, { x: 9, y: 0 }], roundingAnchors: [0, 1] }, before = structuredClone(node);
  reversePath(node);
  assert.deepEqual(node.pts[2], { x: 0, y: 0, r: 3, in: [1, 2] }); assert.deepEqual(node.roundingAnchors, [2, 1]);
  reversePath(node); assert.deepEqual(node, before);
});
