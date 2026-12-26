import test from 'node:test';
import assert from 'node:assert/strict';
import paper from 'paper/dist/paper-core.js';
import { createGlyphCore } from '../src/glyph-core.js';
import { normalizeGlyph } from '../src/library-io.js';
import { copiedLayers, layersFromOriginal, pastedLayers } from '../src/start-from.js';

new paper.Project(); const core = createGlyphCore(paper); let n = 0; const newId = () => `n${n++}`;
const pen = (pts, more = {}) => ({ shape: 'pen', closed: true, pts: pts.map(([x, y]) => ({ x, y })), ...more }), box = (x, y, s, more) => pen([[x, y], [x + s, y], [x + s, y + s], [x, y + s]], more), line = (y, more = {}) => ({ shape: 'pen', name: 'air', closed: false, pts: [{ x: 4, y }, { x: 20, y }], ...more });
const layer = (id, name, children, more = {}) => ({ id, name, paint: 'stroke', node: { op: 'union', children }, ...more }), icon = (layers, more = {}) => ({ name: 'one', group: 'T', weight: 1.6, layers, ...more });
const look = (layers, more) => core.resolve(icon(layers, more)).map(({ paint, d }) => { const path = new paper.CompoundPath(d); return [paint, Math.round(Math.abs(path.area) * 100) / 100, ...['x', 'y', 'width', 'height'].map(k => Math.round(path.bounds[k] * 100) / 100)]; });

