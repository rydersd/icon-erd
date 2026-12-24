// Drawings an icon can show besides the one on the canvas: its variants and its keyframes. Each is stored once, here,
// and never changes; icons hold references. So an undo step stays as small as it is without them.
/** what belongs to the icon or its library and stays when another drawing is shown */
const ICON = new Set(['name', 'aliases', 'group', 'groupSource', 'tags', 'description', 'source', 'published', 'kind', 'exportSize', 'output', 'setStyle', 'guides', 'redrawReference', 'referenceImage', 'variantFamily', 'variants']);
const drawings = new Map();
let store = null;

export const clone = value => structuredClone(value);
export const drawingOf = glyph => Object.fromEntries(Object.entries(glyph).filter(([key, value]) => !ICON.has(key) && value !== undefined).sort(([a], [b]) => a < b ? -1 : 1));
export const iconOf = glyph => Object.fromEntries(Object.entries(glyph).filter(([key]) => ICON.has(key)));

/** `save({ id, drawing })` runs for every drawing that is new here */
export function onNewDrawing(save) { store = save; }
/** drawings read back from storage */
export function knowDrawings(entries) { for (const { id, drawing } of entries) drawings.set(id, drawing); }
/** the drawings are shared, so copy one before changing it */
export const drawingById = id => drawings.get(id);
export function keep(drawing, id = null) {
  id ??= `variant-${crypto.randomUUID()}`;
  drawings.set(id, clone(drawing)); store?.({ id, drawing: drawings.get(id) });
  return id;
}
/** a drawing from a file: under its own id when that is free or holds the same, else under a new one */
export function keepRead(id, drawing, checked) {
  const own = drawings.get(id), named = typeof id === 'string' && id.startsWith('variant-');
  return own && JSON.stringify(checked(own)) === JSON.stringify(drawing) ? id : keep(drawing, named && !own ? id : null);
}
