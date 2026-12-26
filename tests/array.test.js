import test from 'node:test';
import assert from 'node:assert/strict';
import paper from 'paper/dist/paper-core.js';
import { createGlyphCore } from '../src/glyph-core.js';
import { normalizeGlyph } from '../src/library-io.js';
import { arrayMatrices, changeArray, newArray, ownCopy, validateArray } from '../src/array.js';
import { listsItems } from '../src/layer-objects.js';
import { booleanOff, booleanOn } from '../src/layer-groups.js';
import { createEraser } from '../src/erase.js';
import { componentTarget } from '../src/component-creation.js';
import { createMirrorLine } from '../src/mirror-line.js';
import { between } from '../src/tween.js';

new paper.Project(); const core = createGlyphCore(paper), clone = structuredClone;
const box = (x, y, w, h = w, more = {}) => ({ shape: 'rect', name: 'box', x, y, w, h, ...more }), pen = (pts, more = {}) => ({ shape: 'pen', closed: false, name: 'line', pts: pts.map(([x, y]) => ({ x, y })), ...more });
const row = (count, spacing, angle = 0) => ({ kind: 'row', count, spacing, angle }), icon = (children, more = {}, paint = 'fill') => normalizeGlyph({ name: 'x', weight: 1, layers: [{ id: 'a', paint, node: { op: 'union', children: clone(children) } }], ...more });
const boxes = glyph => { const { d } = core.resolve(glyph)[0]; return d ? new paper.CompoundPath(d).children.map(p => [p.bounds.x, p.bounds.y].map(v => Math.round(v * 100) / 100)).sort((a, b) => a[1] - b[1] || a[0] - b[0]) : []; };

