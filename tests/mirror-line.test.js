import test from 'node:test';
import assert from 'node:assert/strict';
import paper from 'paper/dist/paper-core.js';
import { createGlyphCore } from '../src/glyph-core.js';
import { normalizeGlyph } from '../src/library-io.js';
import { createEraser } from '../src/erase.js';
import { createMirrorLine, lineEnds, lineDirection } from '../src/mirror-line.js';
import { createFlattener, canFlatten } from '../src/flatten.js';
import { arrayMatrices, ownCopy } from '../src/array.js';

// The mirror line: Y follows the one-sided rules of X, and points on the line are merged or left apart.
new paper.Project(); const core = createGlyphCore(paper), line = createMirrorLine(core, paper), flattener = createFlattener(core, paper);
const pen = (...pts) => ({ shape: 'pen', closed: false, name: 'line', pts: pts.map(([x, y]) => ({ x, y })) }), kids = glyph => glyph.layers[0].node.children;
const icon = (children, symmetry) => normalizeGlyph({ name: 'x', weight: 1.6, symmetry, layers: [{ id: 'a', paint: 'stroke', node: { op: 'union', children: structuredClone(children) } }] });
const runs = glyph => core.resolve(glyph)[0].d.split('M').filter(Boolean), covers = (glyph, x, y) => new paper.CompoundPath(core.resolve(glyph)[0].d).getNearestPoint([x, y])?.getDistance([x, y]) < .3;
const start = (glyph, mirror) => { glyph.symmetry = { mirror, rotate: 1 }; core.startOneSided(glyph); return glyph; }, joints = glyph => line.joints(glyph, () => .8);

