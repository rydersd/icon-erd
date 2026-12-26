import test from 'node:test';
import assert from 'node:assert/strict';
import { alignMoves } from '../src/align.js';

const box = (x0, y0, x1, y1) => ({ x0, y0, x1, y1 }), THREE = [box(4, 4, 8, 8), box(12, 10, 18, 16), box(9, 18, 10, 20)], FRAME = box(0, 0, 24, 24);
test('several align to their common edge or middle', () => {
  assert.deepEqual(alignMoves(THREE, 'left'), [{ dx: 0, dy: 0 }, { dx: -8, dy: 0 }, { dx: -5, dy: 0 }]);
  assert.deepEqual(alignMoves(THREE, 'right').map(m => m.dx), [10, 0, 8]); assert.deepEqual(alignMoves(THREE, 'center').map(m => m.dx), [5, -4, 1.5]);
  assert.deepEqual(alignMoves(THREE, 'top').map(m => m.dy), [0, -6, -14]); assert.deepEqual(alignMoves(THREE, 'bottom').map(m => m.dy), [12, 4, 0]); assert.deepEqual(alignMoves(THREE, 'middle'), [{ dx: 0, dy: 6 }, { dx: 0, dy: -1 }, { dx: 0, dy: -7 }]);
});
test('one alone aligns to the frame', () => {
  assert.deepEqual(alignMoves([box(4, 5, 8, 9)], 'center', { frame: FRAME }), [{ dx: 6, dy: 0 }]); assert.deepEqual(alignMoves([box(4, 5, 8, 9)], 'bottom', { frame: FRAME }), [{ dx: 0, dy: 15 }]); assert.deepEqual(alignMoves([box(4, 5, 8, 9)], 'left'), [{ dx: 0, dy: 0 }]);
});
test('snap to pixel puts the line on a whole unit', () => {
  const some = [box(4.3, 0, 8.3, 1), box(6.4, 2, 7, 3)]; assert.deepEqual(alignMoves(some, 'left', { pixel: true }).map(m => m.dx), [-.3, -2.4]); assert.deepEqual(alignMoves(some, 'center', { pixel: true }).map(m => m.dx), [-.3, -.7]);
});
test('distribute spreads three or more evenly by that edge; the outermost stay', () => {
  assert.deepEqual(alignMoves(THREE, 'left', { distribute: true }).map(m => m.dx), [0, 0, -1]); assert.deepEqual(alignMoves(THREE, 'middle', { distribute: true }).map(m => m.dy), [0, -.5, 0]);
  assert.deepEqual(alignMoves(THREE.slice(0, 2), 'left', { distribute: true }), null); const odd = [box(0, 0, 1, 1), box(3.4, 0, 4, 1), box(7.5, 0, 9, 1)]; assert.deepEqual(alignMoves(odd, 'left', { distribute: true, pixel: true }).map(m => m.dx), [0, .6, .5]);
});
test('kept together, things move as one to the frame and keep their places', () => {
  assert.deepEqual(alignMoves(THREE, 'left', { together: true, frame: FRAME }), Array(3).fill({ dx: -4, dy: 0 })); assert.deepEqual(alignMoves(THREE, 'center', { together: true, frame: FRAME }), Array(3).fill({ dx: 1, dy: 0 }));
  assert.deepEqual(alignMoves(THREE, 'bottom', { together: true, frame: FRAME }), Array(3).fill({ dx: 0, dy: 4 }));
  const some = [box(4.3, 0, 8.3, 1), box(6.4, 2, 7, 3)]; assert.deepEqual(alignMoves(some, 'middle', { together: true, pixel: true, frame: box(0, 0, 24, 23) }).map(m => m.dy), [10.5, 10.5]);
});
