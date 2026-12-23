/** Whole objects of a layer: what a tap picks and what Solid and thickness act on. */

const mirrored = symmetry => !!symmetry && (!!symmetry.mirror || (symmetry.rotate || 1) > 1);

/** true when the layer only lists its items, so each item is an object of its own; any other layer is one object */
export function listsItems(layer) {
  const node = layer?.node;
  return !!node?.children && (node.op || 'union') === 'union' && !node.component && !node.fusion && !mirrored(node.symmetry);
}
export const itemsOf = layer => listsItems(layer) ? layer.node.children : layer?.node ? [layer.node] : [];
export const objectPath = (layer, path) => listsItems(layer) ? path.slice(0, 1) : [];

/**
 * The layers that hold just these items of `layer`: itself when they are all it has. Otherwise the layer is divided where
 * chosen and other items meet, so that everything stays above and below what it was; `layer` keeps the first other items.
 */
export function ownLayers(glyph, layer, items) {
  if (!listsItems(layer) || items.length === layer.node.children.length) return [layer];
  const runs = [];
  for (const child of layer.node.children) { const chosen = items.includes(child); if (runs.at(-1)?.chosen === chosen) runs.at(-1).children.push(child); else runs.push({ chosen, children: [child] }); }
  const { node, name, ...style } = layer, ids = new Set(glyph.layers.map(other => other.id)), kept = runs.find(run => !run.chosen);
  let copy = 2;
  for (const run of runs) {
    if (run === kept) { run.layer = layer; continue; }
    while (ids.has(`${layer.id}-${copy}`)) copy++;
    ids.add(`${layer.id}-${copy}`);
    run.layer = { ...structuredClone(style), id: `${layer.id}-${copy}`, name: run.children[0].name || `${name || 'Layer'} ${copy}`, node: { ...structuredClone({ ...node, children: [] }), children: run.children } };
  }
  node.children = kept.children;
  glyph.layers.splice(glyph.layers.indexOf(layer), 1, ...runs.map(run => run.layer));
  return runs.filter(run => run.chosen).map(run => run.layer);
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
