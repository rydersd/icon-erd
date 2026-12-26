import test from 'node:test';
import assert from 'node:assert/strict';
import paper from 'paper';
import { offsetStroke } from 'paperjs-offset';
import { traceCenterlines } from '../src/auto-centerline.js';

// Each case draws lines, turns them into a filled outline, and asks for the lines back.
new paper.Project();
const W = 1.6, K = .5522847;
const path = (pts, closed = false) => new paper.Path({ closed, insert: false, segments: pts.map(([x, y, i, o]) => new paper.Segment([x, y], i, o)) });
const circle = (x, y, r) => path([[x + r, y, [0, -r * K], [0, r * K]], [x, y + r, [r * K, 0], [-r * K, 0]], [x - r, y, [0, r * K], [0, -r * K]], [x, y - r, [-r * K, 0], [r * K, 0]]], true);
const rounded = (x, y, w, h, r) => new paper.Path.Rectangle({ rectangle: [x, y, w, h], radius: r, insert: false });
const ring = (p, width) => { const [a, b] = [1, -1].map(s => { const q = p.clone({ insert: false }), c = p.bounds.center, f = r => (r + s * width) / r; q.scale(f(p.bounds.width), f(p.bounds.height), c); return q; }); return a.subtract(b, { insert: false }); };
const fat = (p, width = W, cap = 'round') => p.closed ? ring(p, width) : p.segments.length === 2 && !p.hasHandles() && cap === 'round' ? bar(p, width) : offsetStroke(p, width / 2, { cap, join: 'round', insert: false });
function bar(p, width) { const [a, b] = [p.firstSegment.point, p.lastSegment.point], v = b.subtract(a), box = new paper.Path.Rectangle({ rectangle: [a.x - width / 2, a.y - width / 2, v.length + width, width], radius: width / 2, insert: false }); box.rotate(v.angle, a); return box; }
const ink = (paths, width, cap) => paths.map(p => fat(p, width, cap)).reduce((a, b) => a.unite(b, { insert: false })).pathData;
const drawn = ({ paths }) => paths.map(({ pts, closed }) => new paper.Path({ closed, insert: false, segments: pts.map(p => new paper.Segment([p.x, p.y], p.in, p.out)) }));
const points = p => Array.from({ length: 41 }, (_, i) => p.getPointAt(p.length * i / 40 * .9999)), away = (from, to) => Math.max(...from.flatMap(points).map(q => Math.min(...to.map(p => p.getNearestPoint(q).getDistance(q)))));
/** the lines found lie on the lines drawn, and none is missing */
function back(paths, { width = W, count = paths.length, most, near = .15, cap } = {}) {
  const found = traceCenterlines(ink(paths, width, cap)); assert.ok(found, 'recovered'); const got = drawn(found);
  assert.ok(Math.abs(found.width - width) < width * .06, `width ${found.width}`); assert.ok(away(got, paths) < near, `a line strays ${away(got, paths).toFixed(3)}`); assert.ok(away(paths, got) < near, `a line is missing ${away(paths, got).toFixed(3)}`);
  assert.equal(got.length, count, 'number of lines'); if (most) assert.ok(found.paths.reduce((n, p) => n + p.pts.length, 0) <= most, `${found.paths.map(p => p.pts.length)} points`); return found;
}