test('row, grid and around repeat the original; the first place is the original', () => {
  assert.deepEqual(boxes(icon([box(2, 2, 2, 2, { array: row(3, 5) })])), [[2, 2], [7, 2], [12, 2]]);
  assert.deepEqual(boxes(icon([box(2, 2, 2, 2, { array: row(2, 5, 90) })])), [[2, 2], [2, 7]]);
  assert.deepEqual(boxes(icon([box(2, 2, 2, 2, { array: { kind: 'grid', count: 2, rows: 2, spacing: 5 } })])), [[2, 2], [7, 2], [2, 7], [7, 7]]);
  assert.deepEqual(boxes(icon([box(11, 2, 2, 2, { array: { kind: 'around', count: 4 } })])), [[11, 2], [2, 11], [20, 11], [11, 20]]);
  assert.deepEqual(boxes(icon([box(11, 2, 2, 2, { array: { kind: 'around', count: 3, sweep: 180 } })])), [[11, 2], [20, 11], [11, 20]]);
  assert.equal(arrayMatrices(row(1, 5)), null); assert.deepEqual(arrayMatrices(row(2, 5))[0].map(v => v + 0), [1, 0, 0, 1, 0, 0]);
});
test('copies that overlap become one shape and lines stay lines', () => {
  assert.equal(new paper.CompoundPath(core.resolve(icon([box(2, 2, 4, 4, { array: row(3, 3) })]))[0].d).children.length, 1);
  const { d } = core.resolve(icon([pen([[2, 2], [2, 8]], { array: row(3, 4) })], {}, 'stroke'))[0]; assert.equal(d.match(/M/g).length, 3); assert.ok(!d.includes('Z'));
});
test('a group is repeated as a whole, also turned, and it is one object', () => {
  const group = { op: 'union', name: 'g', transform: { rotate: 90 }, array: row(2, 10), children: [box(2, 2, 2), box(6, 2, 2)] };
  assert.deepEqual(boxes(icon([group])), [[4, 0], [14, 0], [4, 4], [14, 4]]); const glyph = icon([group]); assert.equal(listsItems({ node: glyph.layers[0].node.children[0] }), false); assert.equal(listsItems({ node: { op: 'union', children: [] } }), true);
});
test('in a Boolean group every copy does the operation', () => {
  const glyph = icon([{ op: 'union', boolean: true, children: [box(0, 0, 20, 4), box(2, 1, 1, 1, { combine: 'cut', array: row(4, 4) })] }]); assert.equal(Math.round(Math.abs(new paper.CompoundPath(core.resolve(glyph)[0].d).area)), 76);
});
test('with one-sided Mirror every copy is folded to the side it is drawn on', () => {
  const glyph = icon([box(2, 2, 2, 2, { array: row(4, 5) })], { symmetry: { mirror: 'x', oneSided: 'left' } }); // at 2, 7, 12 and 17; the last two fold to 10 and 5
  assert.deepEqual(boxes(glyph), [[2, 2], [5, 2], [10, 2], [15, 2], [20, 2]].filter(Boolean)); assert.equal(boxes(icon([box(2, 2, 2, 2, { array: row(2, 5) })], { symmetry: { mirror: 'x', oneSided: 'left' } })).length, 4);
});
test('corner tags count on every copy', () => {
  const tagged = { ...pen([[2, 2], [6, 2], [6, 6], [2, 6]]), closed: true, roundingAnchors: [0], array: row(2, 10) }, glyph = icon([tagged], { corner: { style: 'round', size: 1 } });
  const parts = new paper.CompoundPath(core.resolve(glyph)[0].d).children; assert.deepEqual(parts.map(p => p.segments.length), [5, 5]);
  const turned = icon([{ op: 'union', children: [clone(tagged)].map(n => { delete n.array; return n; }), array: { kind: 'around', count: 2 } }], { corner: { style: 'round', size: 1 } }); assert.deepEqual(new paper.CompoundPath(core.resolve(turned)[0].d).children.map(p => p.segments.length), [5, 5]);
});
test('it survives becoming a path, turning a group Boolean and back, and moving a group', () => {
  assert.deepEqual(core.toPen(box(2, 2, 2, 2, { array: row(3, 5) })).array, row(3, 5));
  const glyph = icon([{ op: 'union', boolean: true, name: 'g', array: row(2, 10), children: [box(0, 0, 4), box(2, 2, 4)] }]), before = boxes(glyph), id = booleanOff(glyph, glyph.layers[0].node.children[0], core.rawBounds);
  assert.deepEqual(glyph.layers.map(l => l.node.children[0].array.count), [2, 2]); booleanOn(glyph, id, () => false); assert.deepEqual(boxes(glyph), before);
});
test('erasing on a copy changes the original, so every copy', () => {
  const glyph = icon([pen([[2, 4], [2, 20]], { array: row(3, 5) })], {}, 'stroke'), eraser = createEraser(glyph, core, paper); eraser.add({ x: 12, y: 12 }); assert.equal(eraser.apply(), true);
  assert.equal(glyph.layers[0].node.children.length, 2); assert.equal(core.resolve(glyph)[0].d.match(/M/g).length, 6); assert.ok(glyph.layers[0].node.children.every(n => n.array.count === 3));
  const solid = icon([box(1, 4, 3, 10, { array: row(3, 8) })]), rub = createEraser(solid, core, paper); rub.add({ x: 10.5, y: 4 }); rub.apply(); assert.equal(solid.layers[0].node.children[0].array.count, 3); assert.equal(solid.layers[0].node.children[0].children[0].array, undefined); assert.equal(boxes(solid).length, 3);
});
test('erasing on a copy that Mirror folds over changes only the original', () => {
  const glyph = icon([pen([[3, 4], [3, 20]], { array: row(2, 16) })], { symmetry: { mirror: 'x', oneSided: 'left' } }, 'stroke'), eraser = createEraser(glyph, core, paper); eraser.add({ x: 5, y: 12 }); eraser.apply(); // the copy at 19 shows at 5
  const { children } = glyph.layers[0].node; assert.deepEqual(children.map(n => n.pts.map(p => p.x)), [[3, 3], [3, 3]]); assert.equal(core.resolve(glyph)[0].d.match(/M/g).length, 8);
});
test('a tagged corner is treated in the mirrored half of a shape with symmetry of its own', () => {
  const glyph = icon([{ ...pen([[2, 2], [6, 2], [6, 6], [2, 6]]), closed: true, roundingAnchors: [0], symmetry: { mirror: 'x' } }], { corner: { style: 'chamfer', size: 1 } }); assert.deepEqual(new paper.CompoundPath(core.resolve(glyph)[0].d).children.map(p => p.segments.length), [5, 5]);
});
test('values stay in range and files are checked', () => {
  const start = newArray([0, 0, 4, 4], { x: 12, y: 12 }); assert.deepEqual([start.kind, start.count, start.spacing], ['row', 3, 5.5]);
  assert.equal(changeArray(start, { count: 99 }).count, 24); assert.equal(changeArray(start, { kind: 'grid', count: 99 }).count, 8); assert.equal(changeArray(start, { count: 0 }).count, 2); assert.equal(changeArray(start, { angle: -15 }).angle, 345); assert.equal(changeArray(start, { sweep: 400 }).sweep, 360); assert.equal(changeArray(start, { spacing: 0 }).spacing, .5);
  for (const bad of [{ kind: 'spiral', count: 2 }, { kind: 'row', count: 2.5 }, { kind: 'row', count: 999 }, { kind: 'row', count: 2, spacing: 'x' }, { kind: 'grid', count: 24, rows: 12 }]) assert.throws(() => icon([box(0, 0, 1, 1, { array: bad })]), /array/);
});
test('tagged corners follow a shape through its own symmetry, turn and array', () => {
  const node = { ...pen([[2, 2], [6, 2], [6, 6], [2, 6]]), closed: true, roundingAnchors: [0], symmetry: { mirror: 'x' }, transform: { rotate: 90 }, array: { kind: 'row', count: 2, rows: 2, spacing: 40, angle: 0, sweep: 360, x: 12, y: 12 } };
  const glyph = icon([node], { corner: { style: 'chamfer', size: 1 } }); assert.deepEqual(new paper.CompoundPath(core.resolve(glyph)[0].d).children.map(p => p.segments.length), [5, 5, 5, 5]);
});
test('a mirrored copy is an array of two; a detached copy of any array draws the same as before', () => {
  const mirror = (axis, at = {}) => ({ kind: 'mirror', count: 2, axis, x: 12, y: 12, ...at }), L = pen([[2, 3], [6, 3], [6, 9]]), lines = glyph => new paper.CompoundPath(core.resolve(glyph)[0].d).children.map(p => p.segments.map(s => [s.point.x, s.point.y].map(v => Math.round(v * 100) / 100 + 0).join()).sort().join(' ')).sort();
  assert.deepEqual(lines(icon([{ ...L, array: mirror('x') }], {}, 'stroke')), ['18,3 18,9 22,3', '2,3 6,3 6,9']); assert.deepEqual(lines(icon([{ ...L, array: mirror('y', { y: 10 }) }], {}, 'stroke')), ['2,17 6,11 6,17', '2,3 6,3 6,9']);
  assert.throws(() => icon([{ ...L, array: { kind: 'mirror', count: 2 } }]), /array/);
  const move = (n, dx, dy) => { if (n.transform?.origin) n.transform.origin = [n.transform.origin[0] + dx, n.transform.origin[1] + dy]; for (const p of n.pts) { p.x += dx; p.y += dy; } };
  for (const transform of [undefined, { rotate: 30 }, { rotate: 30, scaleX: 1.5, flipY: true, origin: [3, 4] }]) for (const array of [mirror('x'), mirror('y', { y: 11 }), row(3, 5, 45), { kind: 'around', count: 3, x: 12, y: 12 }]) {
    const node = { ...clone(L), ...(transform ? { transform } : {}), array }, one = { ...node, transform: undefined, array: undefined }, b = core.rawBounds(one), copies = arrayMatrices(array).slice(1).map(place => ownCopy(node, place, [b[0] + b[2] / 2, b[1] + b[3] / 2], move));
    const near = (a, b) => a.map((line, i) => line.split(/[ ,]/).every((v, k) => Math.abs(v - b[i].split(/[ ,]/)[k]) < .02)).every(Boolean); const before = lines(icon([node], {}, 'stroke')), after = lines(icon([{ ...node, array: undefined }, ...copies], {}, 'stroke')); assert.equal(after.length, before.length); assert.ok(near(before, after), JSON.stringify([array, transform, before, after])); assert.equal(copies[0].name, 'line copy'); assert.equal(copies[0].array, undefined);
  }
});

