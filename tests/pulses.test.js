import test from 'node:test';
import assert from 'node:assert/strict';
import paper from 'paper/dist/paper-core.js';
import { createGlyphCore } from '../src/glyph-core.js';
import { normalizeGlyph } from '../src/library-io.js';
import { changePulses, hasPulses, newPulses, pulsesAt, pulsePlaces, validatePulses } from '../src/pulses.js';
import { addFrame, inbetween, keyframes, samePulses, setAnimated } from '../src/icon-animation.js';
import { createEraser } from '../src/erase.js';
import { createFlattener } from '../src/flatten.js';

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
test('the first moment is the still icon, whatever the layer is made of', () => {
  const round = layers => layers.flatMap(({ d }) => new paper.CompoundPath(d).children.map(({ bounds: b }) => [b.x, b.y, b.width, b.height].map(v => (Math.round(v * 100) / 100 || 0).toFixed(2)).join())).sort(), two = [dash(), dash({ name: 'low', pts: [{ x: 4, y: 15 }, { x: 5, y: 17 }] })];
  const layer = node => ({ ...icon(dash()), layers: [{ id: 'l0', name: 'air', paint: 'stroke', node }] }), mirror = { mirror: 'x', rotate: 1, half: true, axis: { x: 9, y: 12, angle: 0 } }, turned = { rotate: 90, origin: [12, 12] };
  const cases = {
    'a turned layer': layer({ op: 'union', transform: turned, children: [dash({ pulses: PULSES })] }), 'one of two shapes': layer({ op: 'union', transform: turned, children: [dash({ pulses: { ...PULSES, grow: 1 } }), two[1]] }),
    'a group with a mirror': layer({ op: 'union', children: two, symmetry: mirror, pulses: PULSES }), 'a plain group': layer({ op: 'union', children: two, pulses: PULSES }), 'a Boolean group': layer({ op: 'subtract', children: [{ shape: 'rect', x: 3, y: 3, w: 5, h: 5 }, { shape: 'rect', x: 4, y: 4, w: 2, h: 2 }], pulses: { ...PULSES, count: 2, x: 12 } }),
    'left alone by the mirror of the icon': { ...icon(dash({ unmirrored: true, keepsOut: true, pulses: PULSES })), symmetry: { mirror: 'x', rotate: 1, oneSided: 'left', settled: true } }, 'in the mirror of the icon': { ...icon(dash({ pulses: { ...PULSES, x: 0, y: 6 } })), symmetry: { mirror: 'x', rotate: 1, oneSided: 'left', settled: true } },
  };
  for (const [name, glyph] of Object.entries(cases)) { const moment = pulsesAt(glyph, 0); assert.ok(moment.layers.length > glyph.layers.length, name); assert.deepEqual(round(drawn(moment)), round(drawn(glyph)), name); assert.ok(round(drawn(glyph)).length > 1, name); }
});
test('solid pulses that overlap stay solid', () => {
  const glyph = icon({ shape: 'circle', name: 'dot', cx: 6, cy: 12, r: 3, pulses: { ...PULSES, count: 2, x: 6 } }); glyph.layers[0].paint = 'fill'; const [layer] = drawn(glyph), path = new paper.CompoundPath({ pathData: layer.d, fillRule: layer.fillRule || 'nonzero' }); assert.ok(path.contains([7.5, 12])); assert.ok(path.contains([4, 12])); assert.ok(path.contains([11, 12]));
});
test('corner marks and outlines belong to the shape, not to its pulses', () => {
  const corner = { shape: 'pen', name: 'v', closed: false, pts: [{ x: 4, y: 10 }, { x: 6, y: 12 }, { x: 4, y: 14 }], roundingAnchors: [1], pulses: { ...PULSES, count: 2 } }; assert.deepEqual(core.cornerPoints(corner, true).map(p => [p.x, p.y]), [[6, 12], [10, 12]]); assert.equal((core.form(corner, []).d.match(/M/g) || []).length, 1);
});
const places = layers => layers.flatMap(({ d }) => new paper.CompoundPath(d).children.map(({ bounds: b }) => [b.x, b.y, b.width, b.height].map(v => (Math.round(v * 100) / 100 || 0).toFixed(2)).join())).sort();
test('Flatten and Erase leave the pieces one object with the same Pulses', () => {
  const grow = { ...PULSES, count: 2, grow: 1 }, made = dash({ array: { kind: 'row', count: 2, rows: 1, spacing: 6, angle: 90, sweep: 360, x: 12, y: 12 }, pulses: grow }), { nodes } = createFlattener(core, paper).flat(made); assert.equal(nodes.length, 1); assert.deepEqual(nodes[0].pulses, grow); for (const p of [0, .3, .8]) assert.deepEqual(places(drawn(pulsesAt(icon(nodes[0]), p))), places(drawn(pulsesAt(icon(made), p))));
  const glyph = icon(dash({ pts: [{ x: 4, y: 4 }, { x: 4, y: 20 }], pulses: { ...PULSES, count: 2 } })); glyph.layers.pop(); const eraser = createEraser(glyph, core, paper); eraser.add({ x: 8, y: 12 }); eraser.apply(); const left = glyph.layers.flatMap(layer => layer.node.children); assert.equal(left.length, 1); assert.equal(left[0].children.length, 2); assert.deepEqual(left[0].pulses, { ...PULSES, count: 2 }); assert.ok(left[0].children.every(node => !node.pulses)); assert.equal(places(drawn(glyph)).length, 4);
});
test('inside a group the pulses move with the time in the loop too, at full strength', () => {
  const inside = icon({ op: 'union', name: 'both', children: [dash({ pulses: PULSES }), dash({ name: 'low', pts: [{ x: 4, y: 15 }, { x: 5, y: 17 }] })] }), copy = structuredClone(inside); assert.equal(hasPulses(inside), true); assert.deepEqual(places(drawn(pulsesAt(inside, 0))), places(drawn(inside))); const moment = drawn(pulsesAt(inside, .125)); assert.equal(moment.length, 2); assert.equal(moment[0].opacity, 1); assert.deepEqual(lefts([moment[0]]), [4, 5, 7, 9, 11]); assert.deepEqual(inside, copy);
});
test('in a keyframe with other shapes Pulses go to the same shape or to none', () => {
  let glyph = icon(dash({ name: 'A' })); glyph.layers[0].node.children.push(dash({ name: 'B', pts: [{ x: 4, y: 15 }, { x: 5, y: 17 }] })); glyph = addFrame(setAnimated(glyph, true)); glyph.layers[0].node.children.shift(); glyph.layers[0].node.children[0].pulses = PULSES;
  const other = keyframes(samePulses(glyph)).list[0].drawing.layers[0].node.children; assert.deepEqual(other.map(node => [node.name, !!node.pulses]), [['A', false], ['B', true]]);
});
test('a layer has the same Pulses in every keyframe, and nothing else of the other keyframes changes', () => {
  let glyph = addFrame(setAnimated(icon(dash()), true)); glyph.layers[0].node.children[0].pts[1].x = 7; glyph = addFrame(glyph); glyph.layers[0].node.children[0].pulses = PULSES; const before = keyframes(glyph).list.map(({ drawing }) => structuredClone(drawing)), next = samePulses(glyph), after = keyframes(next).list.map(({ drawing }) => drawing);
  assert.equal(after.length, 3); after.forEach((drawing, i) => { const node = drawing.layers[0].node.children[0]; assert.deepEqual(node.pulses, PULSES); const { pulses, ...rest } = node, { pulses: _, ...had } = before[i].layers[0].node.children[0]; assert.deepEqual(rest, had); assert.deepEqual(drawing.layers[1], before[i].layers[1]); });
  assert.equal(samePulses(next), next, 'nothing to do the second time'); for (const p of [.1, .4, .8]) assert.equal(pulsesAt(inbetween(next, p), p).layers.length, 5);
  const without = structuredClone(next); delete without.layers[0].node.children[0].pulses; assert.ok(keyframes(samePulses(without)).list.every(({ drawing }) => !hasPulses(drawing))); const still = icon(dash()); assert.equal(samePulses(still), still);
});
test('keyframes match shapes by name before place, also after a rename or another kind of shape, and share a drawing', () => {
  const two = names => { const glyph = icon(dash({ name: names[0] })); glyph.layers[0].node.children.push(dash({ name: names[1], pts: [{ x: 4, y: 15 }, { x: 5, y: 17 }] })); return glyph; }, kids = glyph => glyph.layers[0].node.children, with2 = change => { const glyph = addFrame(addFrame(setAnimated(two(['A', 'B']), true))); change(kids(glyph)); return samePulses(glyph); }, stored = glyph => keyframes(glyph).list.map(({ drawing }) => kids(drawing).map(node => `${node.name}${node.pulses ? '+' : ''}`).join());
  assert.deepEqual(stored(with2(all => { all.reverse(); all[0].pulses = PULSES; })), ['A,B+', 'A,B+', 'B+,A']); const renamed = with2(all => { all[0].name = 'Air'; all[0].pulses = PULSES; }); assert.deepEqual(stored(renamed), ['A+,B', 'A+,B', 'Air+,B']); assert.equal(new Set(renamed.animation.frames.slice(0, 2)).size, 1, 'one new drawing for both');
  kids(renamed)[0] = { shape: 'rect', name: 'Air', x: 4, y: 11, w: 2, h: 2 }; assert.deepEqual(stored(samePulses(renamed)), ['A,B', 'A,B', 'Air,B']);
});
