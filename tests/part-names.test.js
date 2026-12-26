import test from 'node:test';
import assert from 'node:assert/strict';
import { automaticName, samePart, shareName, takeNames } from '../src/part-names.js';

const pen = (name, pts, more = {}) => ({ shape: 'pen', name, closed: false, pts: pts.map(([x, y, i, o]) => ({ x, y, ...(i ? { in: i } : {}), ...(o ? { out: o } : {}) })), ...more });
const layer = (name, ...children) => ({ id: name, name, paint: 'stroke', node: { op: 'union', children } }), icon = (name, ...layers) => ({ name, group: 'Shapes', weight: 1.6, layers });
const HOOK = [[4, 4], [4, 14], [9, 19], [20, 19]], WAVE = [[3, 8, null, [2, -3]], [9, 8, [-2, 3], [2, -3]], [15, 8, [-2, 3], null]], ZIG = [[2, 2], [6, 3], [5, 9], [12, 11], [10, 20]];
const map = (pts, f) => pts.map(([x, y, i, o]) => [...f(x, y), i && f(...i, 0), o && f(...o, 0)]), one = (name, pts, own = 'Pen path 1') => layer(own, pen(name, pts));
const names = glyph => glyph.layers.map(l => [l.name, ...l.node.children.map(n => n.name)]), copy = value => structuredClone(value);

