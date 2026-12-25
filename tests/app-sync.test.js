import test from 'node:test';
import assert from 'node:assert/strict';
import { compare, merge, reconcile } from '../src/app-sync.js';

const icon = (y, more = {}) => ({ name: 'Can', layers: [{ id: 'a', name: 'a', paint: 'stroke', node: { op: 'union', children: [{ shape: 'pen', closed: false, pts: [{ x: 1, y }, { x: 9, y }] }] } }], ...more });
const file = (clock, savedAt, glyph, more = {}) => ({ name: 'Can', clock, savedAt, ...(glyph ? { glyph, original: null } : { deleted: true }), ...more });

test('counts per device tell newer, older, same and apart', () => {
  assert.equal(compare({ a: 2 }, { a: 1 }), 'newer'); assert.equal(compare({ a: 1 }, { a: 1, b: 1 }), 'older'); assert.equal(compare({ a: 1 }, { a: 1 }), 'same'); assert.equal(compare({ a: 2 }, { a: 1, b: 1 }), 'apart');
});
test('a file that knows all of ours is taken, whatever the clock on the wall says', () => {
  const ours = file({ a: 5 }, 9000, icon(1)), theirs = file({ a: 5, b: 1 }, 10, icon(2));
  assert.equal(reconcile(ours, theirs), theirs); assert.equal(reconcile(theirs, ours), theirs); assert.equal(reconcile(null, theirs), theirs);
});
test('changed on both: the newer drawing shows, the other is a variant, and both devices get the same', () => {
  const a = file({ a: 2 }, 100, icon(1)), b = file({ a: 1, b: 1 }, 200, icon(2)), one = reconcile(a, b), two = reconcile(b, a);
  assert.deepEqual(one, two); assert.deepEqual(one.clock, { a: 2, b: 1 }); assert.equal(one.glyph.layers[0].node.children[0].pts[0].y, 2);
  assert.deepEqual(one.glyph.variants.saved.map(({ slot, drawing }) => [slot, drawing.layers[0].node.children[0].pts[0].y]), [[0, 1]]);
});
test('variants of both sides stay, each in its own slot, and an equal drawing is not kept twice', () => {
  const saved = (id, slot, y) => ({ id, slot, drawing: { layers: icon(y).layers } });
  const a = file({ a: 2 }, 100, icon(1, { variants: { saved: [saved('variant-x', 0, 5), saved('variant-y', 1, 1)] } })), b = file({ b: 1 }, 200, icon(2, { variants: { saved: [saved('variant-z', 0, 6), saved('variant-x', 3, 5)] } }));
  const { saved: all } = merge(a, b).glyph.variants; assert.deepEqual(all.map(v => [v.id, v.slot]), [['variant-z', 0], ['variant-y', 1], ['variant-x', 3]]); assert.deepEqual(merge(a, b), merge(b, a));
});
test('the same drawing on both sides needs no variant; unsaved work of the other side is kept', () => {
  assert.equal(merge(file({ a: 1 }, 1, icon(1)), file({ b: 1 }, 2, icon(1))).glyph.variants, undefined);
  const waiting = icon(1, { variants: { saved: [{ id: 'variant-s', slot: 0, drawing: { layers: icon(1).layers } }], now: { id: 'variant-n', drawing: { layers: icon(7).layers } }, from: 'variant-s' } });
  assert.deepEqual(merge(file({ a: 1 }, 1, waiting), file({ b: 1 }, 2, icon(2))).glyph.variants.saved.map(v => v.drawing.layers[0].node.children[0].pts[0].y).sort(), [1, 7]);
});
test('a change beats a deletion made apart from it; a deletion that knew the change stands', () => {
  const kept = reconcile(file({ a: 2 }, 100, icon(1)), file({ b: 1 }, 900)); assert.ok(kept.glyph); assert.deepEqual(kept.clock, { a: 2, b: 1 });
  assert.equal(reconcile(file({ a: 2 }, 100, icon(1)), file({ a: 2, b: 1 }, 50)).deleted, true);
});
test('equal counts with different contents are treated as apart', () => { const one = reconcile(file({ a: 1 }, 1, icon(1)), file({ a: 1 }, 2, icon(2))); assert.equal(one.glyph.variants.saved.length, 1); });
