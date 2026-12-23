import test from 'node:test';
import assert from 'node:assert/strict';
import { itemsOf, listsItems, locate, objectPath, ownLayers } from '../src/layer-objects.js';
import { nextSnapStep, snapDots, wantsDrawLayout } from '../src/draw-layout.js';
import { createTouchRules } from '../src/touch-gestures.js';

const shape = name => ({ shape: 'rect', name, x: 1, y: 1, w: 2, h: 2 });
const layer = (node, more = {}) => ({ id: 'a', name: 'a', paint: 'stroke', ...more, node });

test('a plain list holds an object per item; a Boolean, mirrored or linked group is one object', () => {
  const list = layer({ op: 'union', children: [shape('x'), shape('y')] });
  assert.equal(itemsOf(list).length, 2); assert.deepEqual(objectPath(list, [1, 0]), [1]);
  for (const extra of [{ op: 'subtract' }, { symmetry: { mirror: 'x' } }, { component: { id: 'c' } }, { deform: [{ type: 'taper' }] }]) {
    const one = layer({ op: 'union', children: [shape('x'), shape('y')], ...extra });
    assert.equal(listsItems(one), false); assert.deepEqual(objectPath(one, [1]), []); assert.deepEqual(itemsOf(one), [one.node]);
  }
  assert.deepEqual(itemsOf({ id: 'empty' }), []);
});

test('objects get layers of their own in place, with the style and group transform they had', () => {
  const [w, x, y, z] = ['w', 'x', 'y', 'z'].map(shape), source = layer({ op: 'union', transform: { rotate: 10 }, children: [w, x, y, z] }, { role: 'accent', opacity: 0.5 }), glyph = { layers: [layer(shape('other'), { id: 'a-2' }), source] };
  const own = ownLayers(glyph, source, [x, z], () => [2, 4, 6, 8]);
  assert.deepEqual(glyph.layers.map(l => itemsOf(l).map(n => n.name)), [['other'], ['w'], ['x'], ['y'], ['z']]); assert.equal(glyph.layers[1], source); assert.deepEqual(own, [glyph.layers[2], glyph.layers[4]]);
  assert.equal(new Set(glyph.layers.map(l => l.id)).size, 5);
  for (const one of own) { assert.equal(one.role, 'accent'); assert.equal(one.opacity, 0.5); assert.deepEqual(one.node.transform, { rotate: 10, origin: [5, 8] }); assert.notEqual(one.node.transform, source.node.transform); }
  assert.deepEqual(locate(glyph, y), { l: 3, p: [0] }); assert.equal(locate(glyph, shape('w')), null);
  assert.deepEqual(ownLayers(glyph, source, [w]), [source]); assert.equal(glyph.layers.length, 5);
});

test('the draw layout turns on for a touch screen of iPad size unless the full editor was chosen', () => {
  assert.equal(wantsDrawLayout({ fits: true, coarse: true, choice: null }), true); assert.equal(wantsDrawLayout({ fits: true, coarse: false, choice: null }), false);
  assert.equal(wantsDrawLayout({ fits: true, coarse: true, choice: 'full' }), false); assert.equal(wantsDrawLayout({ fits: true, coarse: false, choice: 'draw' }), true); assert.equal(wantsDrawLayout({ fits: false, coarse: true, choice: 'draw' }), false);
});

test('snap steps go round, and the dots cover the artboard edge to edge', () => {
  assert.deepEqual([1, 0.5, 0.25, 7].map(nextSnapStep), [0.5, 0.25, 1, 1]); assert.equal(snapDots(0.5).d.match(/M/g).length, 49);
});

test('Pencil only does not stop a finger that may only select', () => {
  let now = 0; const rules = createTouchRules(() => now); rules.pencilDown(1); rules.pencilUp(1); now = 1000;
  assert.equal(rules.down(2, { x: 0, y: 0 }), 'ignore'); rules.up(2); rules.fingersSelect = true; assert.equal(rules.down(3, { x: 0, y: 0 }), 'edit');
});
