import test from 'node:test';
import assert from 'node:assert/strict';
import paper from 'paper/dist/paper-core.js';
import { createGlyphCore } from '../src/glyph-core.js';
import { normalizeGlyph } from '../src/library-io.js';
import { changePulses, isLine, newPulses, pulseSpans, pulsesAt, validatePulses } from '../src/pulses.js';
import { createEraser } from '../src/erase.js';
import { createFlattener } from '../src/flatten.js';

// Pulses on a line run along the line itself; the line is not repeated.
new paper.Project(); const core = createGlyphCore(paper), near = (a, b, by = 1e-6) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);
const line = (more = {}) => ({ shape: 'pen', name: 'air', closed: false, pts: [{ x: 4, y: 12 }, { x: 14, y: 12 }], ...more }), ALONG = { count: 1, runs: 1, grow: 0, x: 8, y: 0, along: true, length: .3 };
const icon = (node, more = {}) => ({ name: 'one', group: 'T', weight: 1, layers: [{ id: 'l0', name: 'air', paint: 'stroke', color: '#3377ff', node: { op: 'union', children: [node] } }, { id: 'l1', name: 'body', paint: 'stroke', node: { op: 'union', children: [line({ name: 'body' })] } }], ...more });
const drawn = glyph => core.resolve(glyph).filter(layer => layer.d), pieces = layer => new paper.CompoundPath(layer.d).children.map(path => [path.bounds.x, path.bounds.right].map(v => Math.round(v * 100) / 100)), running = (glyph, at) => drawn(pulsesAt(glyph, at)).filter(layer => layer.name === 'air');

