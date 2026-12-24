import test from 'node:test';
import assert from 'node:assert/strict';
import { addFrame, inbetween, keyframes, moveFrame, removeFrame, setAnimated, setTiming, showFrame, still, switches } from '../src/icon-animation.js';
import { keepWork, saveVariant, shownVariants, showVariant } from '../src/icon-variants.js';
import { libraryDocument, normalizeGlyph, parseLibraryArchive } from '../src/library-io.js';

const line = (y, more = {}) => ({ shape: 'pen', closed: false, pts: [{ x: 2, y }, { x: 20, y }], ...more });
const layer = (id, node) => ({ id, name: id, paint: 'stroke', node: { op: 'union', children: [node] } });
const icon = (more = {}) => ({ name: 'heat', group: 'Tools', weight: 1.6, layers: [layer('body', { shape: 'rect', x: 2, y: 2, w: 5, h: 4 }), layer('wave', line(10))], ...more });
const y = glyph => glyph.layers.find(({ id }) => id === 'wave').node.children[0].pts[0].y;
const draw = (glyph, to) => { const next = structuredClone(glyph); next.layers[1].node.children[0].pts.forEach(point => { point.y = to; }); keepWork(glyph, next); return next; };
const ys = glyph => keyframes(glyph).list.map(({ drawing }) => y(drawing));
/** three keyframes at 10, 14 and 18; the third is on the canvas */
const waves = () => draw(addFrame(draw(addFrame(setAnimated(icon(), true)), 14)), 18);

test('switching on makes the drawing keyframe 1, and an untouched icon switches back to what it was', () => {
  const on = setAnimated(icon(), true); assert.deepEqual(ys(on), [10]); assert.equal(keyframes(on).on, true);
  assert.deepEqual([keyframes(on).seconds, keyframes(on).repeat], [0.9, true]); assert.deepEqual(setAnimated(on, false), icon());
});

test('a new keyframe is a copy after the current one, and each keeps its own drawing', () => {
  const glyph = waves(); assert.deepEqual(ys(glyph), [10, 14, 18]); assert.equal(keyframes(glyph).at, 2);
  const second = showFrame(glyph, 1); assert.equal(y(second), 14); assert.deepEqual(ys(second), [10, 14, 18]);
  assert.deepEqual(ys(addFrame(second)), [10, 14, 14, 18]); assert.ok(!JSON.stringify(glyph.animation).includes('pen'), 'the icon holds references');
});

test('keyframes can be moved and removed, but the last one stays', () => {
  const glyph = waves(), moved = moveFrame(glyph, 2, 0); assert.deepEqual(ys(moved), [18, 10, 14]); assert.equal(keyframes(moved).at, 0); assert.equal(y(moved), 18);
  const fewer = removeFrame(glyph); assert.deepEqual(ys(fewer), [10, 14]); assert.equal(y(fewer), 14);
  const one = removeFrame(removeFrame(glyph)); assert.equal(removeFrame(one), one);
});

test('switching off shows keyframe 1 and keeps the rest', () => {
  const off = setAnimated(waves(), false); assert.equal(y(off), 10); assert.equal(keyframes(off).on, false); assert.deepEqual(ys(setAnimated(off, true)), [10, 14, 18]);
});

test('the still icon is keyframe 1, whichever is on the canvas', () => {
  const glyph = waves(); assert.equal(y(still(glyph)), 10); const plain = icon(); assert.equal(still(plain), plain);
});

test('parts move in a straight line between keyframes, and back to the first when it repeats', () => {
  const glyph = waves(); assert.equal(y(inbetween(glyph, 0)), 10); assert.equal(y(inbetween(glyph, 1 / 6)), 12); assert.equal(y(inbetween(glyph, .5)), 16); assert.equal(y(inbetween(glyph, 5 / 6)), 14);
  const once = setTiming(glyph, { repeat: false }); assert.equal(y(inbetween(once, .5)), 14); assert.equal(y(inbetween(once, 1)), 18);
  assert.equal(y(inbetween(glyph, .5, { steps: true })), 14, 'without motion it steps');
});

