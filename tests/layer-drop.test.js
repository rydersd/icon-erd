import test from 'node:test';
import assert from 'node:assert/strict';
import paper from 'paper';
import { createGlyphCore } from '../src/glyph-core.js';
import { addEmptyGroup, booleanOn, canDropInto, dropInto, dropOut, groupObjects, layerRows, ungroupLayers } from '../src/layer-groups.js';
import { normalizeGlyph } from '../src/library-io.js';

paper.setup(new paper.Size(24, 24));
const core = createGlyphCore(paper), box = (name, x, y, s) => ({ shape: 'pen', name, closed: true, pts: [[x, y], [x + s, y], [x + s, y + s], [x, y + s]].map(([a, b]) => ({ x: a, y: b })) });
const icon = (...groups) => normalizeGlyph({ name: 'one', weight: 1, layers: groups.map((children, i) => ({ id: `l${i}`, name: children[0].name, paint: 'stroke', node: { op: 'union', children } })) });
const FOUR = () => icon([box('a', 2, 2, 8)], [box('b', 3, 3, 3)], [box('c', 14, 14, 4)], [box('d', 18, 2, 3)]);
const shown = (glyph, rows = layerRows(glyph)) => rows.map(row => row.rows ? { [row.name + (row.boolean ? '*' : '')]: shown(glyph, row.rows) } : row.name);
const find = (glyph, name, rows = layerRows(glyph)) => { for (const row of rows) { if (row.name === name) return row; const inner = row.rows && find(glyph, name, row.rows); if (inner) return inner; } return null; };
const into = (glyph, name, target) => dropInto(glyph, find(glyph, name).node, find(glyph, target), core.rawBounds, () => false), out = (glyph, name, beside, above) => dropOut(glyph, find(glyph, name).node, find(glyph, beside), above, core.rawBounds, () => false);

test('a layer dropped on another makes a group of the two, where the other one was', () => {
  const glyph = FOUR(); assert.ok(into(glyph, 'd', 'a')); assert.deepEqual(shown(glyph), [{ Group: ['a', 'd'] }, 'b', 'c']);
  const shared = icon([box('a', 2, 2, 8), box('b', 3, 3, 3), box('c', 14, 14, 4)]); assert.ok(into(shared, 'c', 'a')); assert.deepEqual(shown(shared), [{ Group: ['a', 'c'] }, 'b']);
});
test('dropped on a group or on a layer inside one it joins that group', () => {
  const glyph = FOUR(); into(glyph, 'b', 'a'); assert.ok(into(glyph, 'd', 'Group')); assert.deepEqual(shown(glyph), [{ Group: ['a', 'b', 'd'] }, 'c']); assert.ok(into(glyph, 'c', 'a')); assert.deepEqual(shown(glyph), [{ Group: ['a', 'c', 'b', 'd'] }]);
});
test('what is there already, itself, or a whole group cannot be dropped in', () => {
  const glyph = FOUR(); into(glyph, 'b', 'a'); const before = JSON.stringify(glyph); assert.equal(into(glyph, 'a', 'b'), null); assert.equal(into(glyph, 'a', 'Group'), null); assert.equal(into(glyph, 'c', 'c'), null); assert.equal(JSON.stringify(glyph), before);
  assert.equal(canDropInto(glyph, find(glyph, 'Group'), find(glyph, 'c')), false); assert.equal(canDropInto(glyph, find(glyph, 'c'), find(glyph, 'Group')), true);
});
test('a layer leaves its group beside any other row, also beside its own group', () => {
  const glyph = FOUR(); into(glyph, 'b', 'a'); into(glyph, 'c', 'Group'); assert.ok(out(glyph, 'b', 'd', true)); assert.deepEqual(shown(glyph), [{ Group: ['a', 'c'] }, 'd', 'b']); assert.ok(out(glyph, 'a', 'Group', false)); assert.deepEqual(shown(glyph), ['a', { Group: ['c'] }, 'd', 'b']);
});
test('a Boolean group takes a layer in and lets one go, and stays Boolean', () => {
  const glyph = FOUR(), id = groupObjects(glyph, [find(glyph, 'a').node, find(glyph, 'b').node], core.rawBounds); booleanOn(glyph, id, () => true); assert.ok(into(glyph, 'c', 'Group')); assert.deepEqual(shown(glyph), [{ 'Group*': ['a', 'b', 'c'] }, 'd']); assert.equal(find(glyph, 'b').operation, 'cut');
  assert.ok(out(glyph, 'b', 'd', true)); assert.deepEqual(shown(glyph), [{ 'Group*': ['a', 'c'] }, 'd', 'b']); assert.equal(find(glyph, 'b').node.combine, undefined);
});
test('an empty group is kept with the icon, draws nothing, and goes away when it is filled or taken apart', () => {
  const glyph = FOUR(), d = core.resolve(glyph).map(layer => layer.d).join(''), id = addEmptyGroup(glyph); assert.deepEqual(shown(glyph), ['a', 'b', 'c', 'd', { Group: [] }]); assert.equal(find(glyph, 'Group').hidden, false); assert.equal(core.resolve(normalizeGlyph(structuredClone(glyph))).map(layer => layer.d).join(''), d);
  assert.ok(into(glyph, 'a', 'Group')); assert.equal(glyph.layers.length, 4); assert.deepEqual(shown(glyph), ['b', 'c', 'd', { Group: ['a'] }]); const other = addEmptyGroup(glyph); assert.notEqual(other, id); assert.equal(find(glyph, 'Group 2').rows.length, 0); ungroupLayers(glyph, other); assert.equal(glyph.layers.length, 4);
});
test('a layer dragged into a mirrored group is mirrored too, and leaves that behind when it goes', () => {
  const glyph = FOUR(); glyph.symmetry = { mirror: 'x', rotate: 1 }; core.mirrorOnly(glyph, [find(glyph, 'a').node, find(glyph, 'b').node]); core.startOneSided(glyph); into(glyph, 'b', 'a'); assert.ok(into(glyph, 'd', 'Group')); assert.equal(find(glyph, 'd').node.mirrored, true); out(glyph, 'd', 'c', true); assert.equal(find(glyph, 'd').node.mirrored, undefined);
});
