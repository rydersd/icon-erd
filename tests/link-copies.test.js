import test from 'node:test';
import assert from 'node:assert/strict';
import { linkCopies } from '../src/link-copies.js';

const pen = (y, more = {}) => ({ shape: 'pen', name: 'wave', closed: false, pts: [{ x: 4, y, out: [1, -1] }, { x: 8, y: y + 1 }, { x: 12, y }], ...more }), rect = (x, y, w = 2, h = 2) => ({ shape: 'rect', x, y, w, h });

test('alike shapes in a row become the first one and a Linear Array, with the distance they stand at', () => {
  assert.deepEqual(linkCopies([pen(5), pen(7.5), pen(10)]), { from: 0, same: true, array: { kind: 'row', count: 3, spacing: 2.5, angle: 90 } });
  assert.deepEqual(linkCopies([rect(3, 3), rect(8, 3)]), { from: 0, same: true, array: { kind: 'row', count: 2, spacing: 5, angle: 0 } });
});
test('the first of the list is the original also when the row runs up or left; one in the middle gives way to the end that comes first', () => {
  assert.deepEqual(linkCopies([pen(10), pen(7.5), pen(5)]), { from: 0, same: true, array: { kind: 'row', count: 3, spacing: 2.5, angle: 270 } });
  assert.deepEqual(linkCopies([rect(8, 3), rect(13, 3), rect(3, 3)]), { from: 1, same: true, array: { kind: 'row', count: 3, spacing: 5, angle: 180 } });
});
test('one that was changed still counts: two that are the same tell the distance, and the answer says they differ', () => {
  const flat = pen(5); flat.pts = flat.pts.map(({ x }) => ({ x, y: 5.4 }));
  assert.deepEqual(linkCopies([flat, pen(7.5), pen(10)]), { from: 0, same: false, array: { kind: 'row', count: 3, spacing: 2.5, angle: 90 } });
  const near = linkCopies([rect(3, 3), rect(8.2, 3.1, 2.2, 2), rect(12.8, 3, 2, 2.2)]); assert.equal(near.same, false); assert.equal(near.array.angle, 0); assert.ok(Math.abs(near.array.spacing - 4.9) < .1);
});
test('groups and turned shapes link when their make-up is the same', () => {
  const group = y => ({ op: 'union', children: [rect(3, y), pen(y + 4)] }), turned = x => ({ ...rect(x, 3), transform: { origin: [x + 1, 4], rotate: 30 } });
  assert.deepEqual(linkCopies([group(2), group(12)]).array, { kind: 'row', count: 2, spacing: 10, angle: 90 }); assert.deepEqual(linkCopies([turned(3), turned(9)]), { from: 0, same: true, array: { kind: 'row', count: 2, spacing: 6, angle: 0 } });
  assert.equal(linkCopies([turned(3), rect(9, 3)]), null);
});
test('anything else is left alone', () => {
  const four = { shape: 'pen', closed: false, pts: [{ x: 4, y: 7 }, { x: 6, y: 7 }, { x: 8, y: 8 }, { x: 12, y: 7 }] };
  for (const [why, nodes] of [['one', [pen(5)]], ['kinds', [pen(5), rect(4, 8)]], ['points', [pen(5), four]], ['closed', [pen(5), pen(8, { closed: true })]], ['gaps', [rect(2, 3), rect(5, 3), rect(14, 3)]], ['not in a row', [rect(2, 2), rect(8, 2), rect(8, 8)]],
    ['on top of each other', [rect(2, 2), rect(2, 2)]], ['one has an Array', [pen(5, { array: { kind: 'row', count: 2, spacing: 2, angle: 0 } }), pen(9)]], ['one has Pulses', [pen(5, { pulses: { count: 5 } }), pen(9)]], ['one has a mirror', [pen(5, { symmetry: { mirror: 'x' } }), pen(9)]], ['sizes', [rect(2, 2), rect(9, 2, 6, 6)]]]) assert.equal(linkCopies(nodes), null, why);
});
test('the shapes themselves are not touched', () => { const nodes = [pen(5), pen(7.5)], had = structuredClone(nodes); linkCopies(nodes); assert.deepEqual(nodes, had); });
