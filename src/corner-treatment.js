/**
 * How corners and line ends look. The icon has one setting: `corner: { style, size, all: true }` and `ends`. A point can be an
 * exception: `corner: { style, size }` on an anchor, or `end` on the end of a line. The recipe keeps the sharp anchors, so a
 * corner can be changed or taken back at any time.
 *
 * Older drawings have `corner` without `all`: it is for the anchors listed in `roundingAnchors` only, and every other corner
 * follows the library. They keep their look until a corner is changed; see cornersLikeBefore.
 */
import { sharpAnchors } from './anchor-rounding.js';
import { layerStyleGlyph } from './stroke-weight.js';

export const CORNER_STYLES = ['round', 'chamfer', 'sharp'];
export const LINE_ENDS = ['butt', 'square', 'round'];
const FIRST = { style: 'round', size: 1.5 };
const libraryRounding = (glyph, layer) => Math.max(0, +(layer?.rounding ?? glyph.setStyle?.rounding) || 0);

/** how much of a corner is taken away */
export const cutBack = corner => corner.style === 'sharp' ? 0 : corner.size;
/** how the outer edge of a line meets itself there */
export const joinOf = corner => corner.style === 'sharp' ? 'miter' : corner.style === 'round' ? 'round' : corner.size > 0 ? 'miter' : 'bevel';
/** how tagged corners of a layer in an older drawing are drawn */
export const cornerOf = (glyph, layer) => ({ style: glyph.corner?.style || 'round', size: glyph.corner?.size ?? libraryRounding(glyph, layer) });

const pens = (node, visit) => { if (!node) return; if (node.shape) visit(node); (node.children || []).forEach(child => pens(child, visit)); };
const isEnd = (node, i) => node.shape === 'pen' && !node.closed && (i === 0 || i === node.pts.length - 1);
const alike = (a, b) => a.style === b.style && cutBack(a) === cutBack(b);

/** the look of the whole icon */
export const iconCorner = glyph => glyph.corner?.all ? { style: glyph.corner.style, size: glyph.corner.size } : { style: 'round', size: glyph.corner?.size ?? libraryRounding(glyph) };
export const iconEnds = glyph => glyph.ends || glyph.strokeCap || 'round';
/** the look of one anchor, and whether it is an exception */
export function cornerLook(glyph, node, i) {
  const point = node.pts[i]; if (point.corner) return { ...point.corner, own: true }; if (point.r > 0) return { style: 'round', size: point.r, own: true };
  return { ...iconCorner(glyph), own: false };
}
export const endLook = (glyph, node, i) => ({ end: node.pts[i].end || iconEnds(glyph), own: !!node.pts[i].end });

/** every exception that shows: { layer, node, index, kind } */
export function exceptionsOf(glyph, core) {
  const out = []; for (const layer of glyph.layers) pens(layer.node, node => {
    if (node.shape !== 'pen' || node.hidden || !node.pts.some(point => point.corner || point.end || point.r > 0)) return; const sharp = sharpAnchors(node, core);
    node.pts.forEach((point, index) => { if ((point.corner || point.r > 0) && sharp.includes(index)) out.push({ layer, node, index, kind: 'corner' }); else if (point.end && isEnd(node, index)) out.push({ layer, node, index, kind: 'end' }); });
  });
  return out;
}

/** Turns the tags of an older drawing into the icon's setting and its exceptions. Nothing looks different. */
export function cornersLikeBefore(glyph, core) {
  if (glyph.corner?.all) return;
  const looks = [], followers = [];
  for (const layer of glyph.layers) {
    const join = core.strokeStyle(layerStyleGlyph(glyph, layer)).join, size = libraryRounding(glyph, layer), tagged = cornerOf(glyph, layer);
    const plain = size > 0 ? { style: 'round', size } : { style: { miter: 'sharp', bevel: 'chamfer' }[join] || 'round', size: 0 }, sharp = { ...plain, ...(size > 0 ? { size: 0 } : {}) };
    pens(layer.node, node => {
      if (node.shape !== 'pen') { if (!['circle', 'ellipse', 'line', 'arc'].includes(node.shape)) followers.push(plain); return; }
      const tags = node.roundingAnchors; for (const index of sharpAnchors(node, core)) looks.push({ node, index, look: !Array.isArray(tags) ? plain : !tags.includes(index) ? sharp : tagged.size > 0 ? tagged : plain });
    });
  }
  const count = look => looks.filter(other => alike(other.look, look)).length;
  const most = followers[0] || looks.map(({ look }) => look).reduce((best, look) => !best || count(look) > count(best) ? look : best, null) || iconCorner(glyph);
  for (const { node, index, look } of looks) if (!alike(look, most) && !(node.pts[index].r > 0)) node.pts[index].corner = { ...look };
  for (const layer of glyph.layers) pens(layer.node, node => { delete node.roundingAnchors; });
  glyph.corner = { style: most.style, size: most.size, all: true };
}

/** a style without a size yet starts with the first one */
const changed = (corner, change) => { const next = { style: corner.style, size: corner.size, ...change }; if (change.style && change.style !== 'sharp' && change.size == null && !(next.size > 0)) next.size = FIRST.size; return next; };
export function setIconCorner(glyph, core, change) { cornersLikeBefore(glyph, core); glyph.corner = { ...changed(glyph.corner, change), all: true }; }
/** ends that a layer or a shape had of its own stay as they are, as exceptions */
export function setIconEnds(glyph, ends) {
  for (const layer of glyph.layers) {
    pens(layer.node, node => { const own = layer.strokeCap || node.cap; if (!own || node.shape !== 'pen' || node.closed) return; for (const i of [0, node.pts.length - 1]) node.pts[i].end ||= own; delete node.cap; });
    delete layer.strokeCap;
  }
  glyph.ends = ends;
}
/** makes anchors exceptions; `targets` are { node, index } */
export function setOwn(glyph, core, targets, { end, ...change }) {
  if (Object.keys(change).length) cornersLikeBefore(glyph, core);
  for (const { node, index } of targets) {
    if (isEnd(node, index)) { if (end) node.pts[index].end = end; continue; }
    if (!Object.keys(change).length) continue; const { style, size } = cornerLook(glyph, node, index); delete node.pts[index].r; node.pts[index].corner = changed({ style, size }, change);
  }
}
/** makes these anchors, or all, look like the rest of the icon again */
export function clearOwn(glyph, core, targets) {
  cornersLikeBefore(glyph, core);
  for (const { node, index } of targets || exceptionsOf(glyph, core)) for (const key of ['corner', 'end', 'r']) delete node.pts[index][key];
}

/** what a point carries besides its place and handles, for tools that build new points from a path */
export function carryLooks(from, to, close = 1e-3) {
  for (const point of to) { const same = from.find(p => (p.corner || p.end || p.r > 0) && Math.hypot(p.x - point.x, p.y - point.y) < close); if (same) for (const key of ['corner', 'end', 'r']) if (same[key]) point[key] = structuredClone(same[key]); }
  return to;
}