const bar = (x, y, w, h) => { const r = Math.min(w, h) / 2, k = r * .4477; return { shape: 'pen', closed: true, pts: [{ x: x + r, y, in: [-(r - k), 0] }, { x: x + w - r, y, out: [r - k, 0] }, { x: x + w, y: y + r, in: [0, -(r - k)] }, { x: x + w, y: y + h - r, out: [0, r - k] }, { x: x + w - r, y: y + h, in: [r - k, 0] }, { x: x + r, y: y + h, out: [-(r - k), 0] }, { x, y: y + h - r, in: [0, r - k] }, { x, y: y + r, out: [0, -(r - k)] }] }; };
test('solid parts of an original become outlines, holes included, and look the same', () => {
  const original = { layers: [{ id: 'art', name: 'Artwork', paint: 'fill', node: { op: 'compound', children: [box(2, 2, 10), box(6, 6, 2), box(14, 14, 7)] } }] }, had = structuredClone(original), { layers: made, lines, solids } = layersFromOriginal(original, newId);
  assert.deepEqual([lines, solids], [0, 2]); assert.deepEqual(made.map(l => [l.name, l.paint, l.node.children.length]), [['Artwork', 'fill', 2]]); assert.deepEqual(made[0].node.children.map(n => n.op || n.shape).sort(), ['compound', 'pen']); assert.deepEqual(original, had); normalizeGlyph(icon(made)); assert.deepEqual(look(made), look(original.layers));
  const names = made[0].node.children.map(({ name }) => name); assert.equal(new Set(names).size, 2); assert.ok(names.every(Boolean));
});
test('parts drawn with a line come back as lines in the thickness of the library', () => {
  const original = { layers: [{ id: 'old', paint: 'fill', node: { op: 'compound', children: [bar(3, 4, 18, 1.6), bar(3, 10, 18, 1.6), bar(11, 13, 1.6, 9)] } }] }, { layers: [made, ...rest], lines, solids } = layersFromOriginal(original, newId); assert.deepEqual([lines, solids, rest.length], [3, 0, 0]); assert.equal(made.paint, 'stroke'); assert.equal(made.strokeWidth ?? null, null); assert.ok(made.name); normalizeGlyph(icon([made]));
  const ends = made.node.children.map(n => n.pts.map(p => [p.x, p.y].map(v => Math.round(v * 10) / 10)).sort((a, b) => a[0] - b[0] || a[1] - b[1])); for (const want of [[[3.8, 4.8], [20.2, 4.8]], [[3.8, 10.8], [20.2, 10.8]], [[11.8, 13.8], [11.8, 21.2]]]) assert.ok(ends.some(e => JSON.stringify(e) === JSON.stringify(want)), JSON.stringify(ends));
});
test('an original with both gives two layers, the lines on top', () => {
  const { layers, lines, solids } = layersFromOriginal({ layers: [{ id: 'old', name: 'Old icon', paint: 'fill', color: '#ff0000', node: { op: 'compound', children: [box(3, 3, 8), bar(3, 16, 18, 1.6)] } }] }, newId); assert.deepEqual([lines, solids], [1, 1]); assert.deepEqual(layers.map(l => [l.name, l.paint, l.color]), [['Old icon', 'fill', '#ff0000'], ['Old icon lines', 'stroke', '#ff0000']]); assert.equal(new Set(layers.map(l => l.id)).size, 2);
});
test('a subtraction and an original of lines stay what they are', () => {
  const cut = { layers: [{ id: 'c', name: 'Cut', paint: 'fill', node: { op: 'subtract', children: [box(2, 2, 12), box(6, 6, 2)] } }] }; assert.deepEqual(look(layersFromOriginal(cut, newId).layers), look(cut.layers));
  const own = { layers: [layer('a', 'Body', [line(5)]), layer('b', 'Air', [line(9), line(12)])] }, { layers: made } = layersFromOriginal(own, newId); assert.deepEqual(made.map(l => [l.name, l.paint, l.node.children.length]), [['Body', 'stroke', 1], ['Air', 'stroke', 2]]); assert.ok(made.every(l => !['a', 'b'].includes(l.id))); assert.deepEqual(look(made), look(own.layers));
});
test('pasted layers keep their order, names and looks, get ids of their own, and leave the rest alone', () => {
  const array = { kind: 'row', count: 3, rows: 2, spacing: 3, angle: 90, sweep: 360, x: 12, y: 12 }, source = icon([layer('a', 'Body', [box(3, 3, 5)], { paint: 'fill', color: '#3377ff' }), layer('b', 'Air', [line(9, { array })])]), target = icon([layer('a', 'Body', [line(20)])]), had = structuredClone([source, target]);
  const next = pastedLayers(target, copiedLayers(source), newId); assert.deepEqual(next.layers.map(l => l.name), ['Body', 'Body', 'Air']); assert.deepEqual(next.layers[0], target.layers[0]); assert.equal(new Set(next.layers.map(l => l.id)).size, 3); assert.equal(next.layers[1].color, '#3377ff'); assert.deepEqual(next.layers[2].node.children[0].array, array); assert.deepEqual([source, target], had); assert.deepEqual(look(next.layers.slice(1)), look(source.layers));
  next.layers[2].node.children[0].pts[0].x = 1; assert.equal(source.layers[1].node.children[0].pts[0].x, 4);
});
test('the mirror of the whole icon goes along with its layers, and the other icon keeps its own', () => {
  const source = icon([layer('a', 'Half', [pen([[3, 4], [8, 4], [8, 10]], { name: 'half', closed: false })])], { symmetry: { mirror: 'x', rotate: 1, axis: { x: 12, y: 12, angle: 0 } } }), target = icon([layer('t', 'Own', [line(20)])]), next = pastedLayers(target, copiedLayers(source), newId);
  assert.equal(next.symmetry, target.symmetry); const seen = core.resolve({ ...next, layers: [next.layers[1]] })[0].d, want = core.resolve(source)[0].d, size = d => { const { x, right, y, bottom } = new paper.CompoundPath(d).bounds; return [x, right, y, bottom].map(v => Math.round(v * 100) / 100); }; assert.deepEqual(size(seen), size(want)); assert.deepEqual(size(seen), [3, 21, 4, 10]);
  const mirrored = icon([layer('t', 'Own', [line(20)])], { symmetry: { mirror: 'x', rotate: 1, axis: { x: 12, y: 12, angle: 0 } } }), pasted = pastedLayers(mirrored, copiedLayers(icon([layer('a', 'Body', [box(3, 3, 5)])])), newId); assert.deepEqual(size(core.resolve({ ...pasted, layers: [pasted.layers[1]] })[0].d), [3, 8, 3, 8], 'what was not mirrored does not become mirrored');
});
test('only the selected shapes, each in a layer with its name, where they are seen', () => {
  const source = icon([layer('a', 'Body', [box(3, 3, 5, { name: 'one' }), box(10, 3, 5, { name: 'two' })], { color: '#ff0000' }), layer('b', 'Set', [{ op: 'union', name: 'group', transform: { origin: [12, 12], rotate: 90 }, children: [line(9), line(14, { name: 'low' })] }]), layer('c', 'Rest', [line(22)])]);
  const copied = copiedLayers(source, [{ l: 0, p: [1] }, { l: 1, p: [0, 1] }]), next = pastedLayers(icon([]), copied, newId); assert.deepEqual(next.layers.map(l => l.name), ['Body', 'Set']); assert.equal(next.layers[0].color, '#ff0000'); assert.deepEqual(look([next.layers[0]])[0].slice(2), [10, 3, 5, 5]); const [, , x, y, w, h] = look([next.layers[1]])[0]; assert.deepEqual([x, y, w, h], [10, 4, 0, 16]);
  assert.equal(copiedLayers(source, [{ l: 0, p: null }]).layers[0].node.children.length, 2);
});
test('an original of 12 lines is ready within 60 ms', () => {
  const original = { layers: [{ id: 'art', paint: 'fill', node: { op: 'compound', children: Array.from({ length: 12 }, (_, i) => bar(2 + i % 2 * 10, 1 + Math.floor(i / 2) * 3.6, 9, 1.4)) } }] }; layersFromOriginal(original, newId); const t = performance.now(), { lines } = layersFromOriginal(original, newId); assert.equal(lines, 12); const ms = performance.now() - t; assert.ok(ms < 60, `${ms.toFixed(0)} ms`);
});
test('a thin arc around a solid disc is not a hole in it', () => {
  const arc = pen([[2, 12], [12, 2], [22, 12], [21, 12], [12, 3], [3, 12]]), disc = box(8, 9, 8), made = layersFromOriginal({ layers: [{ id: 'a', name: 'Art', paint: 'fill', node: { op: 'compound', children: [disc, arc] } }] }, newId); assert.equal(made.lines + made.solids, 2);
});
test('a shape that the mirror of its icon leaves alone is copied without it, and so is one of a layer without mirror', () => {
  const sym = { mirror: 'x', rotate: 1, axis: { x: 12, y: 12, angle: 0 } }, children = [box(2, 2, 4), { ...box(3, 12, 4), unmirrored: true }], source = icon([layer('a', 'Body', children), layer('b', 'Free', [box(4, 18, 3)], { symmetry: false })], { symmetry: sym }); assert.deepEqual(look(pastedLayers(icon([]), copiedLayers(source), newId).layers), look(source.layers, { symmetry: sym }));
});
test('an operand of a turned Boolean is copied where it is seen', () => {
  const cut = { op: 'subtract', name: 'Cut', transform: { rotate: 90 }, children: [box(4, 4, 12), box(4, 4, 3)] }, source = icon([layer('a', 'Body', [cut])]), [copied] = copiedLayers(source, [{ l: 0, p: [0, 1] }]).layers, [, , x, y, w, h] = look([copied])[0]; assert.deepEqual([x, y, w, h].map(Math.round), [13, 4, 3, 3]);
});
test('copied groups become groups of their own', () => {
  const group = { id: 'g', name: 'Set' }, source = icon([layer('a', 'A', [box(2, 2, 4)], { group }), layer('b', 'B', [box(8, 8, 4)], { group })]), next = pastedLayers(source, copiedLayers(source), newId); assert.equal(next.layers[2].group.id, next.layers[3].group.id); assert.notEqual(next.layers[2].group.id, 'g');
});
test('a line from a colored area is drawn in that color', () => {
  const [made] = layersFromOriginal({ layers: [{ id: 'a', name: 'Art', paint: 'fill', fillColor: '#ff0000', fillToken: 'icon.heat', node: bar(4, 11, 16, 1.6) }] }, newId).layers; assert.deepEqual([made.paint, made.color, made.colorToken, made.fillColor], ['stroke', '#ff0000', 'icon.heat', undefined]);
});
const boundsOf = layer => { const path = new paper.CompoundPath(layer.d); return ['x', 'y', 'width', 'height'].map(k => Math.round(path.bounds[k] * 100) / 100); }, bent = (x, y, more = {}) => ({ shape: 'pen', name: `p${x}`, closed: false, pts: [{ x, y }, { x: x + 5, y: y + 1 }, { x: x + 4, y: y + 7 }], ...more });
const pasted = (copied, more) => boundsOf(core.resolve(pastedLayers(icon([layer('z', 'z', [bent(3, 20)])], more), copied, newId))[1]);
test('a turned layer keeps its place in an icon with a mirror, also when it has a mirror itself', () => {
  for (const own of [{}, { symmetry: { mirror: 'x', axis: { x: 14, y: 12, angle: 0 } } }]) for (const symmetry of [undefined, { mirror: 'x', rotate: 1 }]) {
    const from = icon([{ id: 'a', name: 'a', paint: 'stroke', node: { op: 'union', name: 'g', transform: { rotate: 30 }, ...own, children: [bent(3, 3), bent(9, 5)] } }], symmetry ? { symmetry } : {}), was = boundsOf(core.resolve(from)[0]);
    assert.deepEqual(pasted(copiedLayers(from)), was, 'plain icon'); assert.deepEqual(pasted(copiedLayers(from), { symmetry: { mirror: 'x', rotate: 1 } }), was, 'icon with a mirror');
  }
});
test('a shape from a turned group with a mirror of its own is copied where it is seen', () => {
  const group = children => icon([layer('a', 'a', [{ op: 'union', name: 'g', transform: { rotate: 30 }, symmetry: { mirror: 'x', axis: { x: 14, y: 12, angle: 0 } }, children }])]), from = group([bent(3, 3), bent(9, 5)]);
  assert.deepEqual(pasted(copiedLayers(from, [{ l: 0, p: [0, 0] }, { l: 0, p: [0, 1] }])), boundsOf(core.resolve(from)[0]));
});
test('what a half that is mirrored cuts away stays away in the copy', () => {
  const from = icon([layer('a', 'a', [bent(3, 3), bent(15, 15)])], { symmetry: { mirror: 'x', rotate: 1, half: true } }); assert.deepEqual(pasted(copiedLayers(from)), boundsOf(core.resolve(from)[0]));
});
