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
  assert.deepEqual([keyframes(on).seconds, keyframes(on).repeat], [0.9, 'loop']); assert.deepEqual(setAnimated(on, false), icon());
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

test('parts move in a straight line between keyframes, then on to the first again, back the way they came, or only once', () => {
  const glyph = waves(); assert.equal(y(inbetween(glyph, 0)), 10); assert.equal(y(inbetween(glyph, 1 / 6)), 12); assert.equal(y(inbetween(glyph, .5)), 16); assert.equal(y(inbetween(glyph, 5 / 6)), 14);
  const once = setTiming(glyph, { repeat: 'once' }); assert.equal(y(inbetween(once, .5)), 14); assert.equal(y(inbetween(once, 1)), 18);
  const back = setTiming(glyph, { repeat: 'back' }); assert.deepEqual([0, .25, .5, .75, 1].map(at => y(inbetween(back, at))), [10, 14, 18, 14, 10]); assert.equal(y(inbetween(glyph, 1)), 10);
  const single = setAnimated(icon(), true); for (const repeat of ['loop', 'back', 'once']) assert.equal(y(inbetween(setTiming(single, { repeat }), .4)), 10);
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
  const half = inbetween(setTiming(glyph, { ease: 'even' }), .25); assert.equal(y(half), 12); assert.equal(half.layers[0].node.children[0].shape, 'rect'); assert.equal(half.layers.length, 2);
  assert.equal(inbetween(glyph, .5).layers.length, 3); assert.deepEqual(switches(glyph), [true, true]);
});

const path = (pts, more = {}) => icon({ layers: [layer('wave', { shape: 'pen', closed: false, pts, ...more })] });
const node = glyph => glyph.layers[0].node.children[0];
/** two keyframes, moved evenly */
const pair = (from, to) => { const glyph = addFrame(setAnimated(from, true)); return setTiming({ ...glyph, layers: to.layers }, { ease: 'even' }); };

test('a point that only one keyframe has grows out of the line, and the line starts and ends as drawn', () => {
  const glyph = pair(path([{ x: 0, y: 10 }, { x: 20, y: 10 }]), path([{ x: 0, y: 10 }, { x: 10, y: 2 }, { x: 20, y: 10 }]));
  assert.deepEqual(switches(glyph), [false, false]); assert.deepEqual(node(inbetween(glyph, .25)).pts.map(({ x, y }) => [x, y]), [[0, 10], [10, 6], [20, 10]]);
  assert.deepEqual(node(inbetween(glyph, 0)).pts.length, 2); assert.deepEqual(node(inbetween(glyph, .75)).pts.map(({ x, y }) => [x, y]), [[0, 10], [10, 6], [20, 10]]);
});

test('a curve keeps its shape where a point is put in, and a longer line grows from its end', () => {
  const curve = [{ x: 0, y: 0, out: [0, 8] }, { x: 12, y: 0, in: [0, 8] }], glyph = pair(path(curve), path([{ x: 0, y: 0, out: [0, 4] }, { x: 6, y: 6, in: [-3, 0], out: [3, 0] }, { x: 12, y: 0, in: [0, 4] }]));
  const start = node(inbetween(glyph, 1e-6)).pts; assert.deepEqual(start.map(({ x, y }) => [+x.toFixed(2), +y.toFixed(2)]), [[0, 0], [6, 6], [12, 0]]); assert.deepEqual(start[1].in.map(value => +value.toFixed(2)), [-3, 0]);
  const longer = pair(path([{ x: 0, y: 0 }, { x: 5, y: 0 }]), path([{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 5, y: 8 }])); assert.deepEqual(node(inbetween(longer, .25)).pts.map(({ x, y }) => [x, y]), [[0, 0], [5, 0], [5, 4]]);
});

test('corner tags stay on their points, and copies stay whole numbers', () => {
  const glyph = pair(path([{ x: 0, y: 10 }, { x: 10, y: 0 }, { x: 20, y: 10 }], { roundingAnchors: [1] }), path([{ x: 0, y: 10 }, { x: 4, y: 7 }, { x: 10, y: 0 }, { x: 20, y: 10 }], { roundingAnchors: [2] }));
  assert.deepEqual(node(inbetween(glyph, .25)).roundingAnchors, [2]);
  const array = count => path([{ x: 0, y: 0 }, { x: 5, y: 0 }], { array: { kind: 'row', count, spacing: 4 } }); assert.ok(Number.isInteger(node(inbetween(pair(array(2), array(5)), .2)).array.count));
});