test('Y draws one side: a line across the middle is cut there, and one drawn below is folded up', () => {
  const glyph = start(icon([pen([8, 6], [8, 9])]), 'y'); assert.equal(glyph.symmetry.oneSided, 'top'); normalizeGlyph(structuredClone(glyph)); assert.deepEqual(runs(glyph).sort(), ['8 18L8 15', '8 6L8 9']);
  kids(glyph).push(pen([4, 20], [6, 20]), pen([16, 8], [16, 15], [20, 15])); assert.ok(covers(glyph, 5, 20) && covers(glyph, 5, 4) && covers(glyph, 16, 12) && covers(glyph, 16, 16) && !covers(glyph, 19, 15) && !covers(glyph, 19, 9)); assert.equal(runs(glyph).length, 5);
  assert.equal(start(icon([pen([8, 14], [8, 21])]), 'y').symmetry.oneSided, 'bottom');
});
test('turning Y on over a finished drawing shows nothing twice, and off brings it all back', () => {
  const glyph = icon([pen([5, 6], [9, 6], [9, 9]), pen([5, 18.3], [9, 18.2])]), before = structuredClone(kids(glyph)); start(glyph, 'y'); assert.equal(runs(glyph).length, 2); assert.ok(kids(glyph)[1].beforeMirror); core.stopOneSided(glyph); assert.deepEqual(kids(glyph), before);
});
test('erasing in the lower half changes the real shape once', () => {
  const glyph = start(icon([pen([4, 4], [20, 4])]), 'y'), eraser = createEraser(glyph, core, paper); eraser.add({ x: 12, y: 20 }); eraser.apply(); assert.equal(kids(glyph).length, 2); assert.ok(!covers(glyph, 12, 4) && !covers(glyph, 12, 20) && covers(glyph, 5, 20));
});
test('ends on the line are merged into one path, or left apart when merging is off', () => {
  for (const [mirror, pts] of [['x', [[6, 5], [12, 10], [12, 14], [6, 19]]], ['y', [[5, 6], [10, 12]]]]) {
    const glyph = start(icon([mirror === 'x' ? pen([12, 5], [6, 10], [12, 19]) : pen(...pts)]), mirror), n = mirror === 'x' ? 2 : 1;
    assert.equal(joints(glyph).merged.length, n); assert.equal(runs(glyph).length, 1); glyph.symmetry.join = false; normalizeGlyph(structuredClone(glyph)); assert.equal(runs(glyph).length, 2); assert.equal(joints(glyph).merged.length, 0); assert.equal(joints(glyph).apart.length, n);
  }
  assert.deepEqual(joints(start(icon([pen([12, 5], [12, 19])]), 'x')).merged, []); // a line along the middle has nothing to merge
  assert.throws(() => icon([pen([5, 5], [6, 6])], { mirror: 'x', join: 'no' }));
});
test('ends close to the line are found on the side that shows, with where they would land', () => {
  const glyph = start(icon([pen([11.5, 5], [4, 5]), pen([10, 9], [4, 9]), pen([4, 15], [12.4, 15])]), 'x'), { merged, apart, near } = joints(glyph);
  assert.equal(merged.length, 1); assert.equal(apart.length, 0); assert.deepEqual(near.map(e => [e.node, e.index, e.to]), [[kids(glyph)[0], 0, { x: 12, y: 5 }]]); // the third line crosses the middle, so it is cut and merged there
  const folded = start(icon([pen([4, 5], [8, 5])]), 'x'); kids(folded).push(pen([12.5, 9], [20, 9])); assert.deepEqual(joints(folded).near.map(e => e.to), [{ x: 12, y: 9 }]);
  const turned = start(icon([{ op: 'union', transform: { rotate: 90, origin: [12, 12] }, children: [pen([5, 12.5], [5, 20])] }]), 'x'), [end] = joints(turned).near; assert.deepEqual(end.to, { x: 5, y: 12 });
});
test('what is past the line is cut off a path: its end moves to where the path meets the line', () => {
  const cutTo = (node, sym, more = {}) => { const glyph = icon([node], { rotate: 1, ...sym }), [own] = kids(glyph); Object.assign(own, more); const cut = line.cutOff(glyph, glyph.layers[0], own); return [line.trim(own, cut, core.nodeMatrix(own)), own.pts.map(p => [p.x, p.y])]; };
  assert.deepEqual(cutTo(pen([4, 5], [14, 5]), { mirror: 'x', oneSided: 'left' }), [true, [[4, 5], [12, 5]]]); assert.deepEqual(cutTo(pen([14, 5], [4, 5], [4, 9], [16, 9]), { mirror: 'x', oneSided: 'left' }), [true, [[12, 5], [4, 5], [4, 9], [12, 9]]]);
  assert.deepEqual(cutTo(pen([10, 5], [20, 5]), { mirror: 'x', oneSided: 'left' }), [true, [[12, 5], [20, 5]]]); // drawn mostly on the other side: that part is kept
  assert.deepEqual(cutTo(pen([5, 4], [5, 14]), { mirror: 'y', oneSided: 'top' }), [true, [[5, 4], [5, 12]]]); assert.deepEqual(cutTo(pen([4, 5], [12, 5]), { mirror: 'x', oneSided: 'left' }), [false, [[4, 5], [12, 5]]]);
  const [did, [, end]] = cutTo(pen([4, 12], [14, 12]), { mirror: 'x', oneSided: 'left', axis: { x: 14, y: 10, angle: 45 } }); assert.ok(did); assert.ok(Math.hypot(end[0] - 12, end[1] - 12) < .001); // the line leans to the right at 45 degrees
});
test('a mirror line at 45 degrees swaps left and top; its copy detaches in place', () => {
  const array = { kind: 'mirror', count: 2, axis: 'x', x: 12, y: 12, angle: 45 }, at = ([a, b, c, d, x, y], p) => [a * p[0] + c * p[1] + x, b * p[0] + d * p[1] + y].map(v => +v.toFixed(6)); assert.deepEqual(at(arrayMatrices(array)[1], [4, 6]), [18, 20]);
  for (const angle of [45, 20, -70]) for (const axis of ['x', 'y']) for (const rotate of [0, 30]) {
    const node = { ...pen([4, 5], [9, 6], [7, 11]), ...(rotate ? { transform: { rotate } } : {}) }, matrix = arrayMatrices({ ...array, angle, axis })[1], b = core.evalNode(node).open[0].bounds, raw = core.rawBounds(node), want = core.evalNode(node).open[0]; want.transform(new paper.Matrix(...matrix));
    const copy = ownCopy(node, matrix, [raw[0] + raw[2] / 2, raw[1] + raw[3] / 2], (n, dx, dy) => { for (const p of n.pts) { p.x += dx; p.y += dy; } if (n.transform?.origin) n.transform.origin = n.transform.origin.map((v, i) => v + [dx, dy][i]); }); const got = core.evalNode(copy).open[0]; want.segments.forEach(({ point }, i) => assert.ok(point.getDistance(got.segments[i].point) < .01, `${angle} ${axis} ${rotate}`)); assert.ok(b);
  }
  const [top, foot] = lineEnds({ x: 12, y: 12 }, lineDirection('x')); assert.ok(top.y < 0 && foot.y > 24 && top.x === 12); const [left, right] = lineEnds({ x: 12, y: 12 }, lineDirection('y')); assert.ok(left.x < 0 && right.x > 24); const [corner] = lineEnds({ x: 12, y: 12 }, lineDirection('x', 45)); assert.ok(corner.x > 24 && corner.y < 0);
});
const inkOf = glyph => core.resolve(glyph).map(l => { const p = new paper.CompoundPath(l.d); return { area: Math.abs(p.area), length: p.children.reduce((t, c) => t + c.length, 0), box: [p.bounds.x, p.bounds.y, p.bounds.right, p.bounds.bottom] }; });
/** layers may be divided, so the sums and the outer edges are compared */
const sum = all => [all.reduce((t, l) => ({ area: t.area + l.area, length: t.length + l.length, box: t.box.map((v, i) => Math[i < 2 ? 'min' : 'max'](v, l.box[i])) }))];
const looksSame = (a, b) => sum(a).forEach((x, i) => [[x.length, sum(b)[i].length], ...x.box.map((v, k) => [v, sum(b)[i].box[k]])].forEach(([p, q]) => assert.ok(Math.abs(p - q) < .02, JSON.stringify([a, b]))));
test('flattening the mirror gives both halves real points, drops what was cut and looks the same', () => {
  for (const mirror of ['x', 'y']) {
    const glyph = start(icon([{ ...pen([12, 5], [6, 9], [14, 18]), name: 'side' }, { shape: 'circle', name: 'eye', cx: 8, cy: 7, r: 1 }, { shape: 'rect', name: 'bar', x: 10, y: 10, w: 4, h: 4 }]), mirror), before = inkOf(glyph); assert.equal(flattener.flatIcon(glyph), true); normalizeGlyph(structuredClone(glyph));
    assert.deepEqual(glyph.symmetry, { mirror: null, rotate: 1 }); looksSame(before, inkOf(glyph)); const all = glyph.layers.flatMap(l => l.node.children); assert.ok(all.every(n => n.shape === 'pen')); assert.deepEqual(all.filter(n => n.name.startsWith('eye')).map(n => n.name), ['eye', 'eye 2']); assert.equal(all.find(n => n.name === 'bar').pts.length, 4); assert.equal(all.find(n => n.name === 'side').closed, mirror === 'x'); assert.equal(glyph.layers.length, mirror === 'x' ? 2 : 1);
  }
  assert.equal(flattener.flatIcon(icon([pen([5, 5], [6, 6])])), false);
});
test('flattening keeps which corners are rounded, on both halves', () => {
  const glyph = start(icon([{ ...pen([4, 4], [9, 4], [9, 9], [4, 9]), roundingAnchors: [1] }]), 'x'); glyph.setStyle = { rounding: 1 }; const before = inkOf(glyph); flattener.flatIcon(glyph); looksSame(before, inkOf(glyph)); assert.deepEqual(kids(glyph).map(n => n.roundingAnchors.length), [1, 1].map(() => kids(glyph)[0].roundingAnchors.length));
});
test('a Boolean group, a shape with copies and a turned group become plain paths in place', () => {
  const rect = (x, y, w, h, more) => ({ shape: 'rect', x, y, w, h, ...more }), group = { op: 'union', boolean: true, name: 'badge', transform: { rotate: 30 }, children: [rect(4, 4, 12, 12), rect(8, 8, 4, 4, { combine: 'cut' }), rect(14, 14, 6, 6)] };
  const glyph = icon([group]); glyph.layers[0].paint = 'fill'; const before = inkOf(glyph), [badge, ...rest] = flattener.flat(kids(glyph)[0]).nodes; assert.equal(rest.length, 0); assert.equal(badge.name, 'badge'); assert.equal(badge.op, 'compound'); assert.ok(badge.children.every(n => n.shape === 'pen') && !badge.transform); glyph.layers[0].node.children = [badge]; looksSame(before, inkOf(glyph)); normalizeGlyph(structuredClone(glyph));
  const row = icon([{ ...pen([3, 4], [3, 9]), name: 'tick', array: { kind: 'row', count: 3, spacing: 4 } }]); assert.deepEqual(flattener.flat(kids(row)[0]).nodes.map(n => [n.name, n.pts[0].x]), [['tick', 3], ['tick 2', 7], ['tick 3', 11]]); const [cut] = flattener.flat({ ...kids(row)[0], combine: 'cut' }, true).nodes; assert.deepEqual([cut.op, cut.combine, cut.children.length], ['union', 'cut', 3]);
  assert.equal(canFlatten(pen([1, 1], [2, 2])), false); assert.equal(canFlatten(group), true); assert.equal(canFlatten({ op: 'union', fusion: {}, children: [] }), false);
});
test('an end has room up to the mirror line, for Y and for a turned line too; what is not an end, or moves away, has all of it', () => {
  const same = [1, 0, 0, 1, 0, 0], y = start(icon([pen([5, 6], [8, 9], [10, 11.8])]), 'y'), node = kids(y)[0], cut = line.cutOff(y, y.layers[0], node), room = (indices, by, matrix = same) => +line.room(node, indices, cut, matrix, by).toFixed(4);
  assert.equal(room([2], { x: 0, y: .4 }), .5); assert.equal(room([1, 2], { x: 0, y: 1 }), .2); assert.equal(room([1], { x: 0, y: 9 }), 1); assert.equal(room([2], { x: 5, y: 0 }), 1); assert.equal(room([2], { x: 0, y: -3 }), 1); assert.equal(room([2], { x: 0, y: .4 }, [1, 0, 0, 1, 0, .2]), 0);
  const turned = icon([pen([4, 10], [8, 10])], { mirror: 'x', rotate: 1, axis: { x: 12, y: 12, angle: 45 }, oneSided: 'left' }), end = kids(turned)[0], past = line.cutOff(turned, turned.layers[0], end); assert.equal(+line.room(end, [1], past, same, { x: 12, y: 0 }).toFixed(4), .5);
  assert.equal(line.room({ ...node, closed: true }, [2], cut, same, { x: 0, y: 1 }), 1); assert.equal(line.room(node, [2], null, same, { x: 0, y: 1 }), 1);
});
