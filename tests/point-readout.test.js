import test from 'node:test';
import assert from 'node:assert/strict';
import { angleOf, pointReadout } from '../src/point-readout.js';

test('a handle angle is 0 to the right and grows counterclockwise, up is 90', () => {
  assert.deepEqual([[1, 0], [0, -1], [-1, 0], [0, 1], [1, 1], [1, -1]].map(([x, y]) => angleOf({ x, y })), [0, 90, 180, 270, 315, 45]);
  assert.equal(angleOf({ x: 0, y: 0 }), null); assert.equal(angleOf({ x: 1, y: 1e-5 }), 0);
});
test('an anchor shows its place, its handle angles, and how far it moved while dragged', () => {
  const point = { x: 12, y: 8.126, in: { x: -2, y: 0 }, out: { x: 3, y: 0 } };
  assert.deepEqual(pointReadout({ points: [point] }), [['X', '12.00'], ['Y', '8.13'], ['In', '180.0°'], ['Out', '0.0°']]);
  assert.deepEqual(pointReadout({ points: [point], moved: { x: 1.5, y: -0.001 } }), [['X', '12.00'], ['Y', '8.13'], ['Moved', '1.50, 0.00']]);
});
test('a handle shows its angle, length and offset; without that handle the anchor is shown', () => {
  const point = { x: 5, y: 5, out: { x: 3, y: -4 } };
  assert.deepEqual(pointReadout({ points: [point], side: 'out' }), [['Angle', '53.1°'], ['Length', '5.00'], ['Handle', '3.00, -4.00']]);
  assert.deepEqual(pointReadout({ points: [point], side: 'in' })[0], ['X', '5.00']);
});
test('several anchors show how many and the move; nothing selected shows nothing', () => {
  const points = [{ x: 1, y: 1 }, { x: 2, y: 2 }];
  assert.deepEqual(pointReadout({ points, moved: { x: 0.5, y: 0 } }), [['2 points', ''], ['Moved', '0.50, 0.00']]);
  assert.deepEqual(pointReadout({}), []); assert.deepEqual(pointReadout({ radius: 1.5 }), [['Corner radius', '1.50']]); assert.deepEqual(pointReadout({ points, note: 'Lift to remove' }), [['Lift to remove', '']]);
});
