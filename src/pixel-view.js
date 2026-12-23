/** What a picture looks like as real pixels. Coverage is worked out from areas, not by the browser's image scaling, so it
    is the same everywhere and shows a move of a fraction of a pixel. A picture is { width, height, ink }: 0 is paper,
    1 is ink. A place is { x, y, width, height, crop } in icon units; crop holds the share cut off each edge. */
const LIVE = 20, UNITS = 24;

/** ink from pixels: how far each one stands out from the background, which is what most of the
    border shows, or nothing at all when `clear` says so, as in an SVG */
export function inkOf({ width, height, data }, clear = false) {
  const ink = new Float32Array(width * height), border = [];
  let low = 1, high = 0, solid = 0, least = 1;
  for (let i = 0; i < ink.length; i++) {
    const alpha = data[4 * i + 3] / 255, dark = alpha * (1 - (.2126 * data[4 * i] + .7152 * data[4 * i + 1] + .0722 * data[4 * i + 2]) / 255), x = i % width, y = i / width | 0;
    ink[i] = dark; low = Math.min(low, dark); high = Math.max(high, dark); solid = Math.max(solid, alpha); least = Math.min(least, alpha);
    if (!x || !y || x === width - 1 || y === height - 1) border.push(alpha > .5 ? dark : 0);
  }
  const paper = clear ? 0 : border.sort((a, b) => a - b)[border.length >> 1] ?? 0, darker = high - paper >= paper - low, range = darker ? high - paper : paper - low;
  for (let i = 0; i < ink.length; i++) {
    const alpha = data[4 * i + 3] / 255, value = range < .05 ? least < .5 && solid ? alpha / solid : ink[i] : darker ? (ink[i] - paper) / range : alpha * (paper - ink[i]) / range;
    ink[i] = value < .04 ? 0 : Math.min(1, value);
  }
  return ink;
}
/** the crop that leaves only the ink */
export function inkBounds({ width, height, ink }) {
  let left = width, top = height, right = -1, bottom = -1;
  for (let i = 0; i < ink.length; i++) if (ink[i] > .1) { const x = i % width, y = i / width | 0; left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = y; }
  return right < 0 ? { l: 0, t: 0, r: 0, b: 0 } : { l: left / width, t: top / height, r: 1 - (right + 1) / width, b: 1 - (bottom + 1) / height };
}
/** the place where the cropped picture fills the live area, in the middle of the icon */
export function fitPicture({ width, height }, crop) {
  const w = width * (1 - crop.l - crop.r), h = height * (1 - crop.t - crop.b), scale = LIVE / Math.max(w, h);
  return { x: UNITS / 2 - (width * crop.l + w / 2) * scale, y: UNITS / 2 - (height * crop.t + h / 2) * scale, width: width * scale, height: height * scale, crop };
}
/** the part of a place that shows, in icon units */
export const shown = ({ x, y, width, height, crop }) => ({ x: x + width * crop.l, y: y + height * crop.t, width: width * (1 - crop.l - crop.r), height: height * (1 - crop.t - crop.b) });

/** sums of ink from the top left, so the ink in any box takes four reads */
export function createSampler({ width, height, ink }) {
  const across = width + 1, sums = new Float64Array(across * (height + 1));
  for (let y = 0; y < height; y++) for (let x = 0, row = 0; x < width; x++) { row += ink[y * width + x]; sums[(y + 1) * across + x + 1] = sums[y * across + x + 1] + row; }
  return { width, height, upTo(u, v) {
    const x = Math.min(width - 1, Math.floor(u)), y = Math.min(height - 1, Math.floor(v)), a = u - x, b = v - y, i = y * across + x;
    return (sums[i] * (1 - a) + sums[i + 1] * a) * (1 - b) + (sums[i + across] * (1 - a) + sums[i + across + 1] * a) * b;
  } };
}
/** size x size values from 0 to 1, row by row */
export function pixels(sampler, { x, y, width, height, crop }, size) {
  const { width: w, height: h } = sampler, step = UNITS / size, side = size + 1, out = new Float32Array(size * size), sums = new Float64Array(side * side), us = [], vs = [];
  for (let i = 0; i < side; i++) { us.push(Math.max(crop.l * w, Math.min((1 - crop.r) * w, (i * step - x) / width * w))); vs.push(Math.max(crop.t * h, Math.min((1 - crop.b) * h, (i * step - y) / height * h))); }
  for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) sums[j * side + i] = sampler.upTo(us[i], vs[j]);
  const area = step / width * w * step / height * h;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const k = j * side + i; out[j * size + i] = Math.max(0, Math.min(1, (sums[k + side + 1] - sums[k + side] - sums[k + 1] + sums[k]) / area)); }
  return out;
}
/** squared steps between neighbours: one full step counts for more than the same step spread over two blurred pixels */
function contrast(view, size) {
  let total = 0;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const here = view[y * size + x], left = here - (x ? view[y * size + x - 1] : 0), up = here - (y ? view[(y - 1) * size + x] : 0); total += left * left + up * up;
    if (x === size - 1) total += here * here; if (y === size - 1) total += here * here;
  }
  return total;
}
/** the position within half a pixel with the most contrast at this size; ties go to the nearest, then the left, then the top */
export function clearest(sampler, place, size) {
  const step = UNITS / size; let best = { x: place.x, y: place.y, score: contrast(pixels(sampler, place, size), size), far: 0 };
  const look = (cx, cy, from, to, by) => {
    for (let i = from; i <= to; i++) for (let j = from; j <= to; j++) {
      const x = cx + i * by * step, y = cy + j * by * step, score = contrast(pixels(sampler, { ...place, x, y }, size), size), far = Math.hypot(x - place.x, y - place.y);
      if (score > best.score + 1e-9 || Math.abs(score - best.score) <= 1e-9 && far < best.far - 1e-9) best = { x, y, score, far };
    }
  };
  look(place.x, place.y, -4, 3, 1 / 8); look(best.x, best.y, -4, 4, 1 / 64);
  return { x: best.x, y: best.y };
}
