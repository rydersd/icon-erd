// Variants: other drawings kept under an icon. The icon holds references ({ saved: [{ id, slot }], now, from }); each
// drawing is stored once, here, and never changes. So an undo step stays as small as it is without variants.
//   from  the saved variant on the canvas, until the drawing is changed
//   now   unsaved work, kept while a saved variant is on the canvas
export const SLOTS = 7;
const MOST = 64;
/** what belongs to the icon or its library and stays when another drawing is shown */
const ICON = new Set(['name', 'aliases', 'group', 'groupSource', 'tags', 'description', 'source', 'published', 'kind', 'exportSize', 'output', 'setStyle', 'guides', 'redrawReference', 'referenceImage', 'variantFamily', 'variants']);
const clone = value => structuredClone(value);
const drawings = new Map();
let store = null;

const drawingOf = glyph => Object.fromEntries(Object.entries(glyph).filter(([key, value]) => !ICON.has(key) && value !== undefined).sort(([a], [b]) => a < b ? -1 : 1));
const sameDrawing = (a, b) => JSON.stringify(drawingOf(a)) === JSON.stringify(drawingOf(b));

/** `save({ id, drawing })` runs for every drawing that is new here */
export function onNewDrawing(save) { store = save; }
/** drawings read back from storage */
export function knowDrawings(entries) { for (const { id, drawing } of entries) drawings.set(id, drawing); }
function keep(drawing, id = null) {
  id ??= `variant-${crypto.randomUUID()}`;
  drawings.set(id, clone(drawing)); store?.({ id, drawing: drawings.get(id) });
  return id;
}

/** the variants with their drawings; the drawings are shared, so copy one before changing it */
export function shownVariants(glyph) {
  const { saved = [], now, from } = glyph.variants || {}, known = id => drawings.has(id);
  return {
    saved: saved.filter(({ id }) => known(id)).map(({ id, slot }) => ({ id, slot, drawing: drawings.get(id) })),
    now: now && known(now) ? { id: now, drawing: drawings.get(now) } : null, from: from && known(from) ? from : null,
  };
}
const freeSlot = saved => { let slot = 0; while (saved.some(entry => entry.slot === slot)) slot++; return slot; };
/** seven, or as many as are used, with one empty when all are full */
export function slotCount(glyph) {
  const { saved } = shownVariants(glyph);
  return Math.min(MOST, Math.max(SLOTS, freeSlot(saved) + 1, ...saved.map(({ slot }) => slot + 1)));
}
const references = ({ saved, now, from }) => ({ saved: saved.map(({ id, slot }) => ({ id, slot })), ...(now ? { now: now.id } : {}), ...(from ? { from } : {}) });

/** the drawing on the canvas goes into `slot`, over what was there */
export function saveVariant(glyph, slot) {
  const { saved, now, from } = shownVariants(glyph), old = saved.find(entry => entry.slot === slot);
  if (old && old.id === from) return glyph;
  const id = keep(drawingOf(glyph)), next = [...saved.filter(entry => entry !== old), { id, slot }].sort((a, b) => a.slot - b.slot);
  return { ...glyph, variants: references({ saved: next, now: from ? now : null, from: from || id }) };
}

/** the icon with a saved variant, or 'now', as its drawing; unsaved work waits under Now */
export function showVariant(glyph, id) {
  const { saved, now, from } = shownVariants(glyph), next = id === 'now' ? now : saved.find(entry => entry.id === id);
  if (!next || from === id) return glyph;
  const own = Object.fromEntries(Object.entries(glyph).filter(([key]) => ICON.has(key)));
  return { ...own, ...clone(next.drawing), variants: references({ saved, now: id === 'now' ? null : from ? now : { id: keep(drawingOf(glyph)) }, from: id === 'now' ? null : id }) };
}

/** after a change to the drawing: it is unsaved work now, and older unsaved work moves to a free slot */
export function keepWork(before, after) {
  if (!after.variants?.from || before.variants?.from !== after.variants.from || sameDrawing(before, after)) return;
  const { saved, now } = shownVariants(after);
  if (now) saved.push({ id: now.id, slot: freeSlot(saved) });
  after.variants = references({ saved: saved.sort((a, b) => a.slot - b.slot), now: null, from: null });
}

/** an earlier state of the icon with the variants it has today */
export function carryVariants(glyph, today) {
  const { saved, now } = shownVariants(today), { variants, ...next } = glyph;
  if (now) saved.push({ id: now.id, slot: freeSlot(saved) });
  return saved.length ? { ...next, variants: references({ saved: saved.sort((a, b) => a.slot - b.slot) }) } : next;
}

/** for a file: each reference with its drawing */
export function withDrawings(glyph) {
  if (!glyph.variants) return clone(glyph);
  const { variants, ...rest } = glyph, { saved, now, from } = shownVariants(glyph);
  return clone({ ...rest, ...(saved.length || now ? { variants: { saved, ...(now ? { now } : {}), ...(from ? { from } : {}) } } : {}) });
}

/** from a file or a journal: `check` validates each drawing, which is then kept here and replaced by its reference */
export function readVariants(glyph, check) {
  const fail = () => { throw new Error(`${glyph.name}: invalid variants`); }, input = glyph.variants;
  if (!input || typeof input !== 'object' || !Array.isArray(input.saved) || input.saved.length > MOST) fail();
  const ids = new Map(), slots = new Set();
  const read = entry => {
    if (!entry || typeof entry.id !== 'string' || !entry.id || entry.id.length > 128) fail();
    if (entry.drawing == null) return drawings.has(entry.id) ? entry.id : null;
    const checked = drawing => drawingOf(check({ ...drawing, name: glyph.name, variants: undefined }));
    let drawing; try { drawing = checked(entry.drawing); } catch (error) { throw new Error(`${glyph.name}: invalid variant (${error.message})`); }
    const own = drawings.get(entry.id), named = entry.id.startsWith('variant-'), id = own && JSON.stringify(checked(own)) === JSON.stringify(drawing) ? entry.id : keep(drawing, named && !own ? entry.id : null); ids.set(entry.id, id); return id;
  };
  const saved = input.saved.map(entry => {
    if (!Number.isInteger(entry?.slot) || entry.slot < 0 || entry.slot >= MOST || slots.has(entry.slot)) fail();
    slots.add(entry.slot); return { id: read(entry), slot: entry.slot };
  }).filter(({ id }) => id);
  const now = input.now == null ? null : read(typeof input.now === 'string' ? { id: input.now } : input.now), from = ids.get(input.from) ?? input.from;
  return references({ saved, now: now && { id: now }, from: saved.some(({ id }) => id === from) ? from : null });
}