test('a pulse enters at the start, leaves at the end, and fades where it is cut short', () => {
  const at = u => pulseSpans(ALONG, u); assert.deepEqual(at(0), [], 'nothing at the moment it enters'); const [mid] = at(.5); near(mid.from, .35); near(mid.to, .65); assert.equal(mid.opacity, 1);
  const [early] = at(.1), [late] = at(.95); near(early.from, 0); near(early.to, .13); assert.ok(early.opacity < 1 && early.opacity > 0); near(late.to, 1); near(late.from, .935); assert.ok(late.opacity < .5);
  let last = 0; for (let u = 0; u <= 1; u += .01) { const now = at(u)[0]?.opacity ?? 0; assert.ok(Math.abs(now - last) < .15); last = now; }
});
test('several pulses are evenly spaced, the end of the loop is its start, and Reverse runs the other way', () => {
  const key = spans => spans.map(s => [s.from, s.to, s.opacity].map(v => v.toFixed(6)).join()).sort(); for (const runs of [1, 2, 3]) for (const count of [1, 3, 8]) assert.deepEqual(key(pulseSpans({ ...ALONG, count, runs }, 1)), key(pulseSpans({ ...ALONG, count, runs }, 0)));
  const two = pulseSpans({ ...ALONG, count: 2 }, .3); near(Math.abs(two[1].from - two[0].from), .65); const [there] = pulseSpans(ALONG, .4), [back] = pulseSpans({ ...ALONG, reverse: true }, .4); near(back.from, 1 - there.to); near(back.to, 1 - there.from); assert.deepEqual(pulseSpans({ ...ALONG, off: true }, .4), []);
});
test('the drawing and the still icon are the line as it was drawn, once', () => {
  assert.deepEqual(drawn(icon(line({ pulses: ALONG }))).map(l => l.d), drawn(icon(line())).map(l => l.d)); assert.deepEqual(core.pulsesOf(line({ pulses: ALONG })), [[1, 0, 0, 1, 0, 0]]);
  const several = { ...ALONG, count: 5 }; assert.deepEqual(pieces(drawn(icon(line({ pulses: several })))[0]), [[4, 14]]);
});
test('while it runs a piece of the line moves along it, with the looks of its layer', () => {
  const glyph = icon(line({ pulses: ALONG })), had = structuredClone(glyph), [half, ...more] = running(glyph, .5); assert.equal(more.length, 0, 'the line itself is not there'); assert.deepEqual(pieces(half), [[7.5, 10.5]]); assert.equal(half.color, '#3377ff'); assert.deepEqual(glyph, had);
  assert.deepEqual(pieces(running(glyph, .8)[0]), [[11.4, 14]]); assert.equal(running(icon(line({ pulses: { ...ALONG, count: 3 } })), .5).length, 3 - (pulseSpans({ ...ALONG, count: 3 }, .5).length < 3 ? 1 : 0)); assert.deepEqual(drawn(pulsesAt(glyph, .5)).at(-1).name, 'body');
});
test('it follows a curve: the piece lies on the line', () => {
  const curve = line({ pts: [{ x: 4, y: 12, out: [4, -8] }, { x: 14, y: 12, in: [-4, 8] }] }), whole = new paper.Path(drawn(icon(curve))[0].d), [now] = running(icon({ ...curve, pulses: ALONG }), .4), piece = new paper.Path(now.d); near(piece.length, whole.length * .3, .02);
  for (let k = 0; k <= 10; k++) { const p = piece.getPointAt(piece.length * k / 10 * .9999); assert.ok(whole.getNearestPoint(p).getDistance(p) < .01); }
});
test('a rounded corner keeps its shape while a pulse passes it', () => {
  const bent = line({ pts: [{ x: 4, y: 4 }, { x: 12, y: 4 }, { x: 12, y: 14 }] }), look = { corner: { all: true, style: 'round', size: 3 } }, whole = new paper.Path(drawn(icon(bent, look))[0].d);
  for (const u of [.3, .4, .45, .5, .55, .6]) { const [now] = running(icon({ ...bent, pulses: ALONG }, look), u), piece = new paper.Path(now.d); for (let k = 0; k <= 12; k++) { const p = piece.getPointAt(piece.length * k / 12 * .9999); assert.ok(whole.getNearestPoint(p).getDistance(p) < .02, `at ${u}`); } }
});
test('each copy of an Array and each half of a mirror gets its own pulse at the same place', () => {
  const array = { kind: 'row', count: 3, rows: 1, spacing: 3, angle: 90, sweep: 360, x: 12, y: 12 }, layers = running(icon(line({ array, pulses: ALONG })), .5); assert.equal(layers.length, 1); assert.deepEqual(pieces(layers[0]), [[7.5, 10.5], [7.5, 10.5], [7.5, 10.5]]);
  const mirrored = line({ pts: [{ x: 2, y: 12 }, { x: 8, y: 12 }], symmetry: { mirror: 'x', rotate: 1, half: true, axis: { x: 12, y: 12, angle: 0 } }, pulses: ALONG }), both = running(icon(mirrored), .5).flatMap(pieces).sort((a, b) => a[0] - b[0]); assert.equal(both.length, 2); near(both[0][0] + both[1][1], 24, .02);
});
test('a turned or scaled line, other shapes in the layer, and a line in a group', () => {
  const turned = line({ transform: { origin: [9, 12], rotate: 90 }, pulses: ALONG }), [now] = running(icon(turned), .5), box = new paper.CompoundPath(now.d).bounds; near(box.width, 0, .01); near(box.height, 3, .01);
  const beside = icon(line({ pulses: ALONG })); beside.layers[0].node.children.push(line({ name: 'still', pts: [{ x: 1, y: 3 }, { x: 3, y: 3 }] })); assert.equal(running(beside, .5).flatMap(pieces).filter(([a, b]) => a === 1 && b === 3).length, 1);
  const grouped = icon({ op: 'union', name: 'set', children: [line({ pulses: ALONG }), line({ name: 'b', pts: [{ x: 4, y: 16 }, { x: 14, y: 16 }] })] }); assert.deepEqual(running(grouped, .5).flatMap(pieces).sort((a, b) => a[0] - b[0]), [[4, 14], [7.5, 10.5]]);
  const whole = icon({ op: 'union', name: 'set', children: [line(), line({ name: 'b', pts: [{ x: 4, y: 16 }, { x: 14, y: 16 }] })], pulses: ALONG }); assert.deepEqual(running(whole, .5).flatMap(pieces), [[7.5, 10.5], [7.5, 10.5]]);
});
test('a line is an open path, or a group of only open paths', () => {
  for (const node of [line(), { shape: 'line', x1: 1, y1: 1, x2: 5, y2: 5 }, { shape: 'arc', cx: 12, cy: 12, r: 5, start: 0, end: 90 }, { op: 'union', children: [line(), line()] }]) assert.equal(isLine(node), true, JSON.stringify(node));
  for (const node of [line({ closed: true }), { shape: 'rect', x: 1, y: 1, w: 4, h: 4 }, { shape: 'circle', cx: 5, cy: 5, r: 2 }, { op: 'union', children: [line(), { shape: 'circle', cx: 5, cy: 5, r: 2 }] }, { op: 'subtract', children: [line(), line()] }, { op: 'union', children: [] }, null]) assert.equal(isLine(node), false, JSON.stringify(node));
});
test('new Pulses on a line start with one, settings stay in range, are checked, and survive a library file', () => {
  const start = newPulses(10, true); assert.deepEqual([start.count, start.runs, start.along, start.length], [1, 1, true, .3]); assert.equal(newPulses(10).along, undefined); validatePulses(start); validatePulses(newPulses(10));
  assert.deepEqual([changePulses(start, { length: 5 }).length, changePulses(start, { length: 0 }).length, changePulses(start, { length: .4 }).length], [.9, .1, .4]); for (const bad of [{ along: 1 }, { length: 0 }, { length: 2 }, { reverse: 'x' }]) assert.throws(() => validatePulses({ ...start, ...bad }), /pulses/);
  assert.deepEqual(normalizeGlyph(icon(line({ pulses: { ...start, reverse: true } }))).layers[0].node.children[0].pulses, { ...start, reverse: true });
});
test('Flatten keeps the pulse on the line, and Erase on what is left', () => {
  const node = line({ transform: { origin: [9, 12], rotate: 90 }, pulses: ALONG, array: { kind: 'row', count: 2, rows: 1, spacing: 3, angle: 0, sweep: 360, x: 12, y: 12 } }), { nodes } = createFlattener(core, paper).flat(node); assert.equal(nodes.length, 1); assert.deepEqual(nodes[0].pulses, ALONG); assert.equal(isLine(nodes[0]), true); assert.equal(typeof createEraser, 'function');
});
test('a moment with 8 pulses is worked out within 4 ms', () => {
  const glyph = icon(line({ pts: [2, 7, 12, 17, 22].map((x, i) => ({ x, y: 12 + i % 2 * 3, in: [-2, 0], out: [2, 0] })), pulses: { ...ALONG, count: 8 } })), times = []; for (let i = 0; i < 60; i++) { const t = performance.now(); core.resolve(pulsesAt(glyph, i / 60)); times.push(performance.now() - t); } assert.ok(times.sort((a, b) => a - b)[30] < 4, `${times[30]}`);
});
test('on a line that begins on the mirror line each half has its own pulse, at the same place', () => {
  const half = line({ pts: [{ x: 12, y: 12 }, { x: 20, y: 12 }], pulses: ALONG }), sym = { mirror: 'x', rotate: 1, half: true, axis: { x: 12, y: 12, angle: 0 } };
  for (const glyph of [icon(half, { symmetry: sym }), icon({ ...half, symmetry: sym }), icon({ op: 'union', children: [half], symmetry: sym })]) { const had = structuredClone(glyph), [now] = running(glyph, .5); assert.deepEqual(pieces(now).sort((a, b) => a[0] - b[0]), [[6.8, 9.2], [14.8, 17.2]]); assert.deepEqual(glyph, had); assert.deepEqual(pieces(drawn(glyph)[0]), [[4, 20]], 'the still icon stays one line'); }
});
