import test from 'node:test';
import assert from 'node:assert/strict';
import paper from 'paper';
import { createGlyphCore } from '../src/glyph-core.js';
import { normalizeGlyph } from '../src/library-io.js';
import { cornerLook, exceptionsOf, setIconCorner, setIconEnds, setOwn, clearOwn, cornersLikeBefore } from '../src/corner-treatment.js';

paper.setup(new paper.Size(24, 24));
const core = createGlyphCore(paper), clone = value => structuredClone(value);
const path = (pts, closed = false, more = {}) => ({ shape: 'pen', name: 'path', closed, pts: pts.map(([x, y, own = {}]) => ({ x, y, ...own })), ...more });
const box = (own = {}, more = {}) => path([[4, 4, own], [20, 4], [20, 20], [4, 20]], true, more);
const icon = (children, more = {}) => normalizeGlyph({ name: 'one', weight: 2, layers: [{ id: 'a', name: 'a', paint: 'stroke', node: { op: 'union', children } }], ...more });
const area = glyph => Math.abs(new paper.CompoundPath(core.resolve(glyph)[0].d).area);
const svg = glyph => core.toSVG(glyph, { mode: 'baked' });

test('one setting rounds every corner of the icon, also of shapes that are not paths', () => {
  const round = icon([box()], { corner: { style: 'round', size: 2, all: true } }); assert.ok(Math.abs(area(round) - (256 - 4 * (4 - Math.PI))) < .02);
  const rect = icon([{ shape: 'rect', name: 'r', x: 4, y: 4, w: 16, h: 16 }], { corner: { style: 'chamfer', size: 2, all: true } }); assert.equal(Math.round(area(rect)), 256 - 8);
  assert.equal(Math.round(area(icon([box()], { corner: { style: 'sharp', size: 2, all: true } }))), 256);
});

test('a point can be an exception: sharp, chamfered or with a size of its own', () => {
  const all = { corner: { style: 'round', size: 2, all: true } }, three = 3 * (4 - Math.PI);
  assert.ok(Math.abs(area(icon([box({ corner: { style: 'sharp', size: 0 } })], all)) - (256 - three)) < .02);
  assert.ok(Math.abs(area(icon([box({ corner: { style: 'chamfer', size: 4 } })], all)) - (256 - three - 8)) < .02);
  assert.ok(Math.abs(area(icon([box({ corner: { style: 'round', size: 4 } })], all)) - (256 - three - (16 - 4 * Math.PI))) < .05);
});

test('exceptions follow their point through turns, mirrors, arrays and one-sided mirroring', () => {
  const own = { corner: { style: 'chamfer', size: 2 } }, all = { corner: { style: 'sharp', size: 0, all: true } };
  assert.equal(Math.round(area(icon([box(own, { transform: { rotate: 30 } })], all)) * 10) / 10, 254);
  const small = path([[2, 2, own], [8, 2], [8, 8], [2, 8]], true), one = icon([small], { ...all, symmetry: { mirror: 'x', rotate: 1 } }); assert.equal(Math.round(area(one)), 2 * (36 - 2));
  core.startOneSided(one); assert.equal(Math.round(area(one)), 2 * (36 - 2));
  assert.equal(Math.round(area(icon([{ ...clone(small), array: { kind: 'row', count: 2, spacing: 8, angle: 0 } }], all))), 2 * (36 - 2));
  assert.equal(Math.round(area(icon([{ op: 'union', name: 'g', children: [clone(small)], transform: { rotate: 90, origin: [12, 12] } }], all))), 34);
});

test('sharp, round and beveled joins are drawn as chosen, and one path can have several', () => {
  const line = path([[4, 20], [4, 4], [20, 4]]); const join = corner => svg(icon([line], { corner: { ...corner, all: true } })).match(/stroke-linejoin="(\w+)"/)[1];
  assert.equal(join({ style: 'sharp', size: 0 }), 'miter'); assert.equal(join({ style: 'round', size: 0 }), 'round'); assert.equal(join({ style: 'chamfer', size: 0 }), 'bevel'); assert.equal(join({ style: 'chamfer', size: 2 }), 'miter');
  const mixed = svg(icon([path([[4, 20], [4, 4, { corner: { style: 'sharp', size: 0 } }], [20, 4], [20, 20]])], { corner: { style: 'round', size: 0, all: true } }));
  assert.match(mixed, /stroke-linejoin="bevel"/); assert.equal(mixed.match(/data-join="miter"/g).length, 1); assert.equal(mixed.match(/data-join="round"/g).length, 1);
  assert.doesNotMatch(svg(icon([path([[4, 20], [4, 4, { corner: { style: 'round', size: 2 } }], [20, 4]])], { corner: { style: 'round', size: 1, all: true } })), /data-join/); // the same join everywhere needs no extra pieces
});

