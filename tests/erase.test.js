import test from 'node:test';
import assert from 'node:assert/strict';
import paper from 'paper/dist/paper-core.js';
import { createGlyphCore } from '../src/glyph-core.js';
import { normalizeGlyph } from '../src/library-io.js';
import { createEraser, RADIUS } from '../src/erase.js';

new paper.Project(); const core = createGlyphCore(paper), clone = structuredClone;
const pen = (pts, closed = false, more = {}) => ({ shape: 'pen', closed, name: closed ? 'box' : 'line', pts: pts.map(([x, y]) => ({ x, y })), ...more });
const box = (x, y, w, h = w, more) => pen([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true, more), LINE = [[2, 12], [22, 12]];
const icon = (children, layer = {}, more = {}) => normalizeGlyph({ name: 'x', weight: 1, layers: [{ id: 'a', paint: 'stroke', node: { op: 'union', children: clone(children) }, ...layer }], ...more });
const rub = (glyph, ...points) => { const eraser = createEraser(glyph, core, paper); for (const [x, y] of points) eraser.add({ x, y }); return eraser.apply(); };
const kids = glyph => glyph.layers[0].node.children, ends = node => [node.pts[0], node.pts.at(-1)].map(p => [p.x, p.y]);
const near = (a, b, by = .02) => a.flat(3).forEach((v, i) => assert.ok(Math.abs(v - b.flat(3)[i]) < by, `${JSON.stringify(a)} is not ${JSON.stringify(b)}`));
const ink = glyph => core.resolve(glyph).map(l => new paper.CompoundPath(l.d)), covers = (glyph, x, y) => ink(glyph).some((item, i) => glyph.layers[i].paint !== 'stroke' ? item.contains([x, y]) : item.getNearestPoint([x, y]).getDistance([x, y]) < .5);
const GAP = RADIUS + .5; // the line's round ends reach half its thickness into the gap

test('rubbing across a line leaves its two ends as separate lines, exactly where the eraser passed', () => {
  const glyph = icon([pen(LINE)]); assert.equal(rub(glyph, [12, 8], [12, 16]), true); assert.deepEqual(kids(glyph).map(n => n.name), ['line 1', 'line 2']); near(kids(glyph).map(ends), [[[2, 12], [12 - GAP, 12]], [[12 + GAP, 12], [22, 12]]]);
  const end = icon([pen(LINE)]); rub(end, [22, 12]); assert.equal(kids(end).length, 1); assert.equal(kids(end)[0].name, 'line'); near(ends(kids(end)[0]), [[2, 12], [22 - GAP, 12]]);
  const missed = icon([pen(LINE)]), before = clone(missed); assert.equal(rub(missed, [12, 5], [20, 5]), false); assert.deepEqual(missed, before);
});
test('curves keep their form and anchors keep their corner tags', () => {
  const curve = { shape: 'pen', closed: false, name: 'c', pts: [{ x: 2, y: 12, out: [4, -8] }, { x: 12, y: 6, in: [-4, 0], out: [4, 0] }, { x: 22, y: 12, in: [-4, -8] }], roundingAnchors: [1] }, glyph = icon([curve]), was = ink(glyph)[0]; rub(glyph, [20, 8], [20, 11]);
  const now = ink(glyph)[0]; for (const path of now.children) for (let i = 0; i <= 10; i++) { const p = path.getPointAt(path.length * i / 10); assert.ok(was.getNearestPoint(p).getDistance(p) < .01); }
  assert.deepEqual(kids(glyph)[0].roundingAnchors, [1]); assert.equal(kids(glyph)[1]?.roundingAnchors, undefined);
});
test('an outline opens; a second pass makes two pieces; rubbing it all out removes it', () => {
  const glyph = icon([box(4, 4, 14)]); rub(glyph, [11, 2], [11, 6]); assert.equal(kids(glyph).length, 1); assert.equal(kids(glyph)[0].closed, false); assert.equal(kids(glyph)[0].pts.length, 6); near(ends(kids(glyph)[0]), [[11 + GAP, 4], [11 - GAP, 4]]);
  rub(glyph, [11, 16], [11, 20]); assert.equal(kids(glyph).length, 2); assert.ok(covers(glyph, 4, 10) && covers(glyph, 18, 10) && !covers(glyph, 11, 4) && !covers(glyph, 11, 18));
  const small = icon([box(10, 10, 1), pen(LINE.map(([x]) => [x, 20]))]); rub(small, [10, 10.5], [11, 10.5]); assert.deepEqual(kids(small).map(n => n.name), ['line']);
});
test('a solid gets a cut the width of the eraser; more rubbing goes into the same cut', () => {
  for (const paint of ['fill', 'both']) {
    const glyph = icon([box(4, 4, 16, 16, { combine: 'cut' })], { paint }); rub(glyph, [2, 12], [10, 12]); const group = kids(glyph)[0]; assert.equal(group.boolean, true); assert.equal(group.name, 'Erased box'); assert.equal(group.combine, 'cut'); assert.deepEqual(group.children.map(n => n.name), ['box', 'Eraser']); assert.deepEqual(group.children[0].pts, box(4, 4, 16).pts);
    const edge = ink(glyph)[0], half = paint === 'both' ? .5 : 0; assert.ok(Math.abs(edge.getNearestPoint([7, 12 + RADIUS]).getDistance([7, 12 + RADIUS]) - half) < .03, paint);
    rub(glyph, [18, 6], [18, 8]); assert.equal(kids(glyph)[0].children.length, 2); assert.ok(!covers(glyph, 18, 7) && !covers(glyph, 7, 12) && covers(glyph, 15, 15)); normalizeGlyph(clone(glyph));
  }
  const gone = icon([box(10, 10, 1.5)], { paint: 'fill' }); rub(gone, [10, 10], [11.5, 11.5], [11.5, 10], [10, 11.5]); assert.equal(gone.layers.length, 0);
});
test('a scribble that goes around leaves what is in the middle', () => {
  const glyph = icon([box(2, 2, 20)], { paint: 'fill' }); rub(glyph, [7, 7], [17, 7], [17, 17], [7, 17], [7, 7]); assert.ok(covers(glyph, 12, 12) && !covers(glyph, 7, 12) && covers(glyph, 3, 3));
});
test('a Boolean group takes the cut itself; as an outline it loses just that part of the outline', () => {
  const group = { op: 'union', boolean: true, name: 'g', children: [box(4, 4, 10), box(10, 10, 10)] }, solid = icon([group], { paint: 'fill' }); rub(solid, [12, 12]); assert.deepEqual(kids(solid)[0].children.map(n => [n.name, n.combine]), [['box', undefined], ['box', undefined], ['Eraser', 'cut']]); assert.ok(!covers(solid, 12, 12) && covers(solid, 6, 6));
  const outline = icon([group]); rub(outline, [4, 8]); assert.ok(!covers(outline, 4, 8) && covers(outline, 4, 5) && covers(outline, 9, 4) && !covers(outline, 12, 12)); assert.ok(!core.resolve(outline)[0].d.includes('Z'));
  const old = icon([{ op: 'subtract', name: 'ring', children: [box(2, 2, 20), box(8, 8, 8)] }], { paint: 'fill' }); rub(old, [4, 4]); assert.ok(!covers(old, 4, 4) && !covers(old, 12, 12) && covers(old, 4, 12));
});
test('two outlines that read as one do not show their hidden lines when one is erased', () => {
  const glyph = icon([box(4, 4, 10), box(10, 10, 10)]); rub(glyph, [4, 8]); assert.ok(!covers(glyph, 4, 8) && !covers(glyph, 12, 14) && !covers(glyph, 14, 12) && covers(glyph, 20, 15));
});
test('erasing on a mirrored half or a turned group changes the real shape once', () => {
  const sym = { mirror: 'x', oneSided: 'left' }, glyph = icon([pen([[3, 6], [3, 20]])], {}, { symmetry: sym }); rub(glyph, [21, 12]); assert.equal(kids(glyph).length, 2); assert.ok(!covers(glyph, 3, 12) && !covers(glyph, 21, 12) && covers(glyph, 21, 7));
  const crossing = icon([box(4, 4, 14)], {}, { symmetry: sym }), hidden = clone(crossing); rub(crossing, [20, 10]); assert.ok(!covers(crossing, 4, 10) && !covers(crossing, 20, 10) && covers(crossing, 4, 6) && covers(crossing, 12, 4) && covers(crossing, 20, 6)); assert.ok(!covers(crossing, 18, 10) && !covers(crossing, 6, 10)); assert.ok(hidden);
  const far = icon([pen([[14, 6], [21, 6], [21, 18], [9, 18]])], {}, { symmetry: sym }), before = ink(far)[0]; rub(far, [3, 12]); const after = ink(far)[0]; assert.ok(!covers(far, 3, 12) && !covers(far, 21, 12)); for (const p of after.children) assert.ok(before.getNearestPoint(p.getPointAt(p.length / 2)).getDistance(p.getPointAt(p.length / 2)) < .02);
  const turned = icon([{ op: 'union', name: 't', transform: { rotate: 90 }, children: [pen(LINE), pen([[2, 14], [22, 14]])] }]); rub(turned, [13, 20]); assert.ok(!covers(turned, 13, 20) && covers(turned, 13, 5) && covers(turned, 11, 20) && covers(turned, 11, 5));
});
test('a shape that is not a path becomes one; hidden and unhit layers are left alone', () => {
  const rect = icon([{ shape: 'rect', name: 'r', x: 4, y: 4, w: 12, h: 12 }, { shape: 'circle', name: 'c', cx: 20, cy: 20, r: 2 }]); rub(rect, [10, 4]); assert.deepEqual(kids(rect).map(n => n.shape), ['pen', 'circle']);
  const hidden = icon([pen(LINE)], { visible: false }); assert.equal(rub(hidden, [12, 12]), false);
});
