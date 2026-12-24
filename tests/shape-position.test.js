import test from 'node:test';
import assert from 'node:assert/strict';
import paper from 'paper/dist/paper-core.js';
import { createGlyphCore } from '../src/glyph-core.js';
import { normalizeGlyph } from '../src/library-io.js';
import { createPositioner } from '../src/shape-position.js';

new paper.Project(); const core = createGlyphCore(paper), { under, attach, detach } = createPositioner(core, paper), clone = structuredClone;
const box = (name, x, y, w, h = w, more = {}) => ({ shape: 'rect', name, x, y, w, h, ...more });
const icon = (solids, drawn, more = {}) => normalizeGlyph({ name: 'x', weight: 1, layers: [{ id: 'a', paint: 'fill', node: { op: 'union', children: clone(solids) } }, { id: 'b', paint: 'stroke', node: { op: 'union', children: [clone(drawn)] } }], ...more });
const last = glyph => glyph.layers.at(-1).node.children.at(-1), area = glyph => { const d = core.resolve(glyph)[0].d; return Math.round(Math.abs(new paper.CompoundPath(d).area) * 100) / 100; };
const draw = glyph => { const node = last(glyph), found = under(glyph, node); return found && { node: attach(glyph, node, found.item, found.does), ...found }; };

test('inside cuts, over the edge joins, beside does nothing', () => {
  const inside = icon([box('body', 2, 2, 16)], box('hole', 6, 6, 4)); assert.equal(draw(inside).does, 'cut'); assert.equal(inside.layers.length, 1); assert.equal(area(inside), 256 - 16); assert.deepEqual(inside.layers[0].node.children[0].children.map(n => n.name), ['body', 'hole']); normalizeGlyph(clone(inside));
  const over = icon([box('body', 2, 2, 16)], box('tab', 16, 6, 4)); assert.equal(draw(over).does, 'join'); assert.equal(area(over), 256 + 8);
  assert.equal(draw(icon([box('body', 2, 2, 8)], box('apart', 12, 12, 4))), null); assert.equal(draw(icon([box('body', 2, 2, 8)], box('touching', 10, 2, 4))), null); assert.equal(draw(icon([box('body', 2, 2, 16, 16, { hidden: true })], box('x', 6, 6, 4))), null);
});
test('the topmost solid counts, and a second shape goes into the same group', () => {
  const glyph = icon([box('under', 0, 0, 20), box('top', 2, 2, 16)], box('hole', 6, 6, 4)); assert.equal(draw(glyph).item.name, 'top'); glyph.layers.push({ id: 'c', paint: 'stroke', node: { op: 'union', children: [box('two', 12, 12, 2)] } }); assert.equal(draw(glyph).does, 'cut');
  assert.deepEqual(glyph.layers[0].node.children.map(n => n.children?.map(c => c.name) || n.name), ['under', ['top', 'hole', 'two']]); glyph.layers.push({ id: 'd', paint: 'stroke', node: { op: 'union', children: [box('in the hole', 7, 7, 1)] } }); assert.equal(draw(glyph).item.name, 'under');
});
test('Apart takes the shape out again and leaves the solid as it was; back in gives the same result', () => {
  const glyph = icon([box('body', 2, 2, 16)], box('hole', 6, 6, 4)), before = clone(glyph.layers[0].node), { node, item } = draw(glyph), after = area(glyph);
  const free = detach(glyph, node, () => glyph.layers.push({ id: 'n', paint: 'stroke', node: { op: 'union', children: [] } }) - 1); assert.deepEqual(glyph.layers[0].node, before); assert.equal(glyph.layers[1].node.children[0], free); assert.equal(free.combine, undefined);
  attach(glyph, free, item, 'cut'); assert.equal(area(glyph), after); assert.equal(glyph.layers.length, 1);
});
test('in a turned group the shape stays where it was drawn', () => {
  const ring = { op: 'union', boolean: true, name: 'g', transform: { rotate: 90 }, children: [box('a', 2, 6, 16, 8), box('b', 16, 6, 4, 8)] }, glyph = icon([ring], box('hole', 9, 3, 2, 3)), shown = core.resolve(glyph)[1].d; draw(glyph);
  const hole = new paper.CompoundPath(core.resolve(glyph)[0].d).children.find(p => Math.abs(p.area) < 10).bounds, want = new paper.CompoundPath(shown).bounds; assert.ok(Math.abs(hole.x - want.x) + Math.abs(hole.y - want.y) + Math.abs(hole.height - want.height) < .01);
});
test('with one-sided Mirror a shape on the other half works on the reflection it was drawn on', () => {
  const glyph = icon([box('body', 2, 4, 8, 16)], box('hole', 16, 8, 2), { symmetry: { mirror: 'x', oneSided: 'left' } }); assert.equal(draw(glyph).does, 'cut'); assert.equal(area(glyph), 2 * (128 - 4));
});
test('Apart gives the shape its own layer back, with its name and look', () => {
  const glyph = icon([box('body', 2, 2, 16)], box('hole', 6, 6, 4)); Object.assign(glyph.layers[1], { id: 'accent', name: 'Accent', strokeWidth: 2.5 }); const { node } = draw(glyph); assert.equal(glyph.layers.length, 1); normalizeGlyph(clone(glyph));
  const free = detach(glyph, node, () => glyph.layers.push({ id: 'n', paint: 'stroke', node: { op: 'union', children: [] } }) - 1); const { id, name, paint, strokeWidth } = glyph.layers[1]; assert.deepEqual({ id, name, paint, strokeWidth }, { id: 'accent', name: 'Accent', paint: 'stroke', strokeWidth: 2.5 }); assert.equal(free.ownLayer ?? free.ownStyle, undefined);
});
test('Apart leaves the solid where it is when their group was turned, and the shape can go back in', () => {
  const glyph = icon([box('body', 2, 2, 16, 8)], box('hole', 4, 4, 2)), { node, item } = draw(glyph); glyph.layers[0].node.children[0].transform = { rotate: 90 }; const bounds = i => { const b = new paper.CompoundPath(core.resolve(glyph)[i].d).bounds; return [b.x, b.y, b.width, b.height].map(v => +v.toFixed(3)); }, before = bounds(0), filled = area(glyph);
  const free = detach(glyph, node, () => glyph.layers.push({ id: 'n', paint: 'stroke', node: { op: 'union', children: [] } }) - 1); assert.deepEqual(bounds(0), before); assert.equal(area(glyph), 128); attach(glyph, free, item, 'cut'); assert.deepEqual(bounds(0), before); assert.equal(area(glyph), filled); assert.equal(glyph.layers.length, 1);
});
