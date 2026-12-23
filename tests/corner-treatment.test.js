import test from 'node:test';
import assert from 'node:assert/strict';
import paper from 'paper/dist/paper-core.js';
import { createGlyphCore } from '../src/glyph-core.js';
import { normalizeGlyph } from '../src/library-io.js';
import { roundableAnchor, sharpAnchors } from '../src/anchor-rounding.js';
import { cornerState, toggleCorners } from '../src/corner-treatment.js';
import { regularEllipse } from '../src/regular-shape.js';

new paper.Project(); const core = createGlyphCore(paper);
const box = (more = {}) => ({ shape: 'pen', closed: true, pts: [[0, 0], [10, 0], [10, 10], [0, 10]].map(([x, y]) => ({ x, y })), ...more });
const icon = (nodes, more = {}, layer = {}) => normalizeGlyph({ name: 'x', weight: 1, layers: [{ id: 'a', paint: 'fill', node: { op: 'union', children: nodes }, ...layer }], ...more });
const path = glyph => new paper.CompoundPath(core.resolve(glyph)[0].d), area = glyph => Math.abs(path(glyph).area);
const at = (glyph, x, y) => path(glyph).getNearestPoint([x, y]).getDistance([x, y]);

test('only tagged corners get the treatment, round or chamfered, and the recipe keeps the sharp anchor', () => {
  const chamfer = icon([box({ roundingAnchors: [0] })], { corner: { style: 'chamfer', size: 2 } });
  assert.equal(area(chamfer), 100 - 2); assert.ok(at(chamfer, 10, 10) < 1e-6); assert.equal(chamfer.layers[0].node.children[0].pts.length, 4); assert.ok(core.resolve(chamfer)[0].d.startsWith('M0 2L2 0'));
  const round = icon([box({ roundingAnchors: [0] })], { corner: { style: 'round', size: 2 } }); assert.ok(Math.abs(area(round) - (100 - (4 - Math.PI))) < .01); assert.ok(core.resolve(round)[0].d.includes('C'));
});
test('a shape without tags keeps following the library, and tags without a corner setting change nothing', () => {
  const library = { setStyle: { rounding: 1 } }, plain = icon([box()], library), d = core.resolve(plain)[0].d;
  assert.equal(core.resolve(icon([box()], { ...library, corner: { style: 'chamfer', size: 3 } }))[0].d, d);
  assert.equal(core.resolve(icon([box({ roundingAnchors: [1] })]))[0].d, core.resolve(icon([box()]))[0].d);
  assert.ok(Math.abs(area(icon([box({ roundingAnchors: [0] })], library)) - (100 - (1 - Math.PI / 4))) < .01); // the library's size
});
test('a large size never runs past the middle of an edge', () => {
  const glyph = icon([box({ roundingAnchors: [0, 1, 2, 3] })], { corner: { style: 'chamfer', size: 6 } }); assert.equal(Math.round(area(glyph) * 100) / 100, 100 - 4 * (4.5 * 4.5) / 2);
});
test('tagged corners work through Booleans, transforms, mirrors and on open lines', () => {
  const cut = icon([{ op: 'union', boolean: true, children: [box(), { ...box({ roundingAnchors: [0] }), combine: 'cut', pts: [[5, 5], [20, 5], [20, 20], [5, 20]].map(([x, y]) => ({ x, y })) }] }], { corner: { style: 'chamfer', size: 2 } });
  assert.equal(Math.round(area(cut)), 75 + 2); // the inside corner is filled by the chamfer
  const turned = icon([{ op: 'union', transform: { rotate: 90, origin: [5, 5] }, children: [box({ roundingAnchors: [0] })] }], { corner: { style: 'chamfer', size: 2 } }); assert.ok(at(turned, 10, 0) > 1); assert.ok(at(turned, 0, 0) < 1e-6);
  const mirrored = icon([box({ roundingAnchors: [0] })], { corner: { style: 'chamfer', size: 2 }, symmetry: { mirror: 'x' } }); assert.ok(at(mirrored, 0, 0) > 1 && at(mirrored, 24, 0) > 1 && at(mirrored, 24, 10) < 1e-6);
  const line = { shape: 'pen', closed: false, roundingAnchors: [1], pts: [[0, 0], [10, 0], [10, 10]].map(([x, y]) => ({ x, y })) }; assert.ok(at(icon([line], { corner: { style: 'chamfer', size: 2 } }, { paint: 'stroke' }), 10, 0) > 1);
});
test('tagging starts from what the library does and can be taken back', () => {
  const node = box(), glyph = icon([node]), pen = glyph.layers[0].node.children[0], points = [0, 1, 2, 3];
  assert.deepEqual(cornerState(glyph, glyph.layers[0], [{ node: pen, indices: points }]), { on: false, some: false, style: 'round', size: 0 });
  toggleCorners(glyph, glyph.layers[0], [{ node: pen, indices: [1] }]); assert.deepEqual(pen.roundingAnchors, [1]); assert.deepEqual(glyph.corner, { style: 'round', size: 1.5 }); assert.equal(cornerState(glyph, glyph.layers[0], [{ node: pen, indices: points }]).some, true);
  toggleCorners(glyph, glyph.layers[0], [{ node: pen, indices: points }]); assert.deepEqual(pen.roundingAnchors, points); toggleCorners(glyph, glyph.layers[0], [{ node: pen, indices: points }]); assert.equal(pen.roundingAnchors, undefined);
  const rounded = icon([box()], { setStyle: { rounding: 1 } }), own = rounded.layers[0].node.children[0]; assert.equal(cornerState(rounded, rounded.layers[0], [{ node: own, indices: points }]).on, true);
  toggleCorners(rounded, rounded.layers[0], [{ node: own, indices: [2], all: points }]); assert.deepEqual(own.roundingAnchors, [0, 1, 3]); assert.equal(rounded.corner, undefined);
  toggleCorners(rounded, rounded.layers[0], [{ node: own, indices: [0, 1, 3], all: points }]); assert.deepEqual(own.roundingAnchors, []); // sharp stays sharp in a library that rounds
});
test('sharp anchors are the ones that can be rounded', () => {
  const node = { shape: 'pen', closed: false, pts: [{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }] };
  assert.deepEqual(sharpAnchors(node, core), [2, 3]); assert.deepEqual(node.pts.map((_, i) => !!roundableAnchor(node, i, core)), [false, false, true, true, false]);
});
test('a shape that becomes a path, or a path that becomes a shape, keeps what it does in its group', () => {
  const own = { combine: 'cut', ownStyle: { paint: 'fill' }, beforeMirror: true }, pick = node => ({ combine: node.combine, ownStyle: node.ownStyle, beforeMirror: node.beforeMirror });
  assert.deepEqual(pick(core.toPen({ shape: 'rect', x: 0, y: 0, w: 4, h: 4, ...own })), own); assert.deepEqual(pick(regularEllipse({ ...box(own) }, core)), own);
});
test('an imported corner setting is checked', () => {
  for (const corner of [{ style: 'melt', size: 1 }, { style: 'round', size: -1 }, { style: 'round', size: 'x' }, 'x']) assert.throws(() => icon([box()], { corner }), /corner/);
});