test('names the editor gives are automatic, names a person typed are not', () => {
  for (const name of ['Pen path 2', 'Rectangle 11', 'Circle 1', 'Compound path 3', 'Union group 1', 'Subtract group 2', 'Boolean group 1', 'Layer 3', 'Part 1', 'Artwork', 'Artwork lines', 'Original', 'Original lines', 'Group', 'Group 2', '', '  ', undefined]) assert.equal(automaticName(name), true, String(name));
  for (const name of ['Handle', 'Canvas shape', 'Pen', 'Path to the left', 'Layer', 'Air 2', 'Circle']) assert.equal(automaticName(name), false, name);
});
test('a part is the same when it was moved, resized, turned or mirrored as a whole, or drawn from its other end', () => {
  const a = pen('a', WAVE), c = Math.cos(.7), s = Math.sin(.7);
  const same = { moved: (x, y, k = 1) => [x + 3.3 * k, y - 2 * k], larger: (x, y) => [x * 1.7, y * 1.7], turned: (x, y) => [x * c - y * s, x * s + y * c], mirrored: (x, y, k = 1) => [24 * k - x, y] };
  for (const [name, f] of Object.entries(same)) assert.equal(samePart(a, pen('b', map(WAVE, f))), true, name);
  assert.equal(samePart(a, pen('b', [...WAVE].reverse().map(([x, y, i, o]) => [x, y, o, i]))), true, 'other end');
  assert.equal(samePart(a, pen('b', WAVE, { rotate: 30, x: 4, scale: 1.2 })), true, 'its own transform');
  const box = [[2, 2], [9, 4], [8, 12], [1, 10]]; assert.equal(samePart(pen('a', box, { closed: true }), pen('b', [box[2], box[3], box[0], box[1]], { closed: true })), true, 'closed, from another point');
});
test('another form is another part', () => {
  const a = pen('a', WAVE); for (const [name, b] of Object.entries({ bent: pen('b', WAVE.map((p, i) => i === 1 ? [9, 9.5, p[2], p[3]] : p)), straight: pen('b', WAVE.map(([x, y]) => [x, y])), closed: pen('b', WAVE, { closed: true }), stretched: pen('b', map(WAVE, (x, y) => [x * 1.4, y])), hook: pen('b', HOOK), shape: { shape: 'circle', name: 'b', cx: 9, cy: 8, r: 4 } })) assert.equal(samePart(a, b), false, name);
  assert.equal(samePart({ shape: 'circle', cx: 9, cy: 8, r: 4 }, { shape: 'circle', cx: 3, cy: 3, r: 2 }), true); assert.equal(samePart({ shape: 'rect', x: 0, y: 0, w: 8, h: 4, r: 1 }, { shape: 'rect', x: 5, y: 5, w: 4, h: 2, r: .5 }), true); assert.equal(samePart({ shape: 'rect', x: 0, y: 0, w: 8, h: 4 }, { shape: 'rect', x: 5, y: 5, w: 4, h: 3 }), false);
});
test('a group and a Boolean are the same part when all their parts are, in the same places', () => {
  const group = (dx, last = HOOK) => ({ op: 'union', name: 'g', children: [pen('p', WAVE.map(([x, y, i, o]) => [x + dx, y, i, o])), pen('q', last.map(([x, y]) => [x + dx, y]))] }); assert.equal(samePart(group(0), group(4)), true); assert.equal(samePart(group(0), group(4, ZIG)), false); assert.equal(samePart(group(0), { ...group(0), op: 'subtract' }), false);
  const apart = group(0); apart.children[1].pts.forEach(p => { p.x += 5; }); assert.equal(samePart(group(0), apart), false, 'one part moved against the other');
});
test('a name goes to the same part in icons of the same set, also when it was turned', () => {
  const left = icon('Grow: left', one('Arrow', HOOK, 'Arrow'), one('Sheet', ZIG, 'Sheet')), down = icon('Grow: down', one('Pen path 1', map(HOOK, (x, y) => [y, -x])), layer('Pen path 2', pen('Pen path 2', ZIG))), other = icon('Fan', one('Pen path 1', HOOK));
  const before = copy([down, other]), changed = shareName(left, left.layers[0].node.children[0], [down, other]); assert.deepEqual(changed.map(g => g.name), ['Grow: down'], 'one shared part does not make Fan similar'); assert.deepEqual(names(changed[0]), [['Arrow', 'Arrow'], ['Pen path 2', 'Pen path 2']]); assert.deepEqual([down, other], before, 'the icons given are not changed');
});
test('without a common beginning two shared parts are needed', () => {
  const a = icon('Copy', one('Page', HOOK, 'Page'), one('Fold', ZIG, 'Fold')), b = icon('Duplicate', one('Pen path 1', HOOK), one('Pen path 2', ZIG, 'Pen path 2')); assert.deepEqual(names(shareName(a, a.layers[0].node.children[0], [b])[0]), [['Page', 'Page'], ['Pen path 2', 'Pen path 2']]);
});
test('a straight line, a circle and a rectangle count only inside a set', () => {
  const plain = own => [layer(own[0], pen(own[0], [[3, 3], [20, 3]])), layer(own[1], { shape: 'circle', name: own[1], cx: 8, cy: 8, r: 3 }), layer(own[2], { shape: 'rect', name: own[2], x: 2, y: 2, w: 8, h: 4 }), layer(own[3], pen(own[3], [[2, 2], [10, 2], [10, 6], [2, 6]], { closed: true }))], auto = ['Pen path 1', 'Circle 1', 'Rectangle 1', 'Pen path 2'], a = icon('Set: a', ...plain(['Shaft', 'Wheel', 'Door', 'Window'])), b = icon('Set: b', ...plain(auto)), c = icon('Lamp', ...plain(auto));
  assert.deepEqual(shareName(a, a.layers[1].node.children[0], [b, c]).map(g => [g.name, g.layers[1].name]), [['Set: b', 'Wheel']]); assert.equal(takeNames(copy(c), [a]), 0);
});
test('a name somebody typed is never replaced, an icon where nothing changes is not returned', () => {
  const a = icon('Set: a', one('Handle', HOOK, 'Handle')), b = icon('Set: b', one('Grip', HOOK, 'Grip')), c = icon('Set: c', one('Pen path 1', HOOK, 'Grip')), d = icon('Set: d', one('Pen path 1', ZIG)); assert.deepEqual(shareName(a, a.layers[0].node.children[0], [b, c, d]), []);
});
test('a corrected name follows only where it was carried to', () => {
  const a = icon('Set: a', one('Arrow', HOOK, 'Arrow')), b = icon('Set: b', one('Arow', HOOK, 'Arow')), c = icon('Set: c', one('Arow', HOOK, 'Arow')), carried = (glyph, name) => glyph.name === 'Set: b' && name === 'Arow'; assert.deepEqual(shareName(a, a.layers[0].node.children[0], [b, c], { carried }).map(g => [g.name, ...names(g)[0]]), [['Set: b', 'Arrow', 'Arrow']]);
});
test('taking an automatic name back does not spread it', () => { const a = icon('Set: a', one('Pen path 7', HOOK, 'Pen path 7')), b = icon('Set: b', one('Pen path 1', HOOK)); assert.deepEqual(shareName(a, a.layers[0].node.children[0], [b]), []); });
test('an icon that is opened takes the names it lacks; the newest of two counts', () => {
  const now = icon('Set: c', one('Pen path 1', HOOK), one('Mine', ZIG, 'Mine'), one('Pen path 3', WAVE, 'Pen path 3')), newest = icon('Set: b', one('Grip', HOOK, 'Grip')), older = icon('Set: a', one('Handle', HOOK, 'Handle'), one('Theirs', ZIG, 'Theirs'), one('Air', WAVE, 'Air')); assert.equal(takeNames(now, [newest, older]), 2); assert.deepEqual(names(now), [['Grip', 'Grip'], ['Mine', 'Mine'], ['Air', 'Air']]); assert.equal(takeNames(now, [newest, older]), 0);
});
test('parts inside a group get names too, and only names change', () => {
  const inner = (x, y) => ({ op: 'union', name: x[2] || 'Union group 1', children: [pen(x[0], HOOK), pen(y[0], ZIG)] }), a = icon('Set: a', layer('Tool', inner(['Handle', , 'Tool'], ['Blade']))), b = icon('Set: b', layer('Layer 1', inner(['Pen path 1'], ['Pen path 2'])));
  const plain = value => JSON.stringify(value, (key, v) => key === 'name' ? undefined : v), before = plain(b), old = b.name; assert.equal(takeNames(b, [a]), 3); assert.deepEqual([b.layers[0].name, b.layers[0].node.children[0].name, ...b.layers[0].node.children[0].children.map(n => n.name)], ['Tool', 'Tool', 'Handle', 'Blade']); assert.equal(plain(b), before); assert.equal(b.name, old);
});
test('a layer with several shapes keeps its own name', () => {
  const a = icon('Set: a', layer('Body', pen('Handle', HOOK), pen('Switch', ZIG))), b = icon('Set: b', layer('Layer 1', pen('Pen path 1', HOOK), pen('Pen path 2', ZIG))); takeNames(b, [a]); assert.deepEqual(names(b), [['Body', 'Handle', 'Switch']], 'the layer is the same part as a whole'); const c = icon('Set: c', layer('Layer 1', pen('Pen path 1', HOOK), pen('Pen path 2', WAVE))); takeNames(c, [a]); assert.deepEqual(names(c), [['Layer 1', 'Handle', 'Pen path 2']]);
});
test('300 icons are done within 60 ms', () => {
  const many = Array.from({ length: 300 }, (_, i) => icon(`Icon ${i}`, ...Array.from({ length: 5 }, (_, k) => one('Pen path 1', Array.from({ length: 12 }, (_, n) => [n * 1.7, (n * 7 + i * 3 + k * 11) % 23, [-.5, 0], [.5, (i + k) % 3]]))))), a = icon('Icon x', ...copy(many[7].layers)); a.layers[0].name = a.layers[0].node.children[0].name = 'Flap';
  const best = run => Math.min(...[1, 2, 3].map(() => { const fresh = copy(many), t = performance.now(); run(fresh); return performance.now() - t; })); assert.ok(best(all => assert.ok(shareName(a, a.layers[0].node.children[0], all).length >= 1)) < 60); assert.ok(best(all => takeNames(copy(a), all)) < 60);
});
test('two parts that look the same keep names of their own: they are matched in order, or not at all', () => {
  const eye = (id, name, x) => ({ id, name, paint: 'stroke', node: { op: 'union', children: [{ shape: 'pen', name, closed: false, pts: HOOK.map(([px, py]) => ({ x: px / 3 + x, y: py / 3 })) }] } }), eyes = (name, a, b) => icon(name, eye('a', a, 2), eye('b', b, 14)), called = glyph => glyph.layers.map(l => l.name);
  const open = eyes('Face: b', 'Pen path 1', 'Pen path 2'); assert.equal(takeNames(open, [eyes('Face: a', 'Left eye', 'Right eye')]), 2); assert.deepEqual(called(open), ['Left eye', 'Right eye']);
  const from = eyes('Face: a', 'Pen path 1', 'Right eye'), [now] = shareName(from, from.layers[1].node.children[0], [eyes('Face: c', 'Pen path 1', 'Pen path 2')]); assert.deepEqual(called(now), ['Pen path 1', 'Right eye']);
  const one = icon('Face: d', eye('a', 'Left eye', 2)); assert.deepEqual(shareName(one, one.layers[0].node.children[0], [eyes('Face: c', 'Pen path 1', 'Pen path 2')]), [], 'which of the two is meant is not known'); const two = eyes('Face: e', 'Pen path 1', 'Pen path 2'); assert.equal(takeNames(two, [one]), 0);
});
