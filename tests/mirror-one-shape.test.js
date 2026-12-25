import test from 'node:test';
import assert from 'node:assert/strict';
import paper from 'paper';
import { createGlyphCore } from '../src/glyph-core.js';
import { createFlattener } from '../src/flatten.js';
import { normalizeGlyph } from '../src/library-io.js';

paper.setup(new paper.Size(24, 24));
const core = createGlyphCore(paper), path = (name, pts, closed = false, more = {}) => ({ shape: 'pen', name, closed, pts: pts.map(([x, y]) => ({ x, y })), ...more });
const icon = (children, symmetry) => normalizeGlyph({ name: 'one', weight: 1.5, layers: children.map((node, i) => ({ id: `l${i}`, name: node.name, paint: 'stroke', node: { op: 'union', children: [node] } })), symmetry });
const lines = (glyph, layer) => new paper.CompoundPath(core.resolve(glyph)[layer].d).children.map(p => [p.bounds.top, p.bounds.bottom].map(Math.round));
const BODY = [[4, 8], [6, 4], [18, 4], [18, 8]], GRIP = [[7, 14], [9, 22], [13, 22]];

test('a part with nothing like it on the drawn side stays when Mirror is turned on, and is not mirrored', () => {
  const glyph = icon([path('body', BODY), path('grip', GRIP)], { mirror: 'y', rotate: 1, axis: { x: 12, y: 8, angle: 0 } }); core.startOneSided(glyph);
  assert.equal(glyph.symmetry.oneSided, 'top'); assert.deepEqual(lines(glyph, 1), [[14, 22]]); assert.equal(glyph.layers[1].node.children[0].unmirrored, true); assert.deepEqual(lines(glyph, 0), [[4, 12]]);
  core.stopOneSided(glyph); assert.equal(glyph.layers[1].node.children[0].unmirrored, undefined);
});

test('a part that the reflection takes the place of is still hidden', () => {
  const glyph = icon([path('left', [[3, 5], [9, 5], [9, 19]]), path('right', [[20.5, 5.5], [15, 5], [15, 19]])], { mirror: 'x', rotate: 1 }); core.startOneSided(glyph);
  assert.equal(core.resolve(glyph)[1].d, ''); assert.equal(glyph.layers[1].node.children[0].beforeMirror, true);
});

test('drawings from before this rule get their missing parts back, once', () => {
  const glyph = icon([path('body', BODY), path('grip', GRIP, false, { beforeMirror: true })], { mirror: 'y', rotate: 1, oneSided: 'top', axis: { x: 12, y: 8, angle: 0 } }); assert.deepEqual(lines(glyph, 1), []);
  assert.equal(core.settleMirror(glyph), true); assert.deepEqual(lines(glyph, 1), [[14, 22]]); assert.equal(core.settleMirror(glyph), false);
  const plain = icon([path('body', BODY)]); assert.equal(core.settleMirror(plain), false);
});

test('solids that are left out stay single, and flattening keeps such a part as it is', () => {
  const square = (x, y, s) => [[x, y], [x + s, y], [x + s, y + s], [x, y + s]], glyph = normalizeGlyph({ name: 'one', weight: 1, symmetry: { mirror: 'x', rotate: 1, oneSided: 'left', settled: true }, layers: [{ id: 'a', name: 'a', paint: 'fill', node: { op: 'union', children: [path('b', square(2, 2, 10), true), path('c', square(16, 14, 4), true, { unmirrored: true })] } }] });
  assert.equal(Math.round(Math.abs(new paper.CompoundPath(core.resolve(glyph)[0].d).area)), 200 + 16);
  const shown = icon([path('body', BODY), path('grip', GRIP)], { mirror: 'y', rotate: 1, axis: { x: 12, y: 8, angle: 0 } }); core.startOneSided(shown); const before = [lines(shown, 0), lines(shown, 1)];
  assert.equal(createFlattener(core, paper).flatIcon(shown), true); assert.deepEqual([lines(shown, 0), lines(shown, 1)], before); assert.equal(shown.layers[1].node.children[0].unmirrored, undefined);
});

test('a shape that crosses the line is cut there and mirrored, also when most of it lies past the line', () => {
  const glyph = icon([path('hook', [[6, 8], [15, 8], [15, 16]])], { mirror: 'x', rotate: 1 }); core.startOneSided(glyph);
  assert.equal(glyph.symmetry.oneSided, 'right'); assert.equal(glyph.layers[0].node.children[0].unmirrored, undefined); assert.deepEqual(lines(glyph, 0), [[8, 16]]); assert.equal(Math.round(new paper.CompoundPath(core.resolve(glyph)[0].d).bounds.left), 9);
});

test('a component made from a mirrored drawing keeps the shapes that were left out single, also when it is stretched', () => {
  const glyph = normalizeGlyph({ name: 'one', weight: 1.5, symmetry: { mirror: 'x', rotate: 1 }, layers: [{ id: 'a', name: 'a', paint: 'stroke', node: { op: 'union', children: [path('hook', [[5, 6], [9, 6], [9, 12]]), path('dash', [[19, 16], [17, 16]])] } }] }); core.startOneSided(glyph); const { d } = core.resolve(glyph)[0];
  const layer = glyph.layers[0]; layer.node = { op: 'union', symmetry: structuredClone(glyph.symmetry), symmetryStage: 'layer', children: [layer.node] }; layer.symmetry = false; assert.equal(core.resolve(glyph)[0].d, d);
  const box = () => new paper.CompoundPath(core.resolve(glyph)[0].d).bounds, before = box(); layer.node.transform = { scaleX: 2 }; const after = box();
  assert.equal(Math.round(after.width), Math.round(before.width * 2)); assert.equal(Math.round(after.center.x), Math.round(before.center.x));
});
