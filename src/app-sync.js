// Spurious Icon, the app around this page, keeps one file per icon, in iCloud when it can. This is the page's side: what goes into a file, and
// what happens when two devices changed the same icon. In a browser there is no app, and nothing here runs.
//   file  { name, clock: { device: count }, savedAt, glyph, original } or { name, clock, savedAt, deleted } or { …, shipped }
//   clock  how many changes of each device the file contains; so "newer" never depends on the time of day
import { drawingOf } from './drawing-store.js';

const LIBRARY = '\u0000library'; // the file for what belongs to the library, not to an icon

/** `a` against `b`: 'newer', 'older', 'same', or 'apart' when each has a change the other does not */
export function compare(a, b) {
  const devices = new Set([...Object.keys(a), ...Object.keys(b)]); let more = false, less = false;
  for (const device of devices) { const by = (a[device] || 0) - (b[device] || 0); if (by > 0) more = true; if (by < 0) less = true; }
  return more && less ? 'apart' : more ? 'newer' : less ? 'older' : 'same';
}
const text = value => JSON.stringify(value), alike = (a, b) => text(drawingOf(a)) === text(drawingOf(b)); // both as written in a file
/** a short name for a drawing, the same on every device */
function nameOf(drawing) { let a = 0x811c9dc5, b = 5381; for (const char of text(drawing)) { const code = char.codePointAt(0); a = Math.imul(a ^ code, 16777619) >>> 0; b = (Math.imul(b, 33) + code) >>> 0; } return `variant-${a.toString(16).padStart(8, '0')}${b.toString(16).padStart(8, '0')}`; }

/** both sides changed apart from each other: the newer drawing stays on the canvas, the other becomes a variant */
export function merge(a, b) {
  const clock = {}; for (const side of [a, b]) for (const [device, count] of Object.entries(side.clock)) clock[device] = Math.max(clock[device] || 0, count);
  const [first, second] = [a, b].sort((x, y) => !!y.glyph - !!x.glyph || y.savedAt - x.savedAt || (text(x) < text(y) ? -1 : 1));
  const result = { ...first, clock: Object.fromEntries(Object.entries(clock).sort(([x], [y]) => x < y ? -1 : 1)) };
  if (!first.glyph || !second.glyph) return result;
  const own = first.glyph.variants || { saved: [] }, other = second.glyph.variants || { saved: [] }, saved = [...own.saved];
  const known = drawing => saved.some(entry => alike(entry.drawing, drawing)) || alike(first.glyph, drawing);
  const keep = (id, drawing, slot) => {
    if (saved.some(entry => entry.id === id) || known(drawing)) return;
    if (slot == null || saved.some(entry => entry.slot === slot)) { slot = 0; while (saved.some(entry => entry.slot === slot)) slot++; }
    saved.push({ id, slot, drawing });
  };
  for (const { id, slot, drawing } of other.saved) keep(id, drawing, slot);
  if (other.now) keep(other.now.id, other.now.drawing);
  const drawing = drawingOf(second.glyph); if (drawing.layers?.some(layer => layer.node?.children?.length)) keep(nameOf(drawing), drawing);
  if (saved.length || own.now) result.glyph = { ...first.glyph, variants: { ...own, saved: saved.sort((x, y) => x.slot - y.slot) } };
  return result;
}

/** what is right after `theirs` arrived; the very same object as `ours` or `theirs` when nothing had to be merged */
export function reconcile(ours, theirs) {
  if (!ours) return theirs;
  const order = compare(theirs.clock, ours.clock);
  if (order === 'newer') return theirs;
  if (order === 'older') return ours;
  if (order === 'same' && theirs.savedAt === ours.savedAt) return ours;
  return merge(ours, theirs);
}

/**
 * Keeps the files and the library equal. `app` is the bridge: open() gives every file, save(files) writes some, and it
 * calls receive(files) when another device changed some. `library` is the editor's side: edits, toFile, apply, idle, …
 */
export function createAppSync({ app, library }) {
  let device = '', seen = {}, last = Promise.resolve(), retry = null, stopped = false;
  const queue = work => (last = last.then(() => { if (!stopped) return work(); }).catch(error => { library.failed(error); clearTimeout(retry); retry = setTimeout(check, 5000); }));
  const note = files => { for (const { name, clock, savedAt, shipped, properties } of files) seen[name] = { clock, savedAt, ...(shipped ? { shipped } : {}), ...(name === LIBRARY ? { text: text(properties) } : {}) }; return library.remember({ device, seen }); };

  /** the library's state of one name as a file, with the changes it is known to have */
  function ours(name) {
    const was = seen[name], record = library.edits.get(name); if (!was) return null;
    if (name === LIBRARY) return { name, clock: was.clock, savedAt: was.savedAt, properties: library.properties() };
    return { name, clock: was.clock, savedAt: was.savedAt, ...(record?.deleted ? { deleted: true } : record ? library.toFile(record) : { shipped: true }) };
  }
  /** what changed here since the files were written */
  function changed() {
    const files = [], add = (name, savedAt, more = {}) => { const clock = { ...seen[name]?.clock }; clock[device] = (clock[device] || 0) + 1; files.push({ name, clock, savedAt, ...more }); };
    for (const [name, record] of library.edits) if (seen[name]?.savedAt !== record.savedAt || seen[name].shipped) add(name, record.savedAt, record.deleted ? { deleted: true } : library.toFile(record));
    for (const name of Object.keys(seen)) if (name !== LIBRARY && !seen[name].shipped && !library.edits.has(name)) add(name, Date.now(), { shipped: true });
    const properties = library.properties(); if (properties ? seen[LIBRARY]?.text !== text(properties) : seen[LIBRARY] && seen[LIBRARY].text !== 'null') add(LIBRARY, Date.now(), { properties });
    return files;
  }
  async function write() { const files = changed(); if (!files.length) return; await app.save(files); await note(files); library.written(); }
  function check() { if (device) queue(write); }

  async function take(files) {
    await library.idle(); await write();
    const taken = [], back = [];
    // The same icon can come more than once, when iCloud kept two versions of its file.
    const versions = new Map(); for (const file of files) if (file && typeof file.name === 'string' && file.clock && typeof file.clock === 'object' && library.usable(file)) versions.set(file.name, [...(versions.get(file.name) || []), file]);
    for (const [name, all] of versions) {
      const mine = ours(name), result = all.reduce(reconcile, mine);
      if (result !== mine) taken.push(result);
      if (all.length > 1 || result !== all[0] && compare(result.clock, all[0].clock) !== 'same') back.push(result);
    }
    if (taken.length) { await library.apply(taken); await note(taken); }
    if (back.length) await app.save(back);
  }
  return {
    LIBRARY, check,
    async start() {
      const state = await library.recall(); device = state?.device || crypto.randomUUID().slice(0, 8); seen = state?.seen || {};
      app.receive = files => queue(() => take(files)); const files = await app.open(); await app.receive(files);
    },
    /** everything asked for so far is done */
    settled: () => last,
    stop() { stopped = true; clearTimeout(retry); delete app.receive; },
  };
}