test('the movement can be even, smooth, start slowly, end slowly or spring', () => {
  const at = (ease, progress) => y(inbetween(setTiming(waves(), { ease }), progress / 3)) - 10; assert.equal(at('even', .25), 1); assert.equal(at('smooth', .5), 2); assert.ok(at('smooth', .25) < 1); assert.ok(at('in', .5) < 2); assert.ok(at('out', .5) > 2); assert.ok(at('spring', .8) > 4);
  for (const ease of ['even', 'smooth', 'in', 'out', 'spring']) { assert.equal(at(ease, 0), 0); assert.ok(Math.abs(at(ease, .9999999) - 4) < .001, ease); }
  assert.equal(keyframes(setAnimated(icon(), true)).ease, 'smooth'); assert.equal(normalizeGlyph(icon({ animation: { frames: [{}], ease: 'odd', repeat: 'odd' } })).animation.ease, 'smooth');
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

// One keyframe repeats a shape with Array; in the next one the copies are shapes of their own.
const dash = (y, more = {}) => ({ shape: 'pen', closed: false, name: 'dash', pts: [{ x: 4, y }, { x: 9, y, out: [1, 1] }, { x: 14, y }], ...more });
const row = { kind: 'row', count: 3, rows: 2, spacing: 3, angle: 90, sweep: 360, x: 12, y: 12 };
const shapes = (...children) => icon({ layers: [{ id: 'air', name: 'air', paint: 'stroke', node: { op: 'union', children } }] });
const kids = glyph => glyph.layers[0].node.children, heights = glyph => kids(glyph).map(({ pts, transform }) => Math.round((pts[0].y + (transform?.y || 0)) * 1e3) / 1e3);

test('an Array moves into the same shapes drawn one by one, and the loop moves back into the Array', () => {
  const glyph = pair(shapes(dash(4, { array: row })), shapes(dash(8), dash(11, { name: 'dash 2' }), dash(14, { name: 'dash 3' })));
  assert.deepEqual(switches(glyph), [false, false]);
  assert.deepEqual(heights(inbetween(glyph, .25)), [6, 9, 12], 'halfway to the separate shapes'); assert.deepEqual(heights(inbetween(glyph, .75)), [6, 9, 12], 'halfway back to the Array');
  assert.ok(kids(inbetween(glyph, .75)).every(node => !node.array)); assert.deepEqual(kids(inbetween(glyph, 0)), kids(glyph.animation.frames.length && keyframes(glyph).list[0].drawing), 'a keyframe itself is drawn as it is');
});

test('a scaled Array moves into plain shapes, each scaled around its own middle', () => {
  const glyph = pair(shapes(dash(4, { array: row, transform: { origin: [9, 4], rotate: 0, scaleX: 1.5, scaleY: 1.5 } })), shapes(dash(4), dash(7), dash(10)));
  assert.deepEqual(switches(glyph), [false, false]); const half = kids(inbetween(glyph, .25));
  assert.deepEqual(half.map(({ transform }) => [transform.scaleX, transform.origin]), [[1.25, [9, 4]], [1.25, [9, 7]], [1.25, [9, 10]]]);
});

test('other shapes in the layer keep their partners when an Array is taken apart', () => {
  const box = x => ({ shape: 'rect', x, y: 2, w: 3, h: 3, name: 'box' });
  const glyph = pair(shapes(box(2), dash(4, { array: row }), box(18)), shapes(box(4), dash(6), dash(9), dash(12), box(20)));
  assert.deepEqual(switches(glyph), [false, false]); const half = kids(inbetween(glyph, .25)); assert.deepEqual([half[0].x, half[4].x], [3, 19]); assert.deepEqual(half.slice(1, 4).map(({ pts }) => pts[0].y), [5, 8, 11]);
});

test('an Array around a point and a mirrored copy also move into shapes of their own', () => {
  const around = pair(shapes(dash(4, { array: { ...row, kind: 'around', count: 2 } })), shapes(dash(4), dash(4, { transform: { rotate: 180, origin: [15, 20] } }))); assert.deepEqual(switches(around), [false, false]);
  const copy = pair(shapes(dash(4, { array: { kind: 'mirror', count: 2, axis: 'y', x: 12, y: 12 } })), shapes(dash(5), dash(19, { transform: { flipY: true, origin: [9, 19] } }))); assert.deepEqual(switches(copy), [false, false]);
});

test('an Array and a different number of shapes still switch, and two Arrays still move as Arrays', () => {
  const uneven = pair(shapes(dash(4, { array: row })), shapes(dash(8), dash(11))); assert.deepEqual(switches(uneven), [true, true]); assert.equal(kids(inbetween(uneven, .25)).length, 1);
  const arrays = pair(shapes(dash(4, { array: row })), shapes(dash(8, { array: { ...row, spacing: 5 } }))); assert.deepEqual(switches(arrays), [false, false]); assert.equal(kids(inbetween(arrays, .25))[0].array.spacing, 4);
});

test('a color moves between keyframes, and a token gives way to the color in between', () => {
  const tinted = (color, more = {}) => icon({ layers: [{ ...layer('wave', line(10)), color, ...more }] }), glyph = pair(tinted('#000000', { colorToken: 'icon.dark' }), tinted('#ffffff')), half = inbetween(glyph, .25).layers[0];
  assert.equal(half.color, '#808080'); assert.equal(half.colorToken, undefined); assert.equal(inbetween(glyph, 0).layers[0].colorToken, 'icon.dark'); assert.deepEqual(switches(glyph), [false, false]);
  const same = pair(tinted('#336699', { colorToken: 'icon.a' }), tinted('#336699', { colorToken: 'icon.a' })); assert.equal(inbetween(same, .25).layers[0].colorToken, 'icon.a'); const short = pair(tinted('#000'), tinted('#fff')); assert.equal(inbetween(short, .25).layers[0].color, '#808080');
  const from = pair(tinted(undefined), tinted('#ff0000')); assert.equal(inbetween(from, .25).layers[0].color, undefined, 'the default color has no value to start from, so it changes at the keyframe');
});

test('another keyframe than the one on the canvas can be copied or removed', () => {
  const glyph = waves(), copied = addFrame(glyph, 0); assert.deepEqual(ys(copied), [10, 10, 14, 18]); assert.equal(keyframes(copied).at, 1); assert.equal(y(copied), 10);
  const less = removeFrame(glyph, 0); assert.deepEqual(ys(less), [14, 18]); assert.equal(keyframes(less).at, 1); assert.equal(y(less), 18); assert.deepEqual(ys(removeFrame(glyph, 2)), [10, 14]);
  const drawn = draw(glyph, 21); assert.deepEqual(ys(addFrame(drawn, 0)), [10, 10, 14, 21]); assert.equal(addFrame(glyph, 9), glyph); assert.equal(removeFrame(glyph, 9), glyph);
});
