/** Whole objects of a layer: what a tap picks and what Solid and thickness act on. */

const mirrored = symmetry => !!symmetry && (!!symmetry.mirror || (symmetry.rotate || 1) > 1);

/** true when the layer only lists its items, so each item is an object of its own; any other layer is one object */
export function listsItems(layer) {
  const node = layer?.node;
  return !!node?.children && (node.op || 'union') === 'union' && !node.component && !node.fusion && !mirrored(node.symmetry);
}
export const itemsOf = layer => listsItems(layer) ? layer.node.children : layer?.node ? [layer.node] : [];
export const objectPath = (layer, path) => listsItems(layer) ? path.slice(0, 1) : [];

/** The layer that holds just these items of `layer`: itself when they are all it has, otherwise a new one below it. */
export function ownLayer(glyph, layer, items) {
  if (!listsItems(layer) || items.length === layer.node.children.length) return layer;
  const { node, name, ...style } = layer, ids = new Set(glyph.layers.map(other => other.id));
  let copy = 2; while (ids.has(`${layer.id}-${copy}`)) copy++;
  const own = { ...structuredClone(style), id: `${layer.id}-${copy}`, name: items[0].name || `${name || 'Layer'} ${copy}`, node: { ...structuredClone({ ...node, children: [] }), children: items } };
  node.children = node.children.filter(child => !items.includes(child));
  glyph.layers.splice(glyph.layers.indexOf(layer), 0, own);
  return own;
}

/** where a node of the icon is now, as {l, p}, or null */
export function locate(glyph, target) {
  const walk = (node, path) => {
    if (node === target) return path;
    for (const [i, child] of (node?.children || []).entries()) { const found = walk(child, [...path, i]); if (found) return found; }
    return null;
  };
  for (const [l, layer] of glyph.layers.entries()) { const p = walk(layer.node, []); if (p) return { l, p }; }
  return null;
}
