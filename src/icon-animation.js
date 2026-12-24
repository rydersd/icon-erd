// Animated icons. `glyph.animation` is { on, seconds, repeat, frames: [id], at }: the drawing on the canvas is keyframe
// `at`, and the others are in the drawing store. Keyframe 1 is the icon wherever it stands still.
import { clone, drawingById, drawingOf, iconOf, keep, keepRead } from './drawing-store.js';
import { between } from './tween.js';

const MOST = 60, SECONDS = [0.1, 20];
const frameOf = glyph => { const { animation, ...drawing } = drawingOf(glyph); return drawing; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const within = seconds => Math.round(Math.min(SECONDS[1], Math.max(SECONDS[0], seconds)) * 100) / 100;

/** the keyframes with their drawings, and which one is on the canvas */
export function keyframes(glyph) {
  const { animation } = glyph; if (!animation) return null;
  const list = []; let at = 0;
  animation.frames.forEach((id, index) => {
    const here = index === animation.at, drawing = here ? frameOf(glyph) : drawingById(id); if (here) at = list.length;
    if (drawing) list.push({ id, drawing });
  });
  return { on: animation.on, seconds: animation.seconds, repeat: animation.repeat, at, list };
}
/** the ids of all keyframes; the one on the canvas is stored first if it changed */
function settled(glyph) {
  const { list, at, ...rest } = keyframes(glyph);
  return { ...rest, at, frames: list.map(({ id, drawing }, index) => index === at && !same(drawingById(id), drawing) ? keep(drawing) : id) };
}
const onCanvas = (glyph, animation) => ({ ...iconOf(glyph), ...clone(drawingById(animation.frames[animation.at])), animation });

export function setAnimated(glyph, on) {
  if (!glyph.animation) return on ? { ...glyph, animation: { on: true, seconds: 0.9, repeat: true, at: 0, frames: [keep(frameOf(glyph))] } } : glyph;
  if (on) return { ...glyph, animation: { ...glyph.animation, on: true } };
  if (keyframes(glyph).list.length < 2) { const { animation, ...rest } = glyph; return rest; }
  return onCanvas(glyph, { ...settled(glyph), on: false, at: 0 });
}
export function showFrame(glyph, at) {
  const now = settled(glyph); return at === now.at || !(at in now.frames) ? glyph : onCanvas(glyph, { ...now, at });
}
export function addFrame(glyph) {
  const now = settled(glyph); if (now.frames.length >= MOST) return glyph;
  return { ...glyph, animation: { ...now, at: now.at + 1, frames: now.frames.toSpliced(now.at + 1, 0, now.frames[now.at]) } };
}
export function removeFrame(glyph) {
  const now = settled(glyph); if (now.frames.length < 2) return glyph;
  const frames = now.frames.toSpliced(now.at, 1); return onCanvas(glyph, { ...now, frames, at: Math.min(now.at, frames.length - 1) });
}
export function moveFrame(glyph, from, to) {
  const now = settled(glyph), order = now.frames.map((id, index) => index); if (from === to || !(from in order) || !(to in order)) return glyph;
  order.splice(to, 0, ...order.splice(from, 1)); return { ...glyph, animation: { ...now, at: order.indexOf(now.at), frames: order.map(index => now.frames[index]) } };
}
export const setTiming = (glyph, { seconds = glyph.animation.seconds, repeat = glyph.animation.repeat }) => ({ ...glyph, animation: { ...glyph.animation, seconds: within(seconds), repeat } });

/** the icon as it stands still */
export function still(glyph) {
  if (!glyph.animation?.at) return glyph;
  const [first] = keyframes(glyph).list; return { ...iconOf(glyph), ...first.drawing };
}
/** the icon at `progress` (0 to 1) through its animation; with `steps`, it goes from keyframe to keyframe */
export function inbetween(glyph, progress, { steps = false } = {}) {
  const { list, repeat } = keyframes(glyph), parts = repeat ? list.length : Math.max(1, list.length - 1), place = Math.min(Math.max(progress, 0), 1) * parts;
  let index = Math.floor(place + 1e-9), t = Math.max(0, place - index); if (repeat) index %= list.length; else if (index >= list.length - 1) { index = list.length - 1; t = 0; }
  const a = list[index].drawing, b = list[(index + 1) % list.length].drawing;
  return { ...iconOf(glyph), ...(steps || !t ? a : between(a, b, t).drawing) };
}
/** for each keyframe: does a part switch, instead of move, on the way to the next one */
export function switches(glyph) {
  const { list, repeat } = keyframes(glyph);
  return list.map(({ drawing }, index) => index === list.length - 1 && !repeat ? false : !between(drawing, list[(index + 1) % list.length].drawing, .5).all);
}

/** the drawing without the keyframe that is on view, to compare or to save it */
export function wholeDrawing(glyph) {
  if (!glyph.animation) return drawingOf(glyph);
  return drawingOf(onCanvas(glyph, { ...settled(glyph), at: 0 }));
}
export function sameDrawing(a, b) {
  const whole = glyph => { const all = keyframes(glyph); return all ? { ...all, at: 0, list: all.list.map(({ drawing }) => drawing) } : frameOf(glyph); };
  return same(whole(a), whole(b));
}

/** for a file: keyframe 1 is the drawing, and the others are written out */
export function withKeyframes(drawing) {
  if (!drawing.animation) return drawing;
  const { list, at, ...rest } = keyframes(drawing), { animation, ...first } = { ...iconOf(drawing), ...list[0].drawing };
  return { ...first, animation: { ...rest, at: 0, frames: list.map((frame, index) => index ? { id: frame.id, drawing: frame.drawing } : { id: frame.id }) } };
}
/** from a file or a journal: `check` validates each drawing; `glyph` itself is checked already */
export function readAnimation(glyph, check) {
  const input = glyph.animation, fail = detail => { throw new Error(`${glyph.name}: invalid keyframes${detail ? ` (${detail})` : ''}`); };
  if (!input || typeof input !== 'object' || !Array.isArray(input.frames) || !input.frames.length || input.frames.length > MOST) fail();
  const checked = drawing => frameOf(check({ ...drawing, name: glyph.name, variants: undefined, animation: undefined }));
  const shown = Number.isInteger(input.at) && input.at in input.frames ? input.at : 0, frames = []; let at = 0;
  input.frames.forEach((entry, index) => {
    const { id, drawing } = typeof entry === 'string' ? { id: entry } : entry || {}; if (id != null && (typeof id !== 'string' || id.length > 128)) fail();
    if (index === shown) { at = frames.length; frames.push(drawingById(id) ? id : keep(frameOf(glyph))); return; }
    if (drawing == null) { if (drawingById(id)) frames.push(id); return; }
    let read; try { read = checked(drawing); } catch (error) { fail(error.message); }
    frames.push(keepRead(id, read, checked));
  });
  return { on: input.on !== false, seconds: Number.isFinite(input.seconds) ? within(input.seconds) : 0.9, repeat: input.repeat !== false, at, frames };
}
