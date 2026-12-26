// Animated icons. `glyph.animation` is { on, seconds, repeat, ease, frames: [id], at }: the drawing on the canvas is keyframe
// `at`, and the others are in the drawing store. Keyframe 1 is the icon wherever it stands still.
import { clone, drawingById, drawingOf, iconOf, keep, keepRead } from './drawing-store.js';
import { between, EASES } from './tween.js';

export const REPEATS = ['loop', 'back', 'once'];
export const MOST_FRAMES = 60; const SECONDS = [0.1, 20];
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
  return { on: animation.on, seconds: animation.seconds, repeat: animation.repeat, ease: animation.ease, at, list };
}
/** the ids of all keyframes; the one on the canvas is stored first if it changed */
function settled(glyph) {
  const { list, at, ...rest } = keyframes(glyph);
  return { ...rest, at, frames: list.map(({ id, drawing }, index) => index === at && !same(drawingById(id), drawing) ? keep(drawing) : id) };
}
const onCanvas = (glyph, animation) => ({ ...iconOf(glyph), ...clone(drawingById(animation.frames[animation.at])), animation });

export function setAnimated(glyph, on) {
  if (!glyph.animation) return on ? { ...glyph, animation: { on: true, seconds: 0.9, repeat: 'loop', ease: 'smooth', at: 0, frames: [keep(frameOf(glyph))] } } : glyph;
  if (on) return { ...glyph, animation: { ...glyph.animation, on: true } };
  if (keyframes(glyph).list.length < 2) { const { animation, ...rest } = glyph; return rest; }
  return onCanvas(glyph, { ...settled(glyph), on: false, at: 0 });
}
export function showFrame(glyph, at) {
  const now = settled(glyph); return at === now.at || !(at in now.frames) ? glyph : onCanvas(glyph, { ...now, at });
}
export function addFrame(glyph, index = keyframes(glyph)?.at) {
  const now = settled(glyph); if (!(index in now.frames) || now.frames.length >= MOST_FRAMES) return glyph;
  const frames = now.frames.toSpliced(index + 1, 0, now.frames[index]); return onCanvas(glyph, { ...now, at: index + 1, frames });
}
export function removeFrame(glyph, index = keyframes(glyph)?.at) {
  const now = settled(glyph); if (!(index in now.frames) || now.frames.length < 2) return glyph;
  const frames = now.frames.toSpliced(index, 1), at = now.at - +(index < now.at); return index === now.at ? onCanvas(glyph, { ...now, frames, at: Math.min(at, frames.length - 1) }) : { ...glyph, animation: { ...now, frames, at } };
}
export function moveFrame(glyph, from, to) {
  const now = settled(glyph), order = now.frames.map((id, index) => index); if (from === to || !(from in order) || !(to in order)) return glyph;
  order.splice(to, 0, ...order.splice(from, 1)); return { ...glyph, animation: { ...now, at: order.indexOf(now.at), frames: order.map(index => now.frames[index]) } };
}
export const setTiming = (glyph, { seconds = glyph.animation.seconds, repeat = glyph.animation.repeat, ease = glyph.animation.ease }) => ({ ...glyph, animation: { ...glyph.animation, seconds: within(seconds), repeat, ease } });

/** the shapes that are in both of two drawings of a layer: by name, and by place where neither has the name of the other */
function pairs(a, b) {
  if (!a || !b) return []; const from = a.children || [], to = b.children || [], named = (all, { name }) => name ? all.filter(node => node.name === name) : [];
  const partner = (node, i) => { const there = named(to, node); if (there.length === 1 && named(from, node).length === 1) return there[0]; return from.length === to.length && (node.name === to[i].name || !there.length && !named(from, to[i]).length) ? to[i] : null; };
  return [[a, b], ...from.flatMap((node, i) => pairs(node, partner(node, i)))];
}
/** Pulses run through the whole loop, so a layer has those of the drawing on the canvas in every keyframe; the same glyph when it has them already */
export function samePulses(glyph) {
  const { animation } = glyph; if (!(animation?.frames.length > 1)) return glyph;
  const made = new Map(), frames = animation.frames.map((id, index) => {
    const drawing = index === animation.at ? null : drawingById(id); if (!drawing) return id; if (made.has(id)) return made.get(id); let copy = null;
    for (const layer of glyph.layers) {
      const at = drawing.layers.findIndex(other => other.id === layer.id); if (at < 0 || pairs(layer.node, drawing.layers[at].node).every(([node, other]) => same(node.pulses, other.pulses))) continue;
      copy ||= clone(drawing); for (const [node, own] of pairs(layer.node, copy.layers[at].node)) if (node.pulses) own.pulses = clone(node.pulses); else delete own.pulses;
    }
    made.set(id, copy ? keep(copy) : id); return made.get(id);
  });
  return frames.every((id, index) => id === animation.frames[index]) ? glyph : { ...glyph, animation: { ...animation, frames } };
}

/** the icon as it stands still */
export function still(glyph) {
  if (!glyph.animation?.at) return glyph;
  const [first] = keyframes(glyph).list; return { ...iconOf(glyph), ...first.drawing };
}
/** the keyframes in the order they play: on to the first again, back the way they came, or once */
const course = (count, repeat) => { const all = Array.from({ length: count }, (_, index) => index); return repeat === 'loop' ? [...all, 0] : repeat === 'back' ? [...all, ...all.slice(0, -1).reverse()] : all; };
/** the icon at `progress` (0 to 1) through its animation; with `steps`, it goes from keyframe to keyframe */
export function inbetween(glyph, progress, { steps = false } = {}) {
  const { list, repeat, ease } = keyframes(glyph), order = course(list.length, repeat), place = Math.min(Math.max(progress, 0), 1) * (order.length - 1);
  const index = Math.floor(place + 1e-9), t = Math.max(0, place - index), a = list[order[index]].drawing, b = list[order[index + 1]]?.drawing;
  return { ...iconOf(glyph), ...(steps || !t || !b ? a : between(a, b, EASES[ease](t)).drawing) };
}
/** for each keyframe: does a part switch, instead of move, on the way to the next one */
export function switches(glyph) {
  const { list, repeat } = keyframes(glyph);
  return list.map(({ drawing }, index) => index === list.length - 1 && repeat !== 'loop' ? false : !between(drawing, list[(index + 1) % list.length].drawing, .5).all);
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
  if (!input || typeof input !== 'object' || !Array.isArray(input.frames) || !input.frames.length || input.frames.length > MOST_FRAMES) fail();
  const checked = drawing => frameOf(check({ ...drawing, name: glyph.name, variants: undefined, animation: undefined }));
  const shown = Number.isInteger(input.at) && input.at in input.frames ? input.at : 0, frames = []; let at = 0;
  input.frames.forEach((entry, index) => {
    const { id, drawing } = typeof entry === 'string' ? { id: entry } : entry || {}; if (id != null && (typeof id !== 'string' || id.length > 128)) fail();
    if (index === shown) { at = frames.length; frames.push(drawingById(id) ? id : keep(frameOf(glyph))); return; }
    if (drawing == null) { if (drawingById(id)) frames.push(id); return; }
    let read; try { read = checked(drawing); } catch (error) { fail(error.message); }
    frames.push(keepRead(id, read, checked));
  });
  return { on: input.on !== false, seconds: Number.isFinite(input.seconds) ? within(input.seconds) : 0.9, repeat: REPEATS.includes(input.repeat) ? input.repeat : 'loop', ease: Object.hasOwn(EASES, input.ease) ? input.ease : 'smooth', at, frames };
}
