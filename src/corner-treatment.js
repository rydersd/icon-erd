/**
 * Tagged corners. `roundingAnchors` on a path lists the anchors that are corners; `corner: { style, size }` on the icon says
 * how they are drawn. Without it they follow the library's rounding, as does every path without tags. The recipe keeps the
 * sharp anchors, so a corner can be changed or taken back at any time.
 */
export const CORNER_STYLES = ['round', 'chamfer'];
const FIRST = { style: 'round', size: 1.5 };
const libraryRounding = (glyph, layer) => Math.max(0, +(layer?.rounding ?? glyph.setStyle?.rounding) || 0);

/** how tagged corners of a layer are drawn */
export const cornerOf = (glyph, layer) => ({ style: glyph.corner?.style || 'round', size: glyph.corner?.size ?? libraryRounding(glyph, layer) });
const isTagged = (node, index, follows) => Array.isArray(node.roundingAnchors) ? node.roundingAnchors.includes(index) : follows;

/** `targets` are `{ node, indices }`, with `all` the sharp anchors of the path when `indices` are only some of them */
export function cornerState(glyph, layer, targets) {
  const { style, size } = cornerOf(glyph, layer), follows = libraryRounding(glyph, layer) > 0;
  const tags = targets.flatMap(({ node, indices }) => indices.map(index => size > 0 && isTagged(node, index, follows)));
  return { on: tags.length > 0 && tags.every(Boolean), some: tags.some(Boolean), style, size };
}
export function toggleCorners(glyph, layer, targets, tag = !cornerState(glyph, layer, targets).on) {
  const follows = libraryRounding(glyph, layer) > 0;
  if (tag && !(cornerOf(glyph, layer).size > 0)) glyph.corner = { ...FIRST, ...glyph.corner, size: FIRST.size };
  for (const { node, indices, all = indices } of targets) {
    const before = Array.isArray(node.roundingAnchors) ? node.roundingAnchors : follows ? all : [];
    const after = tag ? [...new Set([...before, ...indices])] : before.filter(index => !indices.includes(index));
    node.roundingAnchors = after.sort((a, b) => a - b);
    if (!after.length && !follows) delete node.roundingAnchors;
  }
}
