import test from 'node:test';
import assert from 'node:assert/strict';
import paper from 'paper';
import { createGlyphCore } from '../src/glyph-core.js';
import { addEmptyGroup, booleanOn, duplicateRow, groupObjects, layerRows, removeRow } from '../src/layer-groups.js';
import { normalizeGlyph } from '../src/library-io.js';

paper.setup(new paper.Size(24, 24));
const core = createGlyphCore(paper), box = (name, x, y, s) => ({ shape: 'pen', name, closed: true, pts: [[x, y], [x + s, y], [x + s, y + s], [x, y + s]].map(([a, b]) => ({ x: a, y: b })) });
const icon = (...groups) => normalizeGlyph({ name: 'one', weight: 1, layers: groups.map((children, i) => ({ id: `l${i}`, name: children[0].name, paint: 'stroke', node: { op: 'union', children } })) });
const FOUR = () => icon([box('a', 2, 2, 8)], [box('b', 3, 3, 3)], [box('c', 14, 14, 4)], [box('d', 18, 2, 3)]);
const shown = (glyph, rows = layerRows(glyph)) => rows.map(row => row.rows ? { [row.name + (row.boolean ? '*' : '')]: shown(glyph, row.rows) } : row.operation && !['base', 'join'].includes(row.operation) ? `${row.name}:${row.operation}` : row.name);
const find = (glyph, name, rows = layerRows(glyph)) => { for (const row of rows) { if (row.name === name) return row; const inner = row.rows && find(glyph, name, row.rows); if (inner) return inner; } return null; };
const drawn = glyph => core.resolve(glyph).map(layer => layer.d).filter(Boolean), valid = glyph => { normalizeGlyph(structuredClone(glyph)); const ids = glyph.layers.map(layer => layer.id); assert.equal(new Set(ids).size, ids.length); };
const group = (glyph, ...names) => groupObjects(glyph, names.map(name => find(glyph, name).node), core.rawBounds), boolean = (glyph, ...names) => booleanOn(glyph, group(glyph, ...names), node => node.name === 'b');
const remove = (glyph, name) => removeRow(glyph, find(glyph, name), core.rawBounds), duplicate = (glyph, name) => duplicateRow(glyph, find(glyph, name));

