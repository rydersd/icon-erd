import paper from 'paper';
import { createGlyphCore } from './glyph-core.js';
import { traceCenterlines } from './auto-centerline.js';
import { colorParts } from './layer-colors.js';
import { itemsOf, listsItems, pinOrigin } from './layer-objects.js';

const clone = value => structuredClone(value);
if (!paper.project) new paper.Project();
const core = createGlyphCore(paper);
const nodeD = path => {
  const paths = path.children ? path.children : [path];
  return paths.map(one => {
    if (!one.segments.length) return '';
    let d = `M${one.segments[0].point.x} ${one.segments[0].point.y}`;
    const count = one.closed ? one.segments.length : one.segments.length - 1;
    for (let i = 0; i < count; i++) { const a = one.segments[i], b = one.segments[(i + 1) % one.segments.length]; d += a.handleOut.isZero() && b.handleIn.isZero() ? `L${b.point.x} ${b.point.y}` : `C${a.point.x + a.handleOut.x} ${a.point.y + a.handleOut.y} ${b.point.x + b.handleIn.x} ${b.point.y + b.handleIn.y} ${b.point.x} ${b.point.y}`; }
    return d + (one.closed ? 'Z' : '');
  }).join('');
};
const pen = path => ({ shape: 'pen', closed: path.closed, pts: path.segments.map(({ point, handleIn, handleOut }) => ({ x: point.x, y: point.y, ...(handleIn.isZero() ? {} : { in: [handleIn.x, handleIn.y] }), ...(handleOut.isZero() ? {} : { out: [handleOut.x, handleOut.y] }) })) });
const parts = d => {
  const compound = new paper.CompoundPath({ pathData: d, fillRule: 'evenodd', insert: false });
  try {
    const paths = compound.children.slice(), holders = path => paths.filter(other => other !== path && Math.abs(other.area) > Math.abs(path.area) && other.contains(path.getPointAt(0))), depth = new Map(paths.map(path => [path, holders(path).length]));
    return paths.filter(path => depth.get(path) % 2 === 0).map(outer => [outer, ...paths.filter(path => depth.get(path) === depth.get(outer) + 1 && holders(path).includes(outer))].map(path => path.clone({ insert: false })));
  } finally { compound.remove(); }
};
const nameItems = layers => { let count = 0; const used = new Set(); const name = node => { let next = node.name || `Part ${++count}`; while (used.has(next)) next = `Part ${++count}`; used.add(next); node.name = next; for (const child of node.children || []) name(child); }; for (const layer of layers) for (const child of layer.node?.children || [layer.node]) if (child) name(child); };
const layerLike = (layer, id, node, paint = layer.paint) => ({ ...clone(layer), id: id(), paint, node });

/** a line drawn in the color the area had */
function inLineColor(layer, source) {
  const { fill } = colorParts({ ...source, paint: 'fill' }); for (const key of ['color', 'colorToken', 'fillColor', 'fillToken', 'strokeColor', 'strokeToken', 'fillGradient']) delete layer[key];
  if (fill.color) layer.color = fill.color; if (fill.token) layer.colorToken = fill.token;
}
/** Rebuild an original reference as editable lines where its outline proves it was a stroke. */
export function layersFromOriginal(reference, newId) {
  const made = [], resolved = core.resolve({ ...clone(reference), layers: reference?.layers || [] }, { skipFusion: true }); let lines = 0, solids = 0;
  for (let i = 0; i < (reference?.layers || []).length; i++) {
    const source = reference.layers[i], label = source.name || 'Original', result = resolved[i];
    if ((source.paint || 'stroke') === 'stroke') { made.push(layerLike({ ...source, name: label }, newId, clone(source.node))); continue; }
    const lineNodes = [], solidNodes = []; let refused = true;
    const sourceD = source.node?.op === 'compound' ? source.node.children.map(node => core.resolve({ layers: [{ ...clone(source), node }] }, { skipFusion: true })[0]?.d || '').join('') : result?.d || '';
    for (const area of parts(sourceD)) {
      const d = area.map(nodeD).join(''), traced = traceCenterlines(d);
      if (traced) { refused = false; lines++; const paths = traced.paths.map(path => ({ shape: 'pen', closed: path.closed, pts: path.pts })); lineNodes.push(paths.length === 1 ? paths[0] : { op: 'union', children: paths }); }
      else { solids++; solidNodes.push(area.length === 1 ? pen(area[0]) : { op: 'compound', children: area.map(pen) }); }
    }
    if (refused && ['subtract', 'intersect'].includes(source.node?.op)) { made.push(layerLike({ ...source, name: label }, newId, clone(source.node))); continue; }
    if (solidNodes.length) made.push(layerLike({ ...source, name: label }, newId, { op: 'union', children: solidNodes }, 'fill'));
    if (lineNodes.length) made.push(layerLike({ ...source, name: solidNodes.length ? `${label} lines` : label }, newId, { op: 'union', children: lineNodes }, 'stroke'));
    if (lineNodes.length) inLineColor(made.at(-1), source);
  }
  nameItems(made); return { layers: made, lines, solids };
}