test('a new handle and a new turn grow from nothing', () => {
  let glyph = addFrame(setAnimated(icon(), true)); glyph = structuredClone(glyph); const wave = glyph.layers[1].node.children[0];
  wave.pts[0].out = [4, 2]; wave.transform = { rotate: 30, origin: [11, 10] };
  const half = inbetween(glyph, .25).layers[1].node.children[0]; assert.deepEqual(half.pts[0].out, [2, 1]); assert.equal(half.transform.rotate, 15); assert.deepEqual(half.transform.origin, [11, 10]);
  assert.deepEqual(switches(glyph), [false, false]);
});

test('a part that does not match switches at its keyframe while the others still move', () => {
  let glyph = draw(addFrame(setAnimated(icon(), true)), 14); glyph = structuredClone(glyph); glyph.layers[0].node.children[0] = { shape: 'circle', cx: 5, cy: 5, r: 2 }; glyph.layers.push(layer('spark', line(20)));
  const half = inbetween(glyph, .25); assert.equal(y(half), 12); assert.equal(half.layers[0].node.children[0].shape, 'rect'); assert.equal(half.layers.length, 2);
  assert.equal(inbetween(glyph, .5).layers.length, 3); assert.deepEqual(switches(glyph), [true, true]);
});

test('length stays between 0.1 and 20 seconds', () => {
  assert.equal(keyframes(setTiming(waves(), { seconds: 0 })).seconds, .1); assert.equal(keyframes(setTiming(waves(), { seconds: 90 })).seconds, 20);
});

test('a variant keeps its own keyframes, and looking at another keyframe is not a change', () => {
  const saved = saveVariant(waves(), 0), id = shownVariants(saved).saved[0].id, plain = structuredClone(saved); delete plain.animation; keepWork(saved, plain);
  assert.equal(shownVariants(plain).from, null); const shown = showVariant(plain, id); assert.deepEqual(ys(shown), [10, 14, 18]); assert.equal(y(shown), 10);
  const looked = showFrame(shown, 1); keepWork(shown, looked); assert.equal(shownVariants(looked).from, id);
  const changed = draw(looked, 15); assert.equal(shownVariants(changed).from, null); assert.deepEqual(ys(changed), [10, 15, 18]); assert.deepEqual(ys(showVariant(changed, id)), [10, 14, 18]);
});

test('a library file carries keyframes, also those of variants, with keyframe 1 as the drawing', () => {
  const glyph = saveVariant(waves(), 0), text = JSON.stringify(libraryDocument([glyph], 'one')), written = JSON.parse(text).glyphs[0];
  assert.equal(y(written), 10); assert.equal(written.animation.frames.length, 3);
  // another browser has none of these drawings
  const foreign = text.replaceAll('variant-', 'other-'), [read] = parseLibraryArchive(foreign).glyphs; assert.deepEqual(ys(read), [10, 14, 18]);
  assert.deepEqual(ys(showVariant(draw(read, 3), shownVariants(read).saved[0].id)), [10, 14, 18]);
});

test('a journal entry comes back on the same keyframe, and bad keyframes are refused', () => {
  const back = normalizeGlyph(JSON.parse(JSON.stringify(waves()))); assert.deepEqual(ys(back), [10, 14, 18]); assert.equal(keyframes(back).at, 2);
  for (const animation of [[], { frames: 'x' }, { frames: [] }, { frames: [{ drawing: { layers: 'x' } }, { drawing: { layers: 'x' } }] }, { frames: Array(200).fill('a') }]) assert.throws(() => normalizeGlyph(icon({ animation })), /keyframe/);
  assert.equal(normalizeGlyph(icon()).animation, undefined);
});