test('line ends: flat, square or round for the icon, and for one end alone', () => {
  const line = own => path([[4, 12, own], [20, 12]]), cap = glyph => svg(glyph).match(/stroke-linecap="(\w+)"/)[1];
  for (const ends of ['butt', 'square', 'round']) assert.equal(cap(icon([line()], { ends })), ends);
  const mixed = svg(icon([line({ end: 'square' })], { ends: 'round' })); assert.match(mixed, /stroke-linecap="butt"/); assert.equal(mixed.match(/data-end="square"/g).length, 1); assert.equal(mixed.match(/data-end="round"/g).length, 1);
  assert.equal(svg(icon([line({ end: 'butt' })], { ends: 'round' })).match(/data-end=/g).length, 1);
  assert.equal(cap(icon([line()], { ends: 'square', setStyle: { rounding: 1 } })), 'square'); // what the icon says goes before the library
});

test('the first change keeps the look: older corner tags become the setting and its exceptions', () => {
  const tagged = icon([box({}, { roundingAnchors: [0, 1, 2] })], { corner: { style: 'round', size: 2 } }), before = svg(tagged); cornersLikeBefore(tagged, core);
  assert.deepEqual(tagged.corner, { style: 'round', size: 2, all: true }); assert.equal(exceptionsOf(tagged, core).length, 1); assert.equal(tagged.layers[0].node.children[0].roundingAnchors, undefined);
  assert.equal(new paper.CompoundPath(core.resolve(tagged)[0].d).children[0].segments.length, 7); assert.equal(core.resolve(tagged)[0].d, before.match(/ d="([^"]+)"/)[1]);
  const plain = icon([box()]), same = svg(plain); cornersLikeBefore(plain, core); assert.equal(svg(plain), same); assert.deepEqual(plain.corner, { style: 'round', size: 0, all: true });
  const library = icon([box()], { setStyle: { rounding: 1 } }), d = core.resolve(library)[0].d; cornersLikeBefore(library, core); assert.equal(core.resolve(library)[0].d, d); assert.deepEqual(library.corner, { style: 'round', size: 1, all: true });
});

test('setting, changing and clearing', () => {
  const glyph = icon([box(), path([[4, 22], [20, 22]])]), [shape, line] = glyph.layers[0].node.children;
  setIconCorner(glyph, core, { style: 'round' }); assert.deepEqual(glyph.corner, { style: 'round', size: 1.5, all: true });
  setOwn(glyph, core, [{ node: shape, index: 1 }], { style: 'sharp' }); assert.deepEqual(shape.pts[1].corner, { style: 'sharp', size: 1.5 }); assert.deepEqual(cornerLook(glyph, shape, 1), { style: 'sharp', size: 1.5, own: true });
  setIconCorner(glyph, core, { size: 3 }); assert.deepEqual(cornerLook(glyph, shape, 0), { style: 'round', size: 3, own: false }); assert.equal(shape.pts[1].corner.style, 'sharp');
  setIconEnds(glyph, 'butt'); setOwn(glyph, core, [{ node: line, index: 0 }], { end: 'square' }); assert.equal(line.pts[0].end, 'square');
  assert.deepEqual(exceptionsOf(glyph, core).map(({ index, kind }) => [index, kind]), [[1, 'corner'], [0, 'end']]);
  clearOwn(glyph, core, [{ node: shape, index: 1 }]); assert.equal(exceptionsOf(glyph, core).length, 1); clearOwn(glyph, core); assert.equal(exceptionsOf(glyph, core).length, 0); assert.equal(line.pts[0].end, undefined);
});

test('imported settings are checked', () => {
  for (const point of [{ corner: { style: 'melt', size: 1 } }, { corner: { style: 'round', size: -1 } }, { corner: 'x' }, { end: 'pointy' }]) assert.throws(() => icon([box(point)]));
  assert.throws(() => icon([box()], { ends: 'pointy' })); assert.throws(() => icon([box()], { corner: { style: 'round', size: 1, all: 'x' } }));
});