const pinned = node => { const next = clone(node); pinOrigin(next, core.turnBounds); return next; };
/** a shape deep in a group, inside groups that only place it where it is seen */
function placed(item, path) {
  const line = [item]; for (const index of path) line.push(line.at(-1).children[index]);
  let node = clone(line.pop());
  for (const parent of line.reverse()) { const { transform, symmetry, symmetryStage, array, name, pulses, stack } = pinned(parent); node = { op: 'union', name, ...(stack ? { stack } : {}), ...(transform ? { transform } : {}), ...(symmetry ? { symmetry } : {}), ...(symmetryStage ? { symmetryStage } : {}), ...(array ? { array } : {}), ...(pulses ? { pulses } : {}), children: [node] }; }
  return node;
}
const plain = node => { delete node.unmirrored; delete node.keepsOut; delete node.mirrored; return node; };
/** the shape with the mirror or turns of its icon as its own, so that it looks the same in another icon */
function withMirror(node, item, layer, { symmetry }) {
  if (!symmetry || symmetry.off || layer.symmetry === false || core.leftAlone(item, symmetry) || !(symmetry.mirror || (symmetry.rotate || 1) > 1)) return plain(node);
  const { only, oneSided, ...own } = clone(symmetry); own.axis = core.axisOf(symmetry); if (core.oneSide(symmetry)) own.half = true;
  plain(node); if (!node.symmetry && !node.transform && !node.array && !node.pulses && !node.component) return { ...node, symmetry: own };
  return { op: 'union', ...(node.name ? { name: node.name } : {}), children: [node], symmetry: own };
}
/** Draw half cuts a layer as a whole, to the side that holds most of it, so its shapes get one mirror together. */
function half(chosen, layer, glyph, copy) {
  const mirrored = layer.symmetry === false ? [] : chosen.filter(({ item }) => !core.leftAlone(item, glyph.symmetry)); if (mirrored.length < 2) return chosen.map(one => withMirror(copy(one), one.item, layer, glyph));
  const together = { op: 'union', ...(layer.name ? { name: layer.name } : {}), children: mirrored.map(one => plain(copy(one))) };
  return [withMirror(together, mirrored[0].item, layer, glyph), ...chosen.filter(one => !mirrored.includes(one)).map(one => plain(copy(one)))];
}
/** Whole layers, or the selected shapes in layers of their own that look like the ones they came from. */
export function copiedLayers(glyph, selections = null) {
  const picked = new Map(); for (const { l, p } of selections || glyph.layers.map((_, l) => ({ l, p: null }))) { if (!picked.has(l)) picked.set(l, []); picked.get(l).push(p); }
  const layers = glyph.layers.flatMap((layer, l) => {
    const paths = picked.get(l); if (!paths || !layer.node) return [];
    const list = listsItems(layer), items = itemsOf(layer), whole = paths.some(p => p === null || list && !p.length), has = (path, other) => other.length < path.length && other.every((index, i) => path[i] === index);
    const chosen = whole ? items.map(item => ({ item, path: [] })) : paths.filter(path => !paths.some(other => has(path, other))).sort((a, b) => { const i = a.findIndex((index, n) => index !== b[n]); return i < 0 ? 0 : a[i] - b[i]; }).map(path => list ? { item: items[path[0]], path: path.slice(1) } : { item: layer.node, path });
    const { symmetry, ...rest } = clone({ ...layer, node: null }), holder = list ? pinned(layer.node) : { op: 'union' }, { transform } = holder, inside = core.hasTransform(transform) && !!glyph.symmetry && layer.symmetry !== false; if (inside) delete holder.transform; // the mirror of the icon works on the layer after it was turned
    const copy = ({ item, path }) => { const node = placed(item, path); return inside ? { op: 'union', ...(node.name ? { name: node.name } : {}), transform: clone(transform), children: [plain(node)] } : node; };
    const halved = !!glyph.symmetry?.half && !!glyph.symmetry.mirror, children = halved ? half(chosen, layer, glyph, copy) : chosen.map(one => withMirror(copy(one), one.item, layer, glyph));
    return children.length ? [{ ...rest, node: { ...holder, children } }] : [];
  });
  return { layers };
}
/** The glyph with the copied layers on top. A mirror of its own does not take hold of them. */
export function pastedLayers(glyph, copied, newId) {
  const groups = new Map(), layers = (copied?.layers || []).map(layer => {
    const next = { ...clone(layer), id: newId() }; if (next.group) { if (!groups.has(next.group.id)) groups.set(next.group.id, newId()); next.group.id = groups.get(next.group.id); }
    if (glyph.symmetry) for (const item of itemsOf(next)) { item.unmirrored = true; item.keepsOut = true; }
    return next;
  });
  return { ...glyph, layers: [...glyph.layers, ...layers] };
}
