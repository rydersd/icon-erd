import test from 'node:test';
import assert from 'node:assert/strict';
import paper from 'paper/dist/paper-core.js';
import { createGlyphCore } from '../src/glyph-core.js';
import { normalizeGlyph } from '../src/library-io.js';
import { isCutter, operationOf, setGroupOperation, setOperation } from '../src/boolean-ops.js';
import { booleanOff, booleanOn, canSeparate, groupObjects, layerRows, moveRow, toggleRow, ungroupLayers } from '../src/layer-groups.js';

new paper.Project(); const core = createGlyphCore(paper), clone = structuredClone;
const box = (name, x, y, w, h = w, more = {}) => ({ shape: 'rect', name, x, y, w, h, ...more });
const layer = (id, children, more = {}) => ({ id, name: id, paint: 'stroke', node: { op: 'union', children }, ...more });
const icon = layers => normalizeGlyph({ name: 'x', weight: 1.6, layers });
const area = (glyph, l = 0) => { const d = core.resolve(glyph)[l].d; return d ? Math.round(Math.abs(new paper.CompoundPath(d).area) * 1e6) / 1e6 : 0; };
const group = (children, more = {}) => icon([{ id: 'a', name: 'a', paint: 'fill', node: { op: 'union', boolean: true, children, ...more } }]);
const names = glyph => glyph.layers.map(l => l.node.children?.map(n => n.name).join('+') ?? l.node.name);
const inside = () => false;

