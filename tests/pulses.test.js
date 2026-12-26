import test from 'node:test';
import assert from 'node:assert/strict';
import paper from 'paper/dist/paper-core.js';
import { createGlyphCore } from '../src/glyph-core.js';
import { normalizeGlyph } from '../src/library-io.js';
import { changePulses, hasPulses, newPulses, pulsesAt, pulsePlaces, validatePulses } from '../src/pulses.js';
import { inbetween, setAnimated } from '../src/icon-animation.js';

new paper.Project(); const core = createGlyphCore(paper), near = (a, b, by = 1e-6) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);
const dash = (more = {}) => ({ shape: 'pen', name: 'air', closed: false, pts: [{ x: 4, y: 12 }, { x: 6, y: 12 }], ...more }), PULSES = { count: 4, runs: 1, grow: 0, x: 8, y: 0 };
const icon = (node, more = {}) => ({ name: 'one', group: 'T', weight: 1, layers: [{ id: 'l0', name: 'air', paint: 'stroke', color: '#3377ff', node: { op: 'union', children: [node] } }, { id: 'l1', name: 'body', paint: 'stroke', node: { op: 'union', children: [dash({ name: 'body' })] } }], ...more });
const drawn = glyph => core.resolve(glyph).filter(layer => layer.d), lefts = layers => layers.flatMap(({ d }) => new paper.CompoundPath(d).children.map(path => path.bounds.x)).map(x => Math.round(x * 100) / 100).sort((a, b) => a - b);

test('places are evenly spaced, and the end of the loop is its start', () => {
  for (const runs of [1, 2, 3]) for (const count of [1, 3, 8]) { const all = { ...PULSES, count, runs }, key = places => places.map(p => [p.x, p.y, p.scale, p.opacity].map(v => v.toFixed(6)).join()).sort(); assert.deepEqual(key(pulsePlaces(all, 1)), key(pulsePlaces(all, 0))); assert.equal(pulsePlaces(all, .3).length, count); }
  assert.deepEqual(pulsePlaces(PULSES, 0).map(p => p.x), [0, 2, 4, 6]); near(pulsePlaces(PULSES, .1)[0].x, .8);
});
test('a pulse fades in at the start and out at the end, and may grow on the way', () => {
  const one = { ...PULSES, count: 1, grow: .5 }, at = u => pulsePlaces(one, u)[0]; near(at(0).opacity, 0); near(at(.5).opacity, 1); assert.ok(at(.05).opacity > 0 && at(.05).opacity < 1); assert.ok(at(.97).opacity < .2); near(at(0).scale, 1); near(at(.5).scale, 1.25);
  let last = at(0); for (let u = .01; u < 1; u += .01) { const next = at(u); assert.ok(Math.abs(next.opacity - last.opacity) < .1); last = next; }
});
test('the still icon shows the shape at its places at full strength', () => {
  const layers = drawn(icon(dash({ pulses: PULSES }))); assert.equal(layers.length, 2); assert.equal(layers[0].opacity, 1); assert.deepEqual(lefts([layers[0]]), [4, 6, 8, 10]);
});
test('one moment has a layer for each pulse, in the same place in the stack and with the same looks', () => {
  const glyph = icon(dash({ pulses: PULSES })), moment = pulsesAt(glyph, .125), layers = drawn(moment); assert.equal(layers.length, 5); assert.deepEqual(layers.map(l => l.name === 'body'), [false, false, false, false, true]); assert.ok(layers.slice(0, 4).every(l => l.color === '#3377ff')); assert.deepEqual(lefts(layers.slice(0, 4)), [5, 7, 9, 11]);
  assert.equal(new Set(moment.layers.map(l => l.id)).size, moment.layers.length); assert.ok(layers.slice(0, 4).some(l => l.opacity < 1)); assert.deepEqual(glyph, icon(dash({ pulses: PULSES })), 'the icon itself is not changed'); assert.equal(pulsesAt(icon(dash()), .3).layers.length, 2);
});
test('other shapes of the same layer stay as they are', () => {
  const glyph = icon(dash({ pulses: { ...PULSES, count: 2 } })); glyph.layers[0].node.children.push(dash({ name: 'still', pts: [{ x: 1, y: 3 }, { x: 2, y: 3 }] })); const layers = drawn(pulsesAt(glyph, .5)), still = layers.filter(l => l.d.includes('M1 3')); assert.equal(still.length, 1); assert.equal(still[0].opacity, 1);
});
test('Pulses repeat the mirrored and arrayed shape, and nothing is folded', () => {
  const glyph = icon(dash({ symmetry: { mirror: 'y', rotate: 1, half: true, axis: { x: 12, y: 14, angle: 0 } }, pulses: { ...PULSES, count: 2 } })); assert.deepEqual(lefts([drawn(glyph)[0]]), [4, 4, 8, 8]);
  const arrayed = icon(dash({ array: { kind: 'row', count: 2, rows: 1, spacing: 3, angle: 90, sweep: 360, x: 12, y: 12 }, pulses: { ...PULSES, count: 2 } })); assert.deepEqual(lefts([drawn(arrayed)[0]]), [4, 4, 8, 8]);
});
test('off keeps the settings and shows the shape once', () => {
  const off = icon(dash({ pulses: { ...PULSES, off: true } })); assert.equal(hasPulses(off), false); assert.deepEqual(lefts([drawn(off)[0]]), [4]); assert.equal(pulsesAt(off, .3).layers.length, 2); assert.equal(hasPulses(icon(dash({ pulses: PULSES }))), true);
});
test('settings stay in range, are checked, and survive a library file', () => {
  assert.deepEqual(changePulses(PULSES, { count: 40, runs: 0, grow: 9 }), { ...PULSES, count: 8, runs: 1, grow: 2 }); const fresh = newPulses(); assert.deepEqual([fresh.count, fresh.runs, fresh.x, fresh.y], [3, 1, 10, 0]); assert.doesNotThrow(() => validatePulses(fresh));
  for (const wrong of [{ count: 0 }, { count: 2.5 }, { runs: 'a' }, { x: NaN }, { grow: -5 }, { off: 1 }]) assert.throws(() => validatePulses({ ...PULSES, ...wrong }), undefined, JSON.stringify(wrong)); assert.deepEqual(normalizeGlyph(icon(dash({ pulses: PULSES }))).layers[0].node.children[0].pulses, PULSES);
});
test('they run with one keyframe and along with several', () => {
  const one = setAnimated(icon(dash({ pulses: PULSES })), true), moment = inbetween(one, .125); assert.deepEqual(lefts(drawn(pulsesAt(moment, .125)).slice(0, 4)), [5, 7, 9, 11]);
});
test('a moment with 8 pulses is worked out within 4 ms', () => {
  const glyph = icon(dash({ pulses: { ...PULSES, count: 8 } })); for (let i = 0; i < 50; i++) pulsesAt(glyph, i / 50); const start = performance.now(); for (let i = 0; i < 100; i++) core.resolve(pulsesAt(glyph, i / 100)); assert.ok((performance.now() - start) / 100 < 4);
});
