import test from 'node:test';
import assert from 'node:assert/strict';
import { clearest, createSampler, fitPicture, inkBounds, inkOf, pixels } from '../src/pixel-view.js';

/** a picture of w x h where on(x, y) is ink */
const picture = (w, h, on) => ({ width: w, height: h, ink: Float32Array.from({ length: w * h }, (_, i) => +on(i % w, i / w | 0)) });
const whole = { l: 0, t: 0, r: 0, b: 0 }, near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
const rgba = (values, w) => ({ width: w, height: values.length / w, data: Uint8ClampedArray.from(values.flat()) });

test('each pixel of the view holds the share of it that is covered', () => {
  // A 2 x 2 unit square placed at (3.25, 5): at 24 px it covers three quarters of column 3, all of 4 and a quarter of 5.
  const view = pixels(createSampler(picture(8, 8, () => 1)), { x: 3.25, y: 5, width: 2, height: 2, crop: whole }, 24), row = y => [2, 3, 4, 5, 6].map(x => +view[y * 24 + x].toFixed(6));
  assert.deepEqual(row(5), [0, .75, 1, .25, 0]); assert.deepEqual(row(6), row(5)); assert.deepEqual(row(4), [0, 0, 0, 0, 0]);
  // At 16 px one pixel is 1.5 units: the square spans 2.1667..3.5 across and 3.3333..4.6667 down.
  const small = pixels(createSampler(picture(8, 8, () => 1)), { x: 3.25, y: 5, width: 2, height: 2, crop: whole }, 16);
  near(small[3 * 16 + 2], 5 / 6 * 2 / 3); near(small[3 * 16 + 3], .5 * 2 / 3); near(small[4 * 16 + 2], 5 / 6 * 2 / 3);
});
test('a crop hides what is outside it and moves nothing', () => {
  const view = pixels(createSampler(picture(4, 4, () => 1)), { x: 4, y: 4, width: 8, height: 8, crop: { l: .25, t: 0, r: .25, b: .5 } }, 24);
  assert.deepEqual([5, 6, 9, 10].map(x => view[4 * 24 + x]), [0, 1, 1, 0]); assert.deepEqual([4, 7, 8].map(y => view[y * 24 + 7]), [1, 1, 0]);
});
test('clearest puts the edges of a bar on whole pixels, by the nearest way', () => {
  // A bar 2 units wide and 10 high; its left edge is .3 of a pixel past a pixel edge, its top .8 past one.
  const sampler = createSampler(picture(16, 80, () => 1)), at = clearest(sampler, { x: 7.3, y: 4.8, width: 2, height: 10, crop: whole }, 24);
  near(at.x, 7, 1 / 64); near(at.y, 5, 1 / 64);
  const inside = createSampler(picture(40, 40, x => x >= 13 && x < 21)), placed = clearest(inside, { x: 2, y: 2, width: 20, height: 20, crop: whole }, 24); // ink from 6.5 units into the picture
  near((placed.x + 6.5) % 1, 0, 1 / 64); near(Math.abs(placed.x - 2), .5, 1 / 64);
});
test('clearest uses the chosen size', () => {
  const sampler = createSampler(picture(12, 60, () => 1)), at = clearest(sampler, { x: 7, y: 3, width: 3, height: 15, crop: whole }, 16); // a pixel is 1.5 units
  near(at.x, 7.5, 1.5 / 64); near(at.y, 3, 1e-9);
});
test('clearest leaves an even picture where it is', () => {
  const at = clearest(createSampler(picture(4, 4, () => 0)), { x: 3.21, y: 5.43, width: 4, height: 4, crop: whole }, 24); assert.deepEqual(at, { x: 3.21, y: 5.43 });
});
test('ink is what stands out from the background, whatever its colors', () => {
  const B = [0, 0, 0, 255], W = [255, 255, 255, 255], O = [0, 0, 0, 0], frame = (edge, mid) => rgba([edge, edge, edge, edge, mid, edge, edge, edge, edge], 3), expected = [0, 0, 0, 0, 1, 0, 0, 0, 0];
  for (const [edge, mid] of [[W, B], [B, W], [O, B], [O, W], [[230, 230, 230, 255], [40, 60, 200, 255]], [[155, 232, 242, 0], [155, 232, 242, 255]]]) assert.deepEqual([...inkOf(frame(edge, mid))], expected);
  assert.deepEqual([...inkOf(frame(B, W), true)], [1, 1, 1, 1, 0, 1, 1, 1, 1]); assert.deepEqual([...inkOf(frame(B, B))], Array(9).fill(1)); assert.deepEqual([...inkOf(frame(W, W))], Array(9).fill(0));
  near(inkOf(rgba([O, O, O, O, [0, 0, 0, 128], O, O, O, O, O, B, O], 3))[4], 128 / 255, 1e-3);
});
test('a new picture is cropped to its ink and fills the live area', () => {
  const art = picture(100, 125, (x, y) => x >= 20 && x < 80 && y >= 10 && y < 40), crop = inkBounds(art); near(crop.l, .2); near(crop.r, .2); near(crop.t, .08); near(crop.b, .68);
  const place = fitPicture(art, crop); near(place.width * .6, 20); near(place.height * .24, 10); near(place.x + place.width * .5, 12); near(place.y + place.height * .2, 12);
  assert.deepEqual(inkBounds(picture(4, 4, () => 0)), whole);
});
