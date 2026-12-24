import test from 'node:test';
import assert from 'node:assert/strict';
import { carryVariants, keepWork, saveVariant, shownVariants, showVariant, slotCount, SLOTS } from '../src/icon-variants.js';
import { onNewDrawing } from '../src/drawing-store.js';
import { libraryDocument, normalizeGlyph, parseLibraryArchive } from '../src/library-io.js';

const box = (w, more = {}) => ({ name: 'home', group: 'Places', layers: [{ id: 'a', name: 'a', node: { op: 'union', children: [{ shape: 'rect', x: 2, y: 2, w, h: 4 }] } }], ...more });
const width = glyph => glyph.layers[0].node.children[0].w;
const draw = (glyph, w) => { const next = structuredClone(glyph); next.layers[0].node.children[0].w = w; keepWork(glyph, next); return next; };
const slots = glyph => shownVariants(glyph).saved.map(({ slot, drawing }) => [slot, drawing.layers[0].node.children[0].w]);

test('saving fills a slot and shows it as the one on the canvas', () => {
  const glyph = saveVariant(box(5), 0), { saved, now, from } = shownVariants(glyph);
  assert.deepEqual(slots(glyph), [[0, 5]]); assert.equal(from, saved[0].id); assert.equal(now, null);
  assert.ok(!JSON.stringify(glyph.variants).includes('rect'), 'the icon holds references, not drawings');
});

test('changing a shown variant leaves the saved one alone and becomes Now', () => {
  const saved = saveVariant(box(5), 0), edited = draw(saved, 9);
  assert.deepEqual(slots(edited), [[0, 5]]); assert.equal(shownVariants(edited).from, null); assert.equal(width(edited), 9);
  const shown = showVariant(edited, shownVariants(edited).saved[0].id);
  assert.equal(width(shown), 5); assert.equal(width(shownVariants(shown).now.drawing), 9);
  const back = showVariant(shown, 'now');
  assert.equal(width(back), 9); assert.equal(shownVariants(back).from, null); assert.equal(shownVariants(back).now, null);
});

test('a second unsaved drawing sends the first to a free slot', () => {
  let glyph = draw(saveVariant(box(5), 0), 9);
  glyph = draw(showVariant(glyph, shownVariants(glyph).saved[0].id), 7);
  assert.deepEqual(slots(glyph), [[0, 5], [1, 9]]); assert.equal(width(glyph), 7); assert.equal(shownVariants(glyph).now, null);
});

test('saving over a slot replaces it, and saving the shown variant over itself changes nothing', () => {
  const edited = draw(saveVariant(box(5), 0), 9), over = saveVariant(edited, 0);
  assert.deepEqual(slots(over), [[0, 9]]); assert.equal(saveVariant(over, 0), over);
  const copied = saveVariant(over, 3); assert.deepEqual(slots(copied), [[0, 9], [3, 9]]);
});

test('details of the icon itself stay when a variant is shown', () => {
  let glyph = saveVariant(box(5), 0); glyph = { ...draw(glyph, 9), name: 'house', tags: ['new'], group: 'Buildings' };
  const shown = showVariant(glyph, shownVariants(glyph).saved[0].id);
  assert.deepEqual([shown.name, shown.tags, shown.group, width(shown)], ['house', ['new'], 'Buildings', 5]);
  glyph = saveVariant({ ...box(6), corner: { style: 'round', size: 2 } }, 0);
  const plain = showVariant({ ...box(6), variants: { saved: glyph.variants.saved } }, glyph.variants.saved[0].id);
  assert.deepEqual(plain.corner, { style: 'round', size: 2 });
});

test('an earlier state of the icon keeps the variants of today', () => {
  let glyph = draw(saveVariant(box(5), 0), 9); glyph = showVariant(glyph, glyph.variants.saved[0].id);
  const earlier = carryVariants(box(3), glyph);
  assert.equal(width(earlier), 3); assert.deepEqual(slots(earlier), [[0, 5], [1, 9]]); assert.equal(shownVariants(earlier).from, null);
  assert.deepEqual(carryVariants(glyph, box(3)), Object.fromEntries(Object.entries(glyph).filter(([key]) => key !== 'variants')));
});

test('another empty slot appears only when every slot is full', () => {
  let glyph = box(1); assert.equal(slotCount(glyph), SLOTS);
  for (let slot = 0; slot < SLOTS; slot++) glyph = saveVariant(draw(glyph, slot + 1), slot);
  assert.equal(slotCount(glyph), SLOTS + 1);
});

test('a library file carries the drawings and gives them back', () => {
  const glyph = draw(saveVariant(box(5), 2), 9), shown = showVariant(glyph, shownVariants(glyph).saved[0].id);
  const text = JSON.stringify(libraryDocument([shown], 'all', new Map([['home', box(5)]]))); assert.ok(JSON.parse(text).glyphs[0].variants.saved[0].drawing);
  const other = JSON.parse(text.replaceAll(shown.variants.saved[0].id, 'variant-elsewhere')); // from another device: ids this one has never seen
  const [read] = parseLibraryArchive(JSON.stringify(other)).glyphs;
  assert.deepEqual(slots(read), [[2, 5]]); assert.equal(width(shownVariants(read).now.drawing), 9); assert.equal(shownVariants(read).from, 'variant-elsewhere');
  assert.ok(!JSON.stringify(read.variants).includes('rect'));
});

test('the same id with another drawing gets an id of its own', () => {
  const glyph = saveVariant(box(5), 0), doc = libraryDocument([glyph]); doc.glyphs[0].variants.saved[0].drawing.layers[0].node.children[0].w = 11;
  const [read] = parseLibraryArchive(JSON.stringify(doc)).glyphs;
  assert.deepEqual(slots(read), [[0, 11]]); assert.deepEqual(slots(glyph), [[0, 5]]); assert.equal(shownVariants(read).from, read.variants.saved[0].id);
});

test('new drawings are handed over to be stored, once each', () => {
  const stored = []; onNewDrawing(entry => stored.push(entry.id));
  try { const glyph = saveVariant(box(5), 0); saveVariant(glyph, 1); normalizeGlyph(libraryDocument([glyph]).glyphs[0]); assert.equal(stored.length, 2); assert.equal(new Set(stored).size, 2); }
  finally { onNewDrawing(null); }
});

test('a file without variants is unchanged, and a damaged one is refused', () => {
  assert.ok(!('variants' in normalizeGlyph(box(5)))); assert.ok(!('variants' in libraryDocument([box(5)]).glyphs[0]));
  const bad = variants => assert.throws(() => normalizeGlyph({ ...box(5), variants }), /home/);
  bad([]); bad({ saved: [{ id: 'x', slot: -1, drawing: box(5) }] }); bad({ saved: [{ id: 'x', slot: 0, drawing: { layers: [] } }] });
  bad({ saved: [{ id: 'x', slot: 0, drawing: box(5) }, { id: 'y', slot: 0, drawing: box(6) }] });
  assert.deepEqual(slots(normalizeGlyph({ ...box(5), variants: { saved: [{ id: 'nowhere', slot: 0 }] } })), [], 'a reference without its drawing is dropped');
});
