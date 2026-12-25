import test from 'node:test';
import assert from 'node:assert/strict';
import { createTouchRules, pinchView, turned, twistOf } from '../src/touch-gestures.js';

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

test('turning two fingers turns the canvas around the point between them, and it settles on a quarter turn', () => {
  const from = [{ x: 60, y: 70 }, { x: 100, y: 70 }], spin = (points, degrees, dx = 0) => points.map(p => { const q = turned({ x: p.x - 80, y: p.y - 70 }, degrees); return { x: q.x + 80 + dx, y: q.y + 70 }; });
  // the icon point under a screen position, for a canvas turned around its middle
  const under = (point, v) => { const p = turned({ x: point.x - 110, y: point.y - 120 }, -(v.r || 0)); return iconPoint({ x: p.x + 110, y: p.y + 120 }, v); };
  assert.equal(twistOf(from, spin(from, 30)).toFixed(6), '30.000000'); assert.equal(twistOf(spin(from, 170), spin(from, -170)).toFixed(6), '20.000000');
  for (const start of [view, { x: 3, y: -2, s: 12, r: 40 }]) for (const degrees of [25, -70, 135]) {
    const next = pinchView(from, spin(from, degrees, 15), start, square, degrees), a = under({ x: 80, y: 70 }, start), b = under({ x: 95, y: 70 }, next);
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-9); assert.equal(Math.round(next.r), Math.round((((start.r || 0) + degrees + 180) % 360 + 360) % 360 - 180)); assert.ok(Math.abs(next.s - start.s) < 1e-9);
  }
  assert.equal(pinchView(from, spin(from, 87), view, square, 87).r, 90); assert.equal('r' in pinchView(from, from, { ...view, r: 30 }, square, -28), false); assert.equal('r' in pinchView(from, spin(from, 5), view, square), false);
});

test('two or three fingers tapped together count as a tap; a pinch, a slow touch, a single finger and a palm do not', () => {
  let time = 1000; const rules = createTouchRules(() => time), at = (x = 0) => ({ x, y: 0 });
  rules.down(1, at()); rules.down(2, at(50)); time += 100; assert.equal(rules.up(1), 0); assert.equal(rules.up(2), 2);
  rules.down(1, at()); rules.down(2, at(50)); rules.down(3, at(90)); rules.move(3, at(95)); rules.up(2); rules.up(1); assert.equal(rules.up(3), 3);
  rules.down(1, at()); assert.equal(rules.up(1), 0);
  rules.down(1, at()); rules.down(2, at(50)); rules.move(2, at(60)); rules.move(2, at(50)); rules.up(1); assert.equal(rules.up(2), 0);
  rules.down(1, at()); rules.down(2, at(50)); rules.down(3, at(90)); rules.move(3, at(99)); rules.up(1); rules.up(2); assert.equal(rules.up(3), 0);
  rules.down(1, at()); rules.down(2, at(50)); time += 400; rules.up(1); assert.equal(rules.up(2), 0);
  rules.down(1, at()); rules.down(2, at(50)); rules.pencilDown(9); rules.up(1); assert.equal(rules.up(2), 0); rules.pencilUp(9);
  time += 1000; rules.down(1, at()); rules.down(2, at(50)); rules.up(1, true); assert.equal(rules.up(2), 0); // cancelled by the system
});
