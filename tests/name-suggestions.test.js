import test from 'node:test';
import assert from 'node:assert/strict';
import { oddNames, suggestNames, writingStyle } from '../src/name-suggestions.js';

const pen = (name, pts) => ({ shape: 'pen', name, closed: false, pts: pts.map(([x, y]) => ({ x, y })) }), layer = (name, ...children) => ({ id: name, name, paint: 'stroke', node: { op: 'union', children } }), icon = (name, group, ...layers) => ({ name, group, weight: 1.6, layers });
const HOOK = [[4, 4], [4, 14], [9, 19], [20, 19]], ZIG = [[2, 2], [6, 3], [5, 9], [12, 11], [10, 20]], STEP = [[2, 20], [8, 20], [8, 12], [15, 12], [15, 3]], CUP = [[3, 5], [5, 17], [16, 18], [20, 6]], one = (name, pts) => layer(name, pen(name, pts)), first = glyph => glyph.layers[0].node.children[0];
const found = (glyph, others = [], kept = []) => oddNames(glyph, others, kept).map(({ name, proposal, reason }) => [name, proposal, reason]);

test('names of one word say nothing about a second word: only the first gets a capital', () => {
  assert.equal(writingStyle(['Handle', 'Body', 'Air', 'Detail', 'Blade']), 'sentence'); assert.deepEqual(found(icon('Arrow', 'Tools', one('Canvas shape', HOOK)), [icon('Dryer', 'Tools', one('Handle', ZIG), one('Body', STEP), one('Air', CUP)), icon('Saw', 'Tools', one('Blade', ZIG), one('Grip', STEP))]), []);
});
test('how he writes names is learned from five names on, automatic ones do not count', () => {
  assert.equal(writingStyle(['Handle', 'Body', 'Air', 'Canvas shape', 'Pen path 3', 'Layer 2']), null); assert.equal(writingStyle(['Handle', 'Body', 'Air', 'Canvas shape', 'Directional arrow']), 'sentence'); assert.equal(writingStyle(['handle', 'body', 'air', 'canvas shape', 'Detail']), 'lower'); assert.equal(writingStyle(['Hair Dryer', 'Canvas Shape', 'Big Arrow', 'Body', 'Air']), 'title');
  assert.equal(writingStyle(['Handle', 'body', 'Air', 'canvas shape', 'Big Arrow', 'left']), null, 'no clear habit');
});
test('suggestions: what this part is called elsewhere, then his most used names in the same group; three at most', () => {
  const now = icon('Set: a', 'Tools', one('Pen path 1', HOOK), one('Air', ZIG)), others = [icon('Set: b', 'Other', one('Grip', HOOK)), icon('Saw', 'Tools', one('Blade', STEP), one('Body', CUP)), icon('Axe', 'Tools', one('Blade', CUP), one('Head', ZIG)), icon('Pan', 'Kitchen', one('Lid', STEP), one('Lid', CUP), one('Lid', ZIG))];
  const names = suggestNames(now, first(now), others); assert.equal(names[0], 'Grip'); assert.equal(names[1], 'Blade'); assert.equal(names.length, 3); assert.ok(!names.includes('Lid') && !names.includes('Pen path 1'));
});
test('a name that the icon already has, and its own name, are not suggested; nothing to offer is an empty list', () => {
  const now = icon('Saw', 'Tools', one('Handle', HOOK), one('Blade', ZIG)); assert.deepEqual(suggestNames(now, first(now), [icon('Axe', 'Tools', one('Blade', STEP), one('Handle', CUP), one('Pen path 1', ZIG))]), []); assert.deepEqual(suggestNames(now, first(now), []), []);
});
test('two layers with one name: the one that holds a named part gets that name', () => {
  assert.deepEqual(found(icon('Dryer', 'Tools', one('Body', HOOK), layer('Body', { op: 'union', name: 'Body', children: [pen('Pen path 3', ZIG), pen('Handle', STEP)] }))).filter(([name]) => name === 'Body'), [['Body', 'Handle', 'twice']]);
  assert.deepEqual(found(icon('Dryer', 'Tools', one('Body', HOOK), layer('Body', pen('Pen path 3', ZIG), pen('Handle', STEP)))), [['Pen path 3', null, 'unnamed']], 'Layers shows the shapes of a layer, not its own name');
  assert.deepEqual(found(icon('Dryer', 'Tools', one('Body', HOOK), one('Body', ZIG))), [['Body', null, 'twice']], 'no guess without a reason');
});
test('an automatic name among real ones is pointed out; an icon with only automatic names is left alone', () => {
  assert.deepEqual(found(icon('Dryer', 'Tools', one('Body', HOOK), one('Pen path 2', ZIG))), [['Pen path 2', null, 'unnamed']]); assert.deepEqual(found(icon('Dryer', 'Tools', one('Pen path 1', HOOK), one('Pen path 2', ZIG))), []);
});
test('one part with two names in a set: the more common one is proposed, the newest at a tie', () => {
  const now = icon('Set: a', 'Tools', one('Grip', HOOK)), set = (k, name) => icon(`Set: ${k}`, 'Tools', one(name, HOOK)); assert.deepEqual(found(now, [set('b', 'Handle'), set('c', 'Handle')]), [['Grip', 'Handle', 'differs']]); assert.deepEqual(found(now, [set('b', 'Handle'), set('c', 'Grip'), set('d', 'Grip')]), []); assert.deepEqual(found(now, [set('b', 'Handle')]), [], 'the open icon is the newest');
});
test('capitals, spaces and a slip of the pen follow the way he writes the name elsewhere', () => {
  const others = [icon('A', 'Tools', one('Directional arrow', HOOK), one('Body', STEP)), icon('B', 'Tools', one('Directional arrow', ZIG), one('Handle', CUP)), icon('C', 'Tools', one('Air', ZIG))]; for (const name of ['directional arrow', 'Directional  arrow', 'Directionl arrow', 'DirectionalArrow']) assert.deepEqual(found(icon('Now', 'Tools', one(name, CUP)), others), [[name, 'Directional arrow', 'spelling']], name);
  assert.deepEqual(found(icon('Now', 'Tools', one('Side grip', CUP)), others), []); assert.deepEqual(found(icon('Now', 'Tools', one('Side Grip', CUP)), others), [['Side Grip', 'Side grip', 'spelling']], 'his style'); assert.deepEqual(found(icon('Now', 'Tools', one('Side Grip', CUP)), others.slice(2)), [], 'too few names to know his style'); assert.deepEqual(found(icon('Now', 'Tools', one('LED lamp', CUP)), others), [], 'an abbreviation stays');
});
test('short names that differ by one letter are different names', () => { assert.deepEqual(found(icon('Now', 'Tools', one('Bar', CUP)), [icon('A', 'Tools', one('Jar', HOOK)), icon('B', 'Tools', one('Jar', ZIG))]), []); });
test('Keep ends it for that name in that icon', () => { const now = icon('Dryer', 'Tools', one('Body', HOOK), one('Pen path 2', ZIG)); assert.deepEqual(found(now, [], ['Pen path 2']), []); });
test('each layer is listed once, in the order of Layers, and nothing is changed', () => {
  const now = icon('Set: a', 'Tools', one('grip', HOOK), one('Pen path 2', ZIG)), others = [icon('Set: b', 'Tools', one('Handle', HOOK)), icon('Set: c', 'Tools', one('Handle', HOOK), one('Body', STEP), one('Air', CUP), one('Detail', ZIG))], before = JSON.stringify([now, others]), rows = oddNames(now, others, []); assert.equal(new Set(rows.map(r => r.node)).size, rows.length); assert.deepEqual(rows.map(r => r.name), ['Pen path 2', 'grip'], 'the top layer first'); assert.equal(JSON.stringify([now, others]), before);
});
test('a circle in another icon says nothing about the name of this one', () => {
  const circle = name => layer(name, { shape: 'circle', name, cx: 12, cy: 12, r: 4 }), eyes = [1, 2, 3].map(i => icon(`Face ${i}`, 'Tools', circle('Eye'))); assert.deepEqual(found(icon('Wheel', 'Tools', circle('Tire')), eyes), []); assert.deepEqual(found(icon('Face 1: left', 'Tools', circle('Tire')), [icon('Face 1: right', 'Tools', circle('Eye')), icon('Face 1: up', 'Tools', circle('Eye'))]), [['Tire', 'Eye', 'differs']]);
});
