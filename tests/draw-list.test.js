import test from 'node:test';
import assert from 'node:assert/strict';
import { filterOf, neighbour } from '../src/draw-list.js';

const icons = [['a', true], ['b', false], ['c', true], ['d', false]].map(([name, drawn]) => ({ name, drawn }));
const next = (current, filter) => neighbour(icons, current, filter, 1), back = (current, filter) => neighbour(icons, current, filter, -1);

test('the next icon to draw is after this one, and comes round to one passed over', () => {
  assert.equal(next('a', 'todo'), 'b'); assert.equal(next('b', 'todo'), 'd'); assert.equal(next('d', 'todo'), 'b'); assert.equal(neighbour(icons.slice(0, 2), 'b', 'todo', 1), null);
});
test('the other filters stop at their ends', () => {
  assert.equal(next('a', 'drawn'), 'c'); assert.equal(next('c', 'drawn'), null); assert.equal(next('c', 'all'), 'd'); assert.equal(next('d', 'all'), null); assert.equal(back('a', 'all'), null); assert.equal(back('d', 'drawn'), 'c'); assert.equal(back('missing', 'all'), null);
});
test('a finished library shows everything, a remembered filter wins while it has icons', () => {
  assert.equal(filterOf(icons, null), 'todo'); assert.equal(filterOf(icons, 'drawn'), 'drawn'); assert.equal(filterOf(icons.filter(i => i.drawn), null), 'all'); assert.equal(filterOf(icons.filter(i => i.drawn), 'todo'), 'all'); assert.equal(filterOf(icons, 'junk'), 'todo');
});