test('a straight line comes back as two points, at any angle, with round or flat ends', () => {
  for (const [a, b] of [[[4, 12], [20, 12]], [[12, 3], [12, 21]], [[4, 5], [19, 18]], [[5, 20], [9, 3]]]) for (const cap of ['round', 'butt']) assert.equal(back([path([a, b])], { most: 2, cap }).paths[0].closed, false);
});
test('a corner stays a corner with one point, and a check mark has three', () => {
  back([path([[5, 5], [5, 19], [19, 19]])], { most: 3, near: .2 }); back([path([[4, 13], [9, 19], [20, 5]])], { most: 3, near: .2 }); back([path([[15, 4], [7, 12], [15, 20]])], { most: 3, near: .2 });
});
test('lines that cross are two lines, not four spokes', () => {
  back([path([[4, 4], [20, 20]]), path([[20, 4], [4, 20]])], { most: 4 }); back([path([[12, 3], [12, 21]]), path([[3, 12], [21, 12]])], { most: 4 });
});
test('an arrow is a shaft and a head; the shaft reaches the tip', () => {
  back([path([[4, 12], [20, 12]]), path([[13, 5], [20, 12], [13, 19]])], { most: 5, near: .25 });
});
test('a line that ends on another one meets it', () => {
  const { paths } = back([path([[4, 5], [20, 5]]), path([[12, 5], [12, 20]])], { most: 4 }); const [bar, stem] = [...paths].sort((a, b) => Math.abs(a.pts[0].y - a.pts.at(-1).y) - Math.abs(b.pts[0].y - b.pts.at(-1).y)); const top = stem.pts.reduce((a, b) => a.y < b.y ? a : b); assert.ok(Math.abs(top.y - bar.pts[0].y) < .02, 'no gap and no overshoot');
});
test('a ring and a rounded rectangle come back closed, with few points', () => {
  assert.equal(back([circle(12, 12, 8)], { most: 4 }).paths[0].closed, true); assert.equal(back([rounded(4, 6, 16, 12, 3)], { most: 8, near: .2 }).paths[0].closed, true); back([circle(12, 12, 2.2)], { most: 4 });
});
test('curves keep their form with few points', () => {
  back([path([[4, 12, null, [3, -9]], [12, 12, [-3, 9], [3, -9]], [20, 12, [-3, 9], null]])], { most: 7, near: .2 }); back([path([[5, 18, null, [0, -14]], [19, 18, [0, -14], null]])], { most: 5, near: .2 });
});
test('a magnifier is a ring with a handle that touches it', () => {
  const { paths } = back([circle(10, 10, 6), path([[14.25, 14.25], [20.5, 20.5]])], { most: 6, near: .25 }), handle = paths.find(p => !p.closed), rim = drawn({ paths: paths.filter(p => p.closed) })[0]; assert.ok(rim && handle); assert.ok(Math.min(...[handle.pts[0], handle.pts.at(-1)].map(p => rim.getNearestPoint([p.x, p.y]).getDistance([p.x, p.y]))) < .05);
});
test('thin and thick lines both work', () => { for (const width of [.8, 1.2, 2.4]) back([path([[4, 6], [20, 6]]), path([[12, 6], [12, 20]])], { width, most: 4 }); });
test('a solid form is refused, not guessed', () => {
  const disc = circle(12, 12, 8), drop = path([[12, 3, null, [3, 4]], [18, 15, [0, -4], [0, 8]], [6, 15, [0, 8], [0, -4]]], true), star = new paper.Path.Star({ center: [12, 12], points: 5, radius1: 9, radius2: 4, insert: false }), wedge = path([[3, 11.8], [21, 8], [21, 16], [3, 12.2]], true), box = rounded(4, 4, 16, 16, 2);
  for (const [name, shape] of Object.entries({ disc, drop, star, wedge, box, 'disc with a hole': disc.subtract(circle(12, 12, 2), { insert: false }), dot: circle(12, 12, 1) })) assert.equal(traceCenterlines(shape.pathData), null, name);
});
test('a line with a solid arrowhead is refused, the head must not turn into a cross', () => {
  const head = path([[14, 7.5], [20, 12], [14, 16.5]], true), shaft = bar(path([[4, 12], [15, 12]]), W); assert.equal(traceCenterlines(shaft.unite(head, { insert: false }).pathData), null);
  const arc = fat(path([[4, 12, null, [0, -9]], [18, 12, [0, -9], null]])), tip = path([[14.6, 11.5], [21.4, 11.5], [18, 16]], true); assert.equal(traceCenterlines(arc.unite(tip, { insert: false }).pathData), null);
});
test('nothing, a broken path and a hair line are refused without an error', () => { for (const d of ['', 'M0 0', 'M2 2L20 2', 'M3 3L20 3L20 3.02L3 3.02Z']) assert.equal(traceCenterlines(d), null); });
test('the same outline always gives the same lines, moved ones included', () => {
  const lines = [path([[4, 5], [16, 5]]), path([[10, 5], [10, 18]])], d = ink(lines, W); assert.deepEqual(traceCenterlines(d), traceCenterlines(d)); lines.forEach(p => p.translate([3.37, 1.21])); back(lines, { most: 4 });
});
test('a whole icon is ready within 60 ms', () => {
  const parts = [ink([circle(12, 12, 10)], W), ink([path([[12, 6], [12, 18]]), path([[6, 12], [18, 12]])], W), ...[2, 7, 12, 17].map(y => ink([path([[2, y], [22, y]])], 1.2))]; const ms = Math.min(...[1, 2, 3].map(() => { const t = performance.now(); assert.ok(parts.every(traceCenterlines)); return performance.now() - t; })); assert.ok(ms < 60, `${ms.toFixed(0)} ms`);
});
test('a square with a small hole is solid, and broken or huge input is refused without an error', () => {
  assert.equal(traceCenterlines(rounded(3, 3, 9, 9, .1).subtract(rounded(6.5, 6.5, 2, 2, .1), { insert: false }).pathData), null);
  for (const d of ['M0 0L NaN 5L5 5Z', 42, null, {}]) assert.equal(traceCenterlines(d), null); const t = performance.now(); assert.equal(traceCenterlines('M0 0H1000000V2H0Z'), null); assert.ok(performance.now() - t < 60);
});
