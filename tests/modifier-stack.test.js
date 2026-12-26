import test from 'node:test';
import assert from 'node:assert/strict';
import paper from 'paper/dist/paper-core.js';
import { createGlyphCore } from '../src/glyph-core.js';
import { normalizeGlyph } from '../src/library-io.js';
import { layerRows } from '../src/layer-groups.js';
import { canFlatten } from '../src/flatten.js';
import { LIMITS, addModifier, bodyOf, copiesIn, moveModifier, removeModifier, stackOf, tidyStacks, whyFull } from '../src/modifier-stack.js';

// Several mirrors and arrays on one shape: each works on the result of the one below it.
new paper.Project(); const core = createGlyphCore(paper), copy = value => structuredClone(value), round = v => Math.round(v * 100) / 100;
const line = (more = {}) => ({ shape: 'pen', name: 'Blade', closed: false, pts: [{ x: 3, y: 4 }, { x: 6, y: 5 }], ...more }), mirror = (way, x = 12, y = 12, angle = 0) => ({ mirror: way, rotate: 1, axis: { x, y, angle } }), row = (count, spacing, angle = 0) => ({ kind: 'row', count, rows: 1, spacing, angle, sweep: 360, x: 12, y: 12 }), around = count => ({ kind: 'around', count, rows: 1, spacing: 4, angle: 0, sweep: 360, x: 12, y: 12 });
const icon = node => ({ name: 'one', group: 'T', weight: 1.6, layers: [{ id: 'a', name: node.name, paint: 'stroke', node: { op: 'union', children: [node] } }] });
/** the box of every separate piece that is drawn, sorted */
const drawn = node => { const path = new paper.CompoundPath(core.resolve(icon(copy(node)))[0].d); return (path.children || [path]).map(piece => ['left', 'top', 'right', 'bottom'].map(k => round(piece.bounds[k]))).sort((a, b) => a[1] - b[1] || a[0] - b[0]); };
const kinds = node => stackOf(node).map(({ kind, value }) => kind === 'mirror' ? value.mirror : `${value.kind} ${value.count}`), stacked = (node, ...all) => all.reduce((now, [kind, value]) => addModifier(now, kind, copy(value)), copy(node));

