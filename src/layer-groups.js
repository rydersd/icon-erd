/**
 * Layer groups of the draw layout. A plain group is only a mark on whole layers, `group: { id, name }`, so nothing about how
 * they are drawn changes. Turning Boolean on makes them one layer whose shapes work on each other; every shape keeps the
 * style and operation it had (`ownStyle`, `combine`), so turning it off gives the same layers back.
 */
import { operationOf } from './boolean-ops.js';
import { itemsOf, listsItems, locate, ownLayers, pinOrigin } from './layer-objects.js';

const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const styleOf = ({ id, name, node, visible, group, combine, ...style }) => style;
const newId = (used, stem) => { let id = stem, n = 2; while (used.has(id)) id = `${stem}-${n++}`; used.add(id); return id; };
const layerIds = glyph => new Set(glyph.layers.map(layer => layer.id));
/** shapes that work on each other; a compound path, a shared form and a group with an effect of its own stay one object */
export const isOperandGroup = node => !!node?.children?.length && node.op !== 'compound' && !node.component && !node.fusion;

/** names the editor gives by itself; a layer named by a person says more than its only shape's "Pen path 1" */
const GIVEN = /^(Layer|Rectangle|Polyline|Pen path|Path|Compound path|Circle|Triangle|Ellipse|Line|Polygon|Arc|\w+ group) \d+$/;
/** the rows of the Layers panel, bottom to top as they are stored; `list` is where a row can be moved */
export function layerRows(glyph) {
  const rows = [], groups = new Map();
  const nodeRow = (l, p, node, extra) => {
    const row = { l, p, node, name: node.name || glyph.layers[l].name || 'Shape', hidden: !!node.hidden, ...extra };
    if (isOperandGroup(node)) { row.boolean = true; row.rows = node.children.map((child, i) => nodeRow(l, [...p, i], child, { list: node, operation: operationOf(node, i) || 'base' })); }
    return row;
  };
  for (const [l, layer] of glyph.layers.entries()) {
    const list = layer.group?.id ?? null, lists = listsItems(layer);
    const own = itemsOf(layer).map((node, i) => {
      const row = nodeRow(l, lists ? [i] : [], node, { list });
      if (itemsOf(layer).length === 1 && layer.name && GIVEN.test(row.name) && !GIVEN.test(layer.name)) row.name = layer.name;
      row.hidden ||= layer.visible === false; return row;
    });
    if (list === null) { rows.push(...own); continue; }
    if (!groups.has(list)) { const group = { id: list, name: layer.group.name || 'Group', boolean: false, list: null, rows: [] }; groups.set(list, group); rows.push(group); }
    groups.get(list).rows.push(...own);
  }
  for (const group of groups.values()) group.hidden = group.rows.every(row => row.hidden);
  return rows;
}
export const leafRows = row => row.id ? row.rows : [row];

/** marks these objects as one group, directly above each other where the topmost one was; returns its id, or null for fewer than two */
export function groupObjects(glyph, nodes, boundsOf) {
  const chosen = new Set(nodes); let found = 0; const layers = [];
  for (const layer of glyph.layers.slice()) {
    const items = itemsOf(layer).filter(item => chosen.has(item)); if (!items.length) continue;
    found += items.length; layers.push(...(items.length === itemsOf(layer).length ? [layer] : ownLayers(glyph, layer, items, boundsOf)));
  }
  if (found < 2) return null;
  const ids = new Set(glyph.layers.map(layer => layer.group?.id)), id = newId(ids, 'group'), top = glyph.layers.indexOf(layers.at(-1)), above = glyph.layers.slice(top + 1);
  const names = new Set(glyph.layers.map(layer => layer.group?.name)); let name = 'Group', n = 2; while (names.has(name)) name = `Group ${n++}`;
  const rest = glyph.layers.slice(0, top + 1).filter(layer => !layers.includes(layer));
  // The topmost layer may have been inside another group; the new group goes above all of that one.
  while (above.length && rest.at(-1)?.group && above[0].group?.id === rest.at(-1).group.id) rest.push(above.shift());
  for (const layer of layers) { layer.group = { id, name }; delete layer.combine; }
  glyph.layers.splice(0, glyph.layers.length, ...rest, ...layers, ...above);
  return id;
}
export function ungroupLayers(glyph, id) {
  for (const layer of glyph.layers) if (layer.group?.id === id) { delete layer.group; delete layer.combine; }
}