test('an Array that is off repeats nothing, keeps its settings, and is saved', () => {
  const array = { kind: 'row', count: 3, spacing: 5, angle: 90 };
  assert.equal(arrayMatrices(array).length, 3); assert.equal(arrayMatrices({ ...array, off: true }), null);
  assert.doesNotThrow(() => validateArray({ ...array, off: true })); assert.throws(() => validateArray({ ...array, off: 'yes' }));
});
test('a hidden Array counts as none for the tools, and leaves the layer one object', () => {
  const off = { ...newArray([4, 4, 2, 2], { x: 12, y: 12 }), off: true }, line = (pts, more = {}) => ({ shape: 'pen', closed: false, pts: pts.map(([x, y]) => ({ x, y })), ...more });
  const layer = { id: 'a', node: { op: 'union', children: [line([[4, 4], [6, 4]]), line([[4, 8], [6, 8]])], symmetry: { mirror: 'x', rotate: 1 } } }; assert.equal(listsItems(layer), false); layer.node.symmetry.off = true; assert.equal(listsItems(layer), false);
  const nested = { name: 'one', layers: [{ id: 'a', node: { op: 'union', children: [{ op: 'union', children: [line([[4, 4], [6, 4]]), line([[4, 8], [6, 8]])], array: off }] } }] }; assert.deepEqual(componentTarget(nested, { l: 0, p: [0, 0] }, core).selection.p, [0, 0]);
  const sym = { mirror: 'x', rotate: 1, oneSided: 'left' }, open = array => ({ name: 'one', symmetry: sym, layers: [{ id: 'a', node: { op: 'union', children: [line([[6, 4], [11.8, 4]], array ? { array } : {})] } }] }), near = glyph => createMirrorLine(core, paper).joints(glyph, () => 1).near.length; assert.equal(near(open()), 1); assert.equal(near(open(off)), 1);
  const long = line([[6, 4], [15, 4]], { array: off }); assert.equal(createMirrorLine(core, paper).trim(long, ({ x }) => x - 12, [1, 0, 0, 1, 0, 0]), true);
  const pair = array => ({ layers: [{ id: 'a', node: line([[4, 4], [6, 4]], { array }) }] }), { off: _, ...on } = off; assert.equal(between(pair(on), pair(off), .5).all, false); assert.equal(between(pair(on), pair(on), .5).all, true);
});