test('a layer goes, also one of several shapes in one layer', () => {
  const glyph = FOUR(); assert.ok(remove(glyph, 'b')); assert.deepEqual(shown(glyph), ['a', 'c', 'd']); assert.equal(glyph.layers.length, 3); valid(glyph);
  const shared = icon([box('a', 2, 2, 8), box('b', 3, 3, 3)]); shared.layers[0].node.transform = { rotate: 45 }; const before = drawn(icon([box('a', 2, 2, 8)])); assert.equal(before.length, 1);
  const alone = structuredClone(shared); alone.layers[0].node.transform.origin = [6, 6]; alone.layers[0].node.children.pop(); assert.ok(remove(shared, 'b')); assert.deepEqual(drawn(shared), drawn(alone)); valid(shared);
});
test('a group goes with all it holds, a Boolean group and an empty one too', () => {
  const plain = FOUR(); group(plain, 'a', 'b'); assert.ok(remove(plain, 'Group')); assert.deepEqual(shown(plain), ['c', 'd']); valid(plain);
  const cut = FOUR(); boolean(cut, 'a', 'b'); assert.ok(remove(cut, 'Group')); assert.deepEqual(shown(cut), ['c', 'd']);
  const empty = FOUR(); addEmptyGroup(empty); assert.ok(remove(empty, 'Group')); assert.deepEqual(shown(empty), ['a', 'b', 'c', 'd']); assert.equal(empty.layers.length, 4);
});
test('a shape goes out of a group; a plain group stays when it is empty, a Boolean one does not', () => {
  const plain = FOUR(); group(plain, 'a', 'b'); remove(plain, 'a'); assert.deepEqual(shown(plain), [{ Group: ['b'] }, 'c', 'd']); remove(plain, 'b'); assert.deepEqual(shown(plain), [{ Group: [] }, 'c', 'd']); valid(plain);
  const cut = FOUR(); boolean(cut, 'a', 'b'); remove(cut, 'b'); assert.deepEqual(shown(cut), [{ 'Group*': ['a'] }, 'c', 'd']); remove(cut, 'a'); assert.deepEqual(shown(cut), ['c', 'd']); valid(cut);
});
test('the last layer leaves an icon that can be drawn in', () => {
  for (const make of [glyph => 'a', glyph => { group(glyph, 'a', 'b'); return 'Group'; }, glyph => { boolean(glyph, 'a', 'b'); return 'Group'; }]) {
    const glyph = icon([box('a', 2, 2, 8)], [box('b', 3, 3, 3)]), name = make(glyph); if (name === 'a') remove(glyph, 'b'); assert.ok(remove(glyph, name)); assert.deepEqual(shown(glyph), []); assert.equal(glyph.layers.length, 1); assert.equal(glyph.layers[0].group, undefined); valid(glyph);
  }
});
test('a duplicate lies right above the original and is a drawing of its own', () => {
  const glyph = FOUR(), [node] = duplicate(glyph, 'b'); assert.deepEqual(shown(glyph), ['a', 'b', 'b copy', 'c', 'd']); assert.equal(find(glyph, 'b copy').node, node); node.pts[0].x = 0; assert.equal(find(glyph, 'b').node.pts[0].x, 3); duplicate(glyph, 'b'); duplicate(glyph, 'b copy'); assert.deepEqual(shown(glyph), ['a', 'b', 'b copy 2', 'b copy', 'b copy 3', 'c', 'd']); valid(glyph);
  const shared = icon([box('a', 2, 2, 8), box('b', 3, 3, 3)]); duplicate(shared, 'a'); assert.deepEqual(shown(shared), ['a', 'a copy', 'b']); assert.equal(shared.layers.length, 1); valid(shared);
});
test('a group is repeated as a group of its own, with style, order and what is hidden', () => {
  const glyph = FOUR(); group(glyph, 'a', 'b'); glyph.layers[1].strokeWidth = 2; glyph.layers[1].visible = false; const nodes = duplicate(glyph, 'Group'); assert.deepEqual(shown(glyph), [{ Group: ['a', 'b'] }, { 'Group copy': ['a', 'b'] }, 'c', 'd']); assert.equal(nodes.length, 2); assert.equal(glyph.layers[3].strokeWidth, 2); assert.equal(glyph.layers[3].visible, false); assert.notEqual(glyph.layers[0].group.id, glyph.layers[2].group.id); valid(glyph);
  remove(glyph, 'Group'); assert.deepEqual(shown(glyph), [{ 'Group copy': ['a', 'b'] }, 'c', 'd']);
  const empty = FOUR(); addEmptyGroup(empty); duplicate(empty, 'Group'); assert.deepEqual(shown(empty), ['a', 'b', 'c', 'd', { Group: [] }, { 'Group copy': [] }]); valid(empty);
});
test('a shape of a Boolean group does the same as its original, and a copied base changes nothing', () => {
  const glyph = FOUR(); boolean(glyph, 'a', 'b'); const before = drawn(glyph); duplicate(glyph, 'b'); assert.deepEqual(shown(glyph), [{ 'Group*': ['a', 'b:cut', 'b copy:cut'] }, 'c', 'd']); assert.deepEqual(drawn(glyph), before); duplicate(glyph, 'Group'); assert.deepEqual(shown(glyph)[1], { 'Group copy*': ['a', 'b:cut', 'b copy:cut'] }); valid(glyph);
  const older = icon([{ op: 'subtract', name: 'cut', children: [box('a', 2, 2, 8), box('b', 3, 3, 3)] }]), area = drawn(older); duplicate(older, 'a'); assert.deepEqual(shown(older), [{ 'cut*': ['a', 'a copy', 'b:cut'] }]); assert.equal(new paper.CompoundPath(drawn(older)[0]).area, new paper.CompoundPath(area[0]).area); valid(older);
});
test('a copy keeps its place in a plain group', () => {
  const glyph = FOUR(); group(glyph, 'a', 'b'); duplicate(glyph, 'a'); assert.deepEqual(shown(glyph), [{ Group: ['a', 'a copy', 'b'] }, 'c', 'd']); valid(glyph);
});