/** why these layers cannot become one Boolean group, or null */
const mirrorsDiffer = layers => layers.some(layer => !same(layer.symmetry, layers[0].symmetry));
/** plain group → Boolean group. A shape without an operation yet cuts when `inside(node, below)`, otherwise it joins. Returns its node, or null */
export function booleanOn(glyph, id, inside) {
  const layers = glyph.layers.filter(layer => layer.group?.id === id && layer.node); if (!layers.length || mirrorsDiffer(layers)) return null;
  const base = layers[0], style = styleOf(base), name = base.group.name, children = [];
  for (const layer of layers) {
    const loose = listsItems(layer) && !layer.node.transform, own = styleOf(layer);
    for (const node of loose ? layer.node.children : [layer.node]) {
      node.name ||= layer.name; if (layer.visible === false) node.hidden = true;
      if (same(own, style)) delete node.ownStyle; else node.ownStyle = structuredClone(own);
      const operation = layer.combine || (children.length && inside(node, children) ? 'cut' : 'join');
      if (operation === 'join') delete node.combine; else node.combine = operation;
      children.push(node);
    }
  }
  const node = { op: 'union', boolean: true, name, children }, visible = children.some(child => !child.hidden);
  if (!visible) for (const child of children) delete child.hidden;
  const layer = { ...style, id: base.id, name, node }; if (!visible) layer.visible = false;
  glyph.layers.splice(glyph.layers.indexOf(base), layers.length, layer);
  return node;
}
/** true when a Boolean group can become plain layers again: it stands on its own and has no effect that belongs to the result */
export function canSeparate(glyph, node) {
  const at = locate(glyph, node); if (!at || !isOperandGroup(node) || node.deform?.length || node.fillet > 0) return false;
  return !at.p.length || at.p.length === 1 && listsItems(glyph.layers[at.l]);
}
/** Boolean group → plain group of layers; returns its id, or null */
export function booleanOff(glyph, node, boundsOf) {
  if (!canSeparate(glyph, node)) return null;
  let { l, p } = locate(glyph, node);
  if (p.length) { ownLayers(glyph, glyph.layers[l], [node], boundsOf); ({ l, p } = locate(glyph, node)); }
  const layer = glyph.layers[l], root = p.length ? layer.node : null;
  pinOrigin(node, boundsOf); if (root) pinOrigin(root, boundsOf);
  const ids = layerIds(glyph), id = newId(new Set(glyph.layers.map(other => other.group?.id)), 'group'), name = node.name || layer.name || 'Group', style = styleOf(layer);
  const { children, op, boolean, combine, ownStyle, name: _, fillet, ...effects } = node;
  const wrapped = effects.transform || effects.symmetry;
  const operations = children.map((child, i) => operationOf(node, i));
  ids.delete(layer.id);
  const layers = children.map((child, i) => {
    let content = wrapped ? { op: 'union', name: child.name, ...structuredClone(effects), children: [child] } : child;
    content = root ? { ...structuredClone({ ...root, children: [] }), children: [content] } : { op: 'union', children: [content] };
    const next = { ...structuredClone(child.ownStyle || style), id: newId(ids, layer.id), name: child.name || `${name} ${i + 1}`, node: content, group: { id, name } };
    if (operations[i]) next.combine = operations[i];
    if (child.hidden || layer.visible === false) next.visible = false;
    delete child.hidden; delete child.combine; delete child.ownStyle;
    return next;
  });
  glyph.layers.splice(l, 1, ...layers);
  return id;
}

/** shows or hides the object or group of a row */
export function toggleRow(glyph, row) {
  const show = row.hidden;
  if (row.id) { for (const layer of glyph.layers) if (layer.group?.id === row.id) { if (show) { delete layer.visible; for (const item of itemsOf(layer)) delete item.hidden; } else layer.visible = false; } return; }
  const layer = glyph.layers[row.l], items = itemsOf(layer);
  if (!items.includes(row.node) || items.length > 1 && layer.visible !== false) { if (show) delete row.node.hidden; else row.node.hidden = true; return; }
  if (!show) { layer.visible = false; return; }
  // One object of a hidden layer: the others stay hidden.
  delete layer.visible; for (const item of items) if (item === row.node) delete item.hidden; else item.hidden = true;
}

/** moves a row to place `to` among the rows of its list, counted from the bottom; returns true when something changed */
export function moveRow(glyph, siblings, from, to, boundsOf) {
  if (from === to || !siblings[from] || !siblings[to]) return false;
  const row = siblings[from], rest = siblings.filter(other => other !== row), below = rest[to - 1], above = rest[to];
  if (row.list && typeof row.list === 'object') { const children = row.list.children; children.splice(from, 1); children.splice(to, 0, row.node); return true; }
  const passed = siblings.slice(Math.min(from, to), Math.max(from, to) + 1);
  if (passed.every(other => !other.id && other.l === row.l)) {
    const children = glyph.layers[row.l].node.children, target = siblings[to].node; pinOrigin(glyph.layers[row.l].node, boundsOf);
    const index = children.indexOf(target); children.splice(children.indexOf(row.node), 1); children.splice(index, 0, row.node); return true;
  }
  // Layers are looked up through what they hold: dividing one moves the others.
  const layersOf = other => other.id ? glyph.layers.filter(layer => layer.group?.id === other.id) : [glyph.layers[locate(glyph, other.node).l]];
  const moved = row.id ? layersOf(row) : ownLayers(glyph, layersOf(row)[0], [row.node], boundsOf);
  glyph.layers.splice(0, glyph.layers.length, ...glyph.layers.filter(layer => !moved.includes(layer)));
  if (below && above && !below.id && !above.id && layersOf(below)[0] === layersOf(above)[0]) {
    const layer = layersOf(below)[0], items = itemsOf(layer); ownLayers(glyph, layer, items.slice(0, items.indexOf(below.node) + 1), boundsOf);
  }
  const at = below ? glyph.layers.indexOf(layersOf(below).at(-1)) + 1 : glyph.layers.indexOf(layersOf(above)[0]);
  glyph.layers.splice(at, 0, ...moved);
  return true;
}