test('one mirror and one array stay on the shape itself, as before', () => {
  const made = stacked(line(), ['mirror', mirror('x')], ['array', row(2, 5)]); assert.deepEqual(made, line({ symmetry: mirror('x'), array: row(2, 5) })); assert.deepEqual(kinds(made), ['x', 'row 2']); assert.equal(bodyOf(made), made); assert.deepEqual(stackOf(line()), []);
});
test('X, then Y: four copies, one object, one row in Layers', () => {
  const made = stacked(line(), ['mirror', mirror('x')], ['mirror', mirror('y')]); assert.deepEqual(kinds(made), ['x', 'y']); assert.deepEqual(drawn(made), [[3, 4, 6, 5], [18, 4, 21, 5], [3, 19, 6, 20], [18, 19, 21, 20]]);
  assert.equal(made.stack, true); assert.equal(made.name, 'Blade'); assert.equal(bodyOf(made).shape, 'pen'); const rows = layerRows(icon(made)); assert.equal(rows.length, 1); assert.equal(rows[0].rows, undefined); assert.equal(rows[0].name, 'Blade'); assert.ok(!rows[0].boolean);
});
test('two arrays, and a mirror on top of an array', () => {
  assert.deepEqual(drawn(stacked(line(), ['array', row(2, 5)], ['array', row(2, 4, 90)])), [[3, 4, 6, 5], [8, 4, 11, 5], [3, 8, 6, 9], [8, 8, 11, 9]]);
  assert.deepEqual(drawn(stacked(line(), ['array', row(2, 5)], ['mirror', mirror('y')])), [[3, 4, 6, 5], [8, 4, 11, 5], [3, 19, 6, 20], [8, 19, 11, 20]]);
  assert.equal(drawn(stacked(line(), ['mirror', mirror('x')], ['array', row(2, 2, 90)], ['array', around(3)])).length, 12);
});
test('the order matters, and changing it moves no line and no center', () => {
  const near = mirror('x', 8), made = stacked(line(), ['mirror', near], ['array', row(2, 5)]), turned = moveModifier(copy(made), 0, 1); assert.deepEqual(kinds(turned), ['row 2', 'x']); assert.deepEqual(drawn(turned), drawn(stacked(line(), ['array', row(2, 5)], ['mirror', near]))); assert.deepEqual(drawn(moveModifier(copy(turned), 1, 0)), drawn(made)); assert.deepEqual(kinds(moveModifier(copy(turned), 1, 0)), ['x', 'row 2']);
  const three = stacked(line(), ['mirror', mirror('x')], ['mirror', mirror('y', 12, 10)], ['array', row(2, 1)]); assert.deepEqual(kinds(moveModifier(copy(three), 2, 0)), ['row 2', 'x', 'y']); assert.deepEqual(kinds(moveModifier(copy(three), 0, 2)), ['y', 'row 2', 'x']);
});
test('also on a shape that is turned: its first mirror is stored in its own space', () => {
  const half = line({ transform: { rotate: 90, origin: [4.5, 4.5] }, symmetry: mirror('x', 8, 12, 0) }), made = addModifier(copy(half), 'mirror', mirror('x')); // on the canvas the first line lies at y = 8
  const swapped = moveModifier(copy(made), 0, 1); assert.deepEqual(kinds(swapped).length, 2); assert.deepEqual(drawn(swapped), drawn(made), 'two mirrors at a right angle give the same drawing in either order when their lines stay'); assert.deepEqual(drawn(moveModifier(copy(swapped), 0, 1)), drawn(made));
});
test('taking one away leaves the others, and the last wrapper goes too', () => {
  const made = stacked(line(), ['mirror', mirror('x')], ['mirror', mirror('y')], ['array', row(2, 1)]); assert.deepEqual(kinds(removeModifier(copy(made), 0)), ['y', 'row 2']); assert.deepEqual(kinds(removeModifier(copy(made), 1)), ['x', 'row 2']);
  let left = copy(made); for (let i = 0; i < 3; i++) left = removeModifier(left, 0); assert.deepEqual(left, line()); assert.deepEqual(removeModifier(stacked(line(), ['mirror', mirror('x')], ['mirror', mirror('y')]), 1), line({ symmetry: mirror('x') }));
});
test('a hidden one stays in the stack and draws nothing extra', () => {
  const made = stacked(line(), ['mirror', { ...mirror('x'), off: true }], ['mirror', mirror('y')]); assert.deepEqual(kinds(made), ['x', 'y']); assert.deepEqual(drawn(made), [[3, 4, 6, 5], [3, 19, 6, 20]]);
});
test('its place in a Boolean, its name and its eye belong to the whole stack', () => {
  const made = stacked(line({ combine: 'subtract', hidden: true }), ['mirror', mirror('x')], ['mirror', mirror('y')]); assert.equal(made.hidden, true); assert.equal(made.combine, 'subtract'); assert.equal(bodyOf(made).hidden, undefined); assert.equal(bodyOf(made).combine, undefined); const bare = removeModifier(removeModifier(made, 0), 0); assert.equal(bare.hidden, true); assert.equal(bare.combine, 'subtract'); assert.equal(bare.name, 'Blade');
});
test('limits: six, three of a kind, 200 copies', () => {
  assert.deepEqual(LIMITS, { all: 6, each: 3, copies: 200 }); const three = stacked(line(), ['mirror', mirror('x')], ['mirror', mirror('y')], ['mirror', mirror('x', 6)]); assert.equal(copiesIn(three), 8); assert.equal(whyFull(three, 'mirror'), 'Three mirrors is the most.'); assert.equal(whyFull(three, 'array'), null);
  const many = stacked(line(), ['array', row(10, 1)], ['array', around(12)]); assert.equal(copiesIn(many), 120); assert.equal(whyFull(many, 'mirror'), 'That would be more than 200 copies.'); assert.equal(copiesIn(line()), 1);
});
test('a stack is saved and read as it is, and a group somebody made is not a stack', () => {
  const made = stacked(line(), ['mirror', mirror('x')], ['mirror', mirror('y')]), read = normalizeGlyph(copy(icon(made))); assert.deepEqual(kinds(read.layers[0].node.children[0]), ['x', 'y']); assert.deepEqual(drawn(read.layers[0].node.children[0]), drawn(made));
  const group = { op: 'union', name: 'Pair', symmetry: mirror('y'), children: [line({ symmetry: mirror('x') })] }; assert.deepEqual(kinds(group), ['y']); assert.equal(bodyOf(group), group); assert.equal(layerRows(icon(group))[0].rows.length, 1);
});
test('a stack that was turned as a whole keeps its turn when a modifier is added, taken away or moved', () => {
  const turned = { ...stacked(line(), ['mirror', mirror('x')], ['mirror', mirror('y')]), transform: { rotate: 30, origin: [12, 12] } }, near = (a, b, why) => { assert.equal(a.length, b.length, why); a.forEach((box, i) => box.forEach((v, k) => assert.ok(Math.abs(v - b[i][k]) < .02, `${why}: ${box} / ${b[i]}`))); };
  near(drawn(removeModifier(copy(turned), 1)), drawn(line({ symmetry: mirror('x'), transform: { rotate: 30, origin: [12, 12] } })), 'without the second');
  near(drawn(moveModifier(copy(turned), 0, 1)), drawn(turned), 'crossed mirrors in the other order'); const added = addModifier(copy(turned), 'array', row(2, 3)); assert.equal(drawn(added).length, 8); near(drawn(removeModifier(copy(added), 2)), drawn(turned), 'added and taken away');
});
test('a mirror keeps its cut and its merging when the order changes', () => {
  const cut = { ...mirror('x', 8), half: true, join: false }, made = stacked(line(), ['mirror', cut], ['array', row(2, 5)]), moved = stackOf(moveModifier(copy(made), 0, 1))[1].value; assert.equal(moved.half, true); assert.equal(moved.join, false);
});
test('a first mirror on a turned shape has its line where it was asked for', () => {
  const shape = line({ transform: { rotate: 90, origin: [4.5, 4.5] } }), made = addModifier(copy(shape), 'mirror', mirror('x')); const [a, b] = drawn(made); assert.deepEqual([a[0] + b[2], a[2] + b[0]], [24, 24]); assert.equal(made.stack, undefined);
});
test('hidden arrays count for the limit, because their eye can show them again', () => {
  const made = stacked(line(), ['array', { ...row(20, 1), off: true }], ['array', row(10, 1, 90)]); assert.equal(copiesIn(made), 200); assert.equal(whyFull(made, 'array'), 'That would be more than 200 copies.');
});
test('a file with a stack past the limits is refused', () => {
  const past = [[row(24, 1), row(24, 1), row(24, 1)], Array(8).fill(row(2, 1))].map(all => icon(stacked(line(), ...all.map(value => ['array', value])))); for (const glyph of past) assert.throws(() => normalizeGlyph(copy(glyph)), /too many/);
});
test('a wrapper that got more shapes, or none, is an ordinary group', () => {
  const made = icon(stacked(line(), ['mirror', mirror('x')], ['mirror', mirror('y')])), top = made.layers[0].node.children[0]; top.children.push(line()); tidyStacks(made); assert.equal(top.stack, undefined); assert.doesNotThrow(() => normalizeGlyph(copy(made)));
});
test('what else the whole stack has stays with it', () => {
  const made = { ...stacked(line(), ['mirror', mirror('x')], ['mirror', mirror('y')]), fusion: { gap: 1 } }; for (const next of [addModifier(copy(made), 'array', row(2, 1)), removeModifier(copy(made), 0), moveModifier(copy(made), 0, 1)]) assert.deepEqual(next.fusion, { gap: 1 });
});
test('a one-sided mirror from an older file on a turned shape is not cut on the wrong side', () => {
  const base = line({ transform: { flipX: true, origin: [4.5, 4.5] } }), sided = { ...mirror('x'), oneSided: 'left' }, there = { op: 'union', stack: true, name: 'Blade', children: [copy(base)], symmetry: sided }; assert.deepEqual(drawn(addModifier(copy(base), 'mirror', sided)), drawn(there)); assert.equal(drawn(there).length, 2);
});
test('a stack with everything hidden has nothing to flatten', () => {
  const off = way => ({ ...mirror(way), off: true }); assert.equal(canFlatten(stacked(line(), ['mirror', off('x')], ['mirror', off('y')])), false); assert.equal(canFlatten(stacked(line(), ['mirror', off('x')], ['mirror', mirror('y')])), true);
});
test('the mirror that a shape takes over from the icon counts before one is added', () => {
  const made = stacked(line(), ['array', row(7, 1)], ['array', row(7, 1, 90)]); assert.equal(whyFull(made, 'array'), null); assert.equal(whyFull(made, 'array', true), 'That would be more than 200 copies.');
  assert.doesNotThrow(() => normalizeGlyph(copy(icon(stacked(line(), ['mirror', mirror('x')], ['array', row(10, 1)], ['array', row(15, 1, 90)]))))); // a shape at the limit that took over the mirror of its icon
});
test('a one-sided mirror from an older file keeps its shape when it moves past a turn', () => {
  const made = stacked(line({ transform: { flipX: true, origin: [4.5, 4.5] } }), ['mirror', mirror('y')], ['mirror', { ...mirror('x'), oneSided: 'left' }]); assert.equal(drawn(made).length, 4); assert.deepEqual(drawn(moveModifier(copy(made), 1, 0)), drawn(made));
});