test('each shape of a Boolean group does its own operation, from the bottom up', () => {
  const kids = [box('base', 0, 0, 10), box('cut', 2, 2, 2, 2, { combine: 'cut' }), box('join', 8, 8, 4)];
  assert.equal(area(group(kids)), 100 - 4 + 12);
  assert.equal(area(group([kids[0], kids[2], { ...kids[1], x: 9, y: 9 }])), 100 + 12 - 4); // the cut is above the join, so it cuts that too
  assert.equal(area(group([box('base', 0, 0, 10), box('in', 5, 0, 10, 10, { combine: 'intersect' }), box('plus', 0, 0, 2)])), 54);
  assert.deepEqual(new paper.CompoundPath(core.resolve(group([box('base', 0, 0, 10), box('ex', 5, 0, 10, 10, { combine: 'exclude' })]))[0].d).children.map(part => [Math.abs(part.area), part.bounds.x]).sort((a, b) => a[1] - b[1]), [[50, 0], [50, 10]]);
});
test('operations also trim open lines, and a hidden shape does nothing', () => {
  const line = { shape: 'pen', closed: false, name: 'line', pts: [{ x: 0, y: 5 }, { x: 20, y: 5 }] };
  const d = core.resolve(group([line, box('cut', 5, 0, 5, 10, { combine: 'cut' }), box('join', 0, 10, 4)]))[0].d; assert.deepEqual([d.match(/M/g).length, d.match(/Z/g).length], [3, 1]);
  assert.equal(area(group([box('base', 0, 0, 10), box('cut', 2, 2, 2, 2, { combine: 'cut', hidden: true }), box('join', 20, 0, 1)])), 101);
});
test('a clearance cut and rounding still work with mixed operations', () => {
  const clear = core.resolve(group([box('base', 0, 0, 10), box('join', 10, 0, 2), box('gap', 4, -1, 2, 3, { combine: 'cut', edge: 'open' })]))[0].d; assert.ok(!clear.includes('Z'));
  assert.ok(area(group([box('base', 0, 0, 10), box('cut', 0, 0, 5, 5, { combine: 'cut' }), box('join', 9, 9, 3)], { fillet: 1 })) !== area(group([box('base', 0, 0, 10), box('cut', 0, 0, 5, 5, { combine: 'cut' }), box('join', 9, 9, 3)])));
});
test('older groups are unchanged; their operation is what each shape above the base starts with', () => {
  for (const [op, operation] of [['union', 'join'], ['subtract', 'cut'], ['intersect', 'intersect'], ['exclude', 'exclude']]) {
    const old = icon([{ id: 'a', paint: 'fill', node: { op, children: [box('a', 0, 0, 10), box('b', 5, 5, 10)] } }]), before = core.resolve(old)[0].d;
    assert.equal(operationOf(old.layers[0].node, 1), operation); assert.equal(operationOf(old.layers[0].node, 0), null);
    setOperation(old.layers[0].node, 1, operation); assert.equal(core.resolve(old)[0].d, before);
  }
  const node = { op: 'union', children: [box('a', 0, 0, 1), box('b', 0, 0, 1, 1, { combine: 'cut' })] }; assert.equal(isCutter(node, 1), false); // a left-over operation counts only in a Boolean group
  setOperation(node, 1, 'cut'); assert.equal(isCutter(node, 1), true); setGroupOperation(node, 'union'); assert.equal(isCutter(node, 1), false); assert.equal(node.children[1].combine, undefined);
});
test('imported files are checked', () => {
  assert.throws(() => group([box('a', 0, 0, 1), box('b', 0, 0, 1, 1, { combine: 'melt' })]), /operation/);
  assert.throws(() => group([box('a', 0, 0, 1), box('b', 0, 0, 1, 1, { ownStyle: { paint: 'url(x)' } })]), /paint/);
  assert.throws(() => group([box('a', 0, 0, 1), box('b', 0, 0, 1, 1, { ownStyle: { node: {} } })]), /style/);
  assert.throws(() => group([box('a', 0, 0, 1)], { boolean: 'yes' }), /Boolean/);
  assert.throws(() => icon([layer('a', [box('a', 0, 0, 1)], { group: 'x' })]), /group/);
});
test('grouping changes nothing about how the icon looks, apart from bringing the shapes together', () => {
  const glyph = icon([layer('a', [box('one', 0, 0, 4), box('two', 10, 0, 4), box('three', 0, 10, 4)]), layer('b', [box('four', 10, 10, 4)], { paint: 'fill', strokeWidth: 3 })]);
  const id = groupObjects(glyph, [glyph.layers[0].node.children[0], glyph.layers[1].node.children[0]], core.rawBounds);
  assert.deepEqual(names(glyph), ['two+three', 'one', 'four']); assert.deepEqual(glyph.layers.map(l => l.group?.id), [undefined, id, id]); assert.deepEqual(glyph.layers.map(l => l.paint), ['stroke', 'stroke', 'fill']);
  const rows = layerRows(glyph); assert.deepEqual(rows.map(r => r.name), ['two', 'three', 'Group']); assert.deepEqual(rows[2].rows.map(r => r.name), ['one', 'four']); assert.equal(rows[2].boolean, false);
  assert.equal(groupObjects(glyph, [glyph.layers[0].node.children[0]], core.rawBounds), null);
  ungroupLayers(glyph, id); assert.deepEqual(layerRows(glyph).map(r => !!r.id), [false, false, false, false]);
});
test('a new group goes above all of the group its top shape came from', () => {
  const glyph = icon(['a', 'b', 'c', 'd'].map(n => layer(n, [box(n, 0, 0, 2)]))), at = i => glyph.layers.find(l => l.id === i).node.children[0];
  const first = groupObjects(glyph, [at('b'), at('c'), at('d')], core.rawBounds), second = groupObjects(glyph, [at('a'), at('c')], core.rawBounds);
  assert.deepEqual(glyph.layers.map(l => [l.id, l.group.id]), [['b', first], ['d', first], ['a', second], ['c', second]]);
});
test('Boolean on and off again gives the same layers, styles and operations', () => {
  const glyph = icon([layer('a', [box('body', 0, 0, 10)], { paint: 'both', strokeWidth: 2 }), layer('b', [box('hole', 2, 2, 3)], { opacity: .5 }), layer('c', [box('tail', 8, 8, 6)], { visible: false })]);
  const id = groupObjects(glyph, glyph.layers.map(l => l.node.children[0]), core.rawBounds), before = clone(glyph.layers);
  const node = booleanOn(glyph, id, (n, below) => { assert.ok(below.length); return n.name === 'hole'; });
  assert.equal(glyph.layers.length, 1); assert.equal(glyph.layers[0].paint, 'both'); assert.deepEqual(node.children.map((c, i) => [c.name, operationOf(node, i), !!c.hidden]), [['body', null, false], ['hole', 'cut', false], ['tail', 'join', true]]);
  assert.equal(area(glyph), 100 - 9); normalizeGlyph(clone(glyph));
  setOperation(node, 2, 'exclude'); const again = booleanOff(glyph, node, core.rawBounds);
  assert.deepEqual(glyph.layers.map(l => [l.name, l.paint, l.strokeWidth, l.opacity, l.visible, l.combine]), [['a', 'both', 2, undefined, undefined, undefined], ['b', 'stroke', undefined, .5, undefined, 'cut'], ['c', 'stroke', undefined, undefined, false, 'exclude']]);
  assert.deepEqual(glyph.layers.map(l => l.node.children[0].hidden ?? l.node.children[0].combine ?? l.node.children[0].ownStyle), [undefined, undefined, undefined]); assert.equal(before.length, 3);
  const back = booleanOn(glyph, again, inside); assert.deepEqual(back.children.map((c, i) => operationOf(back, i)), [null, 'cut', 'exclude']);
});
test('turning off an older Boolean group keeps its turn and what else is in its layer', () => {
  const turned = { op: 'subtract', name: 'ring', transform: { rotate: 90 }, children: [box('big', 4, 4, 10, 6), box('small', 6, 5, 2)] };
  const glyph = icon([layer('a', [box('under', 0, 0, 2), turned, box('over', 20, 20, 2)])]), node = glyph.layers[0].node.children[1], bounds = core.rawBounds(glyph.layers[0].node);
  assert.equal(canSeparate(glyph, node), true); booleanOff(glyph, node, core.rawBounds);
  assert.deepEqual(layerRows(glyph).map(r => r.name), ['under', 'ring', 'over']); assert.deepEqual(core.rawBounds({ op: 'union', children: glyph.layers.map(l => l.node) }), bounds);
  const boxes = glyph.layers.filter(l => l.group).map(l => new paper.CompoundPath(core.resolve({ ...glyph, layers: [l] })[0].d).bounds); assert.deepEqual([boxes[0].width, boxes[0].height].map(Math.round), [6, 10]);
  assert.equal(canSeparate(icon([layer('a', [{ ...clone(turned), fillet: 1 }])]), {}), false);
});
test('Boolean on takes only the layers of its group, also when a file has others between them', () => {
  const glyph = icon([layer('a', [box('a', 0, 0, 4)], { group: { id: 'g', name: 'G' } }), layer('x', [box('x', 9, 9, 4)]), layer('b', [box('b', 2, 2, 4)], { group: { id: 'g', name: 'G' } }), layer('top', [box('top', 0, 0, 1)])]);
  booleanOn(glyph, 'g', inside); assert.deepEqual(names(glyph), ['x', 'a+b', 'top']);
});
test('hiding and showing a group brings back only what it hid', () => {
  const make = () => { const glyph = icon([layer('a', [box('1', 0, 0, 2), box('2', 5, 5, 2)]), layer('b', [box('3', 0, 0, 2)], { visible: false }), layer('c', [box('4', 0, 0, 2)])]); for (const l of glyph.layers) l.group = { id: 'g', name: 'G' }; glyph.layers[0].node.children[0].hidden = true; return glyph; };
  const glyph = make(), before = clone(glyph), hidden = () => layerRows(glyph)[0].rows.map(r => r.hidden), flip = () => toggleRow(glyph, layerRows(glyph)[0]);
  assert.deepEqual(hidden(), [true, false, true, false]); flip(); assert.deepEqual(hidden(), [true, true, true, true]); normalizeGlyph(clone(glyph)); flip(); assert.deepEqual(glyph, before);
  flip(); toggleRow(glyph, layerRows(glyph)[0].rows[3]); assert.deepEqual(hidden(), [true, true, true, false]); flip(); flip(); assert.deepEqual(hidden(), [true, false, true, false]);
  for (const l of glyph.layers) { l.visible = false; delete l.group.hidden; } flip(); assert.deepEqual(hidden(), [false, false, false, false]); // all hidden one by one: showing the group shows them
  const off = make(); toggleRow(off, layerRows(off)[0]); const was = clone(off), node = booleanOn(off, 'g', inside); assert.equal(off.layers[0].visible, false); assert.deepEqual(node.children.map(c => !!c.hidden), [true, false, true, false]);
  const id = booleanOff(off, node, core.rawBounds); toggleRow(off, layerRows(off)[0]); assert.deepEqual(layerRows(off)[0].rows.map(r => r.hidden), [true, false, true, false]); assert.ok(id && was);
});
test('a hidden list of shapes stays hidden in a Boolean group', () => {
  const glyph = icon([layer('a', [box('a', 0, 0, 4)], { group: { id: 'g', name: 'G' } }), layer('b', [box('b', 9, 9, 4)], { group: { id: 'g', name: 'G' } })]); glyph.layers[1].node.hidden = true;
  assert.deepEqual(layerRows(glyph)[0].rows.map(r => r.hidden), [false, true]); const shown = clone(glyph); toggleRow(shown, layerRows(shown)[0].rows[1]); assert.deepEqual(layerRows(shown)[0].rows.map(r => r.hidden), [false, false]);
  const node = booleanOn(glyph, 'g', inside); assert.deepEqual(node.children.map(c => !!c.hidden), [false, true]);
});
test('Boolean on and off keeps the names and ids of the layers', () => {
  const glyph = icon([layer('one', [box('Rectangle 1', 0, 0, 4)], { name: 'Body', group: { id: 'g', name: 'G' } }), layer('two', [box('Rectangle B', 9, 9, 4)], { name: 'Top label', group: { id: 'g', name: 'G' } })]);
  const node = booleanOn(glyph, 'g', inside); normalizeGlyph(clone(glyph)); assert.deepEqual(layerRows(glyph)[0].rows.map(r => r.name), ['Body', 'Rectangle B']); booleanOff(glyph, node, core.rawBounds); assert.deepEqual(glyph.layers.map(l => [l.id, l.name, l.node.children[0].name, l.node.children[0].ownLayer]), [['one', 'Body', 'Rectangle 1', undefined], ['two', 'Top label', 'Rectangle B', undefined]]);
});
test('shapes that mirror differently are not combined', () => {
  const glyph = icon([layer('a', [box('a', 0, 0, 4)], { symmetry: false }), layer('b', [box('b', 0, 0, 4)])]), id = groupObjects(glyph, glyph.layers.map(l => l.node.children[0]), core.rawBounds), before = clone(glyph);
  assert.equal(booleanOn(glyph, id, inside), null); assert.deepEqual(glyph, before);
});
test('rows move within their list and nothing else changes place', () => {
  const make = () => icon([layer('a', [box('1', 0, 0, 2), box('2', 0, 0, 2), box('3', 0, 0, 2)]), layer('b', [box('4', 0, 0, 2)]), layer('c', [box('5', 0, 0, 2)], { group: { id: 'g', name: 'G' } }), layer('d', [box('6', 0, 0, 2)], { group: { id: 'g', name: 'G' } })]);
  const order = glyph => glyph.layers.flatMap(l => l.node.children.map(n => n.name)).join(''), move = (from, to) => { const glyph = make(); moveRow(glyph, layerRows(glyph), from, to, core.rawBounds); return order(glyph); };
  assert.equal(order(make()), '123456'); assert.equal(move(0, 2), '231456'); assert.equal(move(2, 0), '312456'); assert.equal(move(0, 3), '234156'); assert.equal(move(3, 1), '142356'); assert.equal(move(4, 1), '156234'); assert.equal(move(1, 4), '134562'); assert.equal(move(4, 0), '561234');
  const glyph = make(); moveRow(glyph, layerRows(glyph)[4].rows, 0, 1, core.rawBounds); assert.equal(order(glyph), '123465'); assert.ok(glyph.layers.slice(-2).every(l => l.group.id === 'g'));
  const bool = group([box('x', 0, 0, 4), box('y', 0, 0, 4, 4, { combine: 'cut' })]); moveRow(bool, layerRows(bool)[0].rows, 1, 0, core.rawBounds); assert.deepEqual(layerRows(bool)[0].rows.map(r => [r.name, r.operation]), [['y', 'base'], ['x', 'join']]);
});
test('a row has the name a person gave', () => {
  const pen = name => ({ ...box(name, 0, 0, 2) }); const glyph = icon([layer('bubble', [pen('Rectangle 1')]), layer('Layer 2', [pen('Rectangle 1')]), layer('Layer 3', [pen('tail')])]);
  assert.deepEqual(layerRows(glyph).map(r => r.name), ['bubble', 'Rectangle 1', 'tail']);
});
test('hiding one shape leaves the others as they are', () => {
  const glyph = icon([layer('a', [box('1', 0, 0, 2), box('2', 5, 5, 2)])]), row = i => layerRows(glyph)[i], hidden = () => layerRows(glyph).map(r => r.hidden);
  toggleRow(glyph, row(0)); assert.deepEqual(hidden(), [true, false]); toggleRow(glyph, row(0)); assert.deepEqual(hidden(), [false, false]);
  glyph.layers[0].visible = false; assert.deepEqual(hidden(), [true, true]); toggleRow(glyph, row(1)); assert.deepEqual(hidden(), [true, false]);
});
