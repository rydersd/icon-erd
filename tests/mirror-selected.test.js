import test from 'node:test';
import assert from 'node:assert/strict';
import paper from 'paper';
import { createGlyphCore } from '../src/glyph-core.js';
import { createFlattener } from '../src/flatten.js';
import { booleanOff, booleanOn, groupObjects } from '../src/layer-groups.js';
import { normalizeGlyph } from '../src/library-io.js';

paper.setup(new paper.Size(24, 24));
const core = createGlyphCore(paper), path = (name, pts, closed = false, more = {}) => ({ shape: 'pen', name, closed, pts: pts.map(([x, y]) => ({ x, y })), ...more });
const icon = (children, symmetry = { mirror: 'x', rotate: 1 }) => normalizeGlyph({ name: 'one', weight: 1.5, symmetry, layers: [{ id: 'a', name: 'a', paint: 'stroke', node: { op: 'union', children } }] });
const count = (glyph, l = 0) => core.resolve(glyph)[l].d.split('M').length - 1, items = glyph => glyph.layers.flatMap(layer => layer.node.children);
const THREE = () => icon([path('body', [[4, 5], [8, 5]]), path('handle', [[5, 12], [9, 12]]), path('dot', [[18, 20], [20, 20]])]);

test('only the chosen shapes are mirrored; the others, and what is drawn later, stay single where they are', () => {
  const glyph = THREE(); core.mirrorOnly(glyph, [items(glyph)[0]]); core.startOneSided(glyph); assert.equal(glyph.symmetry.oneSided, 'left'); assert.equal(count(glyph), 4);
  glyph.layers[0].node.children.push(path('later', [[4, 16], [8, 16]])); assert.equal(count(glyph), 5); assert.deepEqual(items(glyph).map(item => core.leftAlone(item, glyph.symmetry)), [false, true, true, true]);
  assert.equal(items(normalizeGlyph(structuredClone(glyph)))[0].mirrored, true); assert.equal(core.mirrorMembers(glyph).length, 1);
});
test('the side that is drawn is found from the chosen shapes alone', () => {
  const glyph = icon([path('small', [[15, 5], [18, 5]]), path('large', [[2, 12], [10, 12], [10, 20]])]); core.mirrorOnly(glyph, [items(glyph)[0]]); core.startOneSided(glyph); assert.equal(glyph.symmetry.oneSided, 'right'); assert.equal(count(glyph), 3);
});
test('turning the mirror off, or giving it to the whole icon, leaves no marks', () => {
  const glyph = THREE(); core.mirrorOnly(glyph, [items(glyph)[0]]); core.startOneSided(glyph); core.stopOneSided(glyph); assert.doesNotMatch(JSON.stringify(glyph), /mirrored|"only"|beforeMirror/); assert.equal(core.mirrorMembers(glyph), null);
});
test('a mark that is not a mark is refused', () => {
  const glyph = THREE(); glyph.layers[0].node.children[0].mirrored = 'yes'; assert.throws(() => normalizeGlyph(glyph), /mirror mark/); const other = THREE(); other.symmetry.only = 1; assert.throws(() => normalizeGlyph(other), /mirror/i);
});
test('Boolean on and off keep mirrored shapes mirrored', () => {
  const square = (name, x, y, s) => path(name, [[x, y], [x + s, y], [x + s, y + s], [x, y + s]], true), glyph = icon([square('a', 2, 2, 6), square('b', 4, 4, 2), square('c', 3, 15, 4)]); core.mirrorOnly(glyph, items(glyph).slice(0, 2)); core.startOneSided(glyph);
  const id = groupObjects(glyph, items(glyph).slice(0, 2), core.rawBounds), node = booleanOn(glyph, id, () => true); assert.equal(node.mirrored, true); assert.equal(node.children.some(child => child.mirrored), false); const l = glyph.layers.findIndex(layer => layer.node === node); assert.equal(count(glyph, l), 4);
  booleanOff(glyph, node, core.rawBounds); assert.deepEqual(items(glyph).map(item => !!item.mirrored).sort(), [false, true, true]);
});
test('flattening makes both halves real and keeps the rest', () => {
  const glyph = THREE(); core.mirrorOnly(glyph, [items(glyph)[0]]); core.startOneSided(glyph); assert.equal(createFlattener(core, paper).flatIcon(glyph), true); assert.equal(glyph.layers.reduce((n, _, l) => n + count(glyph, l), 0), 4); assert.doesNotMatch(JSON.stringify(glyph), /mirrored/);
});
