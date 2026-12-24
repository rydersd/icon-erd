import test from 'node:test';
import assert from 'node:assert/strict';
import { hasMedia, sections } from '../src/draw-list.js';

const ICONS = [{ name: 'Curves', group: 'Adjustments' }, { name: 'Vinyl', group: 'Erasers', tags: ['Media: Pencils', 'Media: Charcoal'] }, { name: 'Can', group: 'Tips', tags: ['Media: Air', 'round'] }, { name: 'Loose' }];
const shape = list => list.map(({ title, icons }) => [title, icons.map(({ name }) => name)]);

test('by function, icons keep the order of the library under the name of their group', () => {
  assert.deepEqual(shape(sections(ICONS, 'function')), [['Adjustments', ['Curves']], ['Erasers', ['Vinyl']], ['Tips', ['Can']], ['Ungrouped', ['Loose']]]);
});
test('by media, an icon is under each of its media, and those for every medium come last', () => {
  assert.deepEqual(shape(sections(ICONS, 'media')), [['Air', ['Can']], ['Charcoal', ['Vinyl']], ['Pencils', ['Vinyl']], ['Used with any medium', ['Curves', 'Loose']]]);
  assert.equal(hasMedia(ICONS), true); assert.equal(hasMedia([ICONS[0]]), false);
});
test('a new icon under a heading gets what puts it there', () => {
  assert.deepEqual(sections(ICONS, 'media')[0].details, { group: 'Tips', tags: ['Media: Air'] }); assert.deepEqual(sections(ICONS, 'function')[1].details, { group: 'Erasers' }); assert.deepEqual(sections(ICONS, 'function')[3].details, {});
});
