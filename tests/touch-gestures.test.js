import test from 'node:test';
import assert from 'node:assert/strict';
import { createTouchRules, pinchView } from '../src/touch-gestures.js';

const square = { left: 10, top: 20, size: 200 }, view = { x: -1, y: -1, s: 26 };
const iconPoint = (point, v) => ({ x: v.x + (point.x - square.left) / square.size * v.s, y: v.y + (point.y - square.top) / square.size * v.s });

test('a pinch keeps the icon point under the midpoint, even at the zoom limits', () => {
  const from = [{ x: 60, y: 70 }, { x: 100, y: 70 }];
  for (const to of [[{ x: 50, y: 90 }, { x: 130, y: 90 }], [{ x: 0, y: 40 }, { x: 4000, y: 40 }], [{ x: 79, y: 70 }, { x: 81, y: 70 }]]) {
    const next = pinchView(from, to, view, square);
    const before = iconPoint({ x: 80, y: 70 }, view), after = iconPoint({ x: (to[0].x + to[1].x) / 2, y: to[0].y }, next);
    assert.ok(Math.hypot(before.x - after.x, before.y - after.y) < 1e-9);
    assert.ok(next.s >= 1.2 && next.s <= 40);
  }
  assert.equal(pinchView(from, [{ x: 60, y: 70 }, { x: 140, y: 70 }], view, square).s, 13);
  assert.equal(pinchView([{ x: 5, y: 5 }, { x: 5, y: 5 }], from, view, square).s, 26);
});

test('the view waits for 8 pixels and a third finger does not count', () => {
  const rules = createTouchRules(() => 0);
  assert.equal(rules.down(1, { x: 0, y: 0 }), 'edit');
  assert.equal(rules.down(2, { x: 50, y: 0 }), 'view');
  assert.equal(rules.move(1, { x: 7, y: 0 }), null);
  assert.deepEqual(rules.move(1, { x: 8, y: 0 }).to, [{ x: 8, y: 0 }, { x: 50, y: 0 }]);
  assert.equal(rules.down(3, { x: 90, y: 0 }), 'ignore');
  assert.equal(rules.move(3, { x: 200, y: 0 }), null);
});

test('after one of two fingers lifts, nothing starts until all are up', () => {
  const rules = createTouchRules(() => 0);
  rules.down(1, { x: 0, y: 0 }); rules.down(2, { x: 50, y: 0 }); rules.up(1);
  assert.equal(rules.move(2, { x: 90, y: 0 }), null);
  assert.equal(rules.down(3, { x: 0, y: 0 }), 'ignore');
  rules.up(2); rules.up(3);
  assert.equal(rules.down(4, { x: 0, y: 0 }), 'edit');
});

test('a palm ignored near a Pencil stroke never becomes half of a pinch', () => {
  let time = 1000; const rules = createTouchRules(() => time);
  rules.pencilDown(9); assert.equal(rules.down(1, { x: 0, y: 0 }), 'ignore');
  rules.pencilUp(9); time = 1499; assert.equal(rules.down(2, { x: 0, y: 0 }), 'ignore');
  time = 1500; rules.pencilOnly = false;
  assert.equal(rules.down(3, { x: 0, y: 0 }), 'edit');
});

test('Pencil only turns on once and stays off when turned off', () => {
  let time = 0; const rules = createTouchRules(() => time);
  assert.equal(rules.pencilOnly, false);
  rules.pencilDown(9); rules.pencilUp(9); assert.equal(rules.pencilOnly, true);
  rules.pencilOnly = false; rules.pencilDown(9); rules.pencilUp(9); assert.equal(rules.pencilOnly, false);
});
