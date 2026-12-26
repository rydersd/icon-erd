/**
 * Layer groups of the draw layout. A plain group is only a mark on whole layers, `group: { id, name }`, so nothing about how
 * they are drawn changes. Hiding the group marks the layers it hides, `group.hidden`, so what was hidden before stays hidden
 * when the group is shown. Turning Boolean on makes them one layer whose shapes work on each other; every shape keeps the
 * layer, style and operation it had (`ownLayer`, `ownStyle`, `combine`), so turning it off gives the same layers back.
 */
import { operationOf, setOperation } from './boolean-ops.js';
import { itemsOf, listsItems, locate, ownLayers, pinOrigin } from './layer-objects.js';
import { automaticName } from './part-names.js';
import { bodyOf, isStack } from './modifier-stack.js';

const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
export const styleOf = ({ id, name, node, visible, group, combine, ...style }) => style;
const newId = (used, stem) => { let id = stem, n = 2; while (used.has(id)) id = `${stem}-${n++}`; used.add(id); return id; };
/** hidden as a whole, by itself or with its group */
const isOff = layer => layer.visible === false || listsItems(layer) && !!layer.node.hidden;
const showLayer = layer => { delete layer.visible; if (listsItems(layer)) delete layer.node.hidden; if (layer.group) delete layer.group.hidden; };
const layerIds = glyph => new Set(glyph.layers.map(layer => layer.id));
/** shapes that work on each other; a compound path, a shared form and a group with an effect of its own stay one object */
export const isOperandGroup = node => !!node?.children?.length && node.op !== 'compound' && !node.component && !node.fusion;

/** names the editor gives by itself; a layer named by a person says more than its only shape's "Pen path 1" */
const saysMore = (name, than) => !!name && automaticName(than) && !automaticName(name);
/** the rows of the Layers panel, bottom to top as they are stored; `list` is where a row can be moved */
export function layerRows(glyph) {
  const rows = [], groups = new Map();
  const stackPath = node => { const path = []; while (isStack(node)) { path.push(0); node = node.children[0]; } return path; };
  const nodeRow = (l, p, node, extra) => {
    const row = { l, p, node, name: node.name || glyph.layers[l].name || 'Shape', hidden: !!node.hidden, ...extra };
    if (saysMore(node.ownLayer?.name, row.name)) row.name = node.ownLayer.name;
    const body = isStack(node) ? bodyOf(node) : node;
    if (isOperandGroup(body)) { row.boolean = true; row.rows = body.children.map((child, i) => nodeRow(l, [...p, ...stackPath(node), i], child, { list: body, operation: operationOf(body, i) || 'base' })); }
    return row;
  };
  for (const [l, layer] of glyph.layers.entries()) {
    const list = layer.group?.id ?? null, lists = listsItems(layer);
    const own = itemsOf(layer).map((node, i) => {
      const row = nodeRow(l, lists ? [i] : [], node, { list });
      if (itemsOf(layer).length === 1 && saysMore(layer.name, row.name)) row.name = layer.name;
      row.hidden ||= isOff(layer); return row;
    });
    if (list === null) { rows.push(...own); continue; }
    if (!groups.has(list)) { const group = { id: list, name: layer.group.name || 'Group', boolean: false, list: null, rows: [] }; groups.set(list, group); rows.push(group); }
    groups.get(list).rows.push(...own);
  }
  for (const group of groups.values()) group.hidden = group.rows.length > 0 && group.rows.every(row => row.hidden);
  return rows;
}
/** gives a row the name a person chose, also where the editor would otherwise prefer the name of its layer */
export function renameRow(glyph, row, name) {
  if (row.id) { for (const layer of glyph.layers) if (layer.group?.id === row.id) layer.group.name = name; return; }
  row.node.name = name; if (row.node.ownLayer) row.node.ownLayer.name = name;
  const layer = glyph.layers[row.l]; if (!row.operation && itemsOf(layer).length === 1) layer.name = name;
}
export const leafRows = row => row.id ? row.rows : [row];

/** marks these objects as one group, directly above each other where the topmost one was; returns its id, or null for fewer than two */
export function groupObjects(glyph, nodes, boundsOf, stem) {
  const chosen = new Set(nodes); let found = 0; const layers = [];
  for (const layer of glyph.layers.slice()) {
    const items = itemsOf(layer).filter(item => chosen.has(item)); if (!items.length) continue;
    found += items.length; layers.push(...(items.length === itemsOf(layer).length ? [layer] : ownLayers(glyph, layer, items, boundsOf)));
  }
  if (found < 2) return null;
  const ids = new Set(glyph.layers.map(layer => layer.group?.id)), id = newId(ids, 'group'), top = glyph.layers.indexOf(layers.at(-1)), above = glyph.layers.slice(top + 1);
  const name = groupName(glyph, stem);
  const rest = glyph.layers.slice(0, top + 1).filter(layer => !layers.includes(layer));
  // The topmost layer may have been inside another group; the new group goes above all of that one.
  while (above.length && rest.at(-1)?.group && above[0].group?.id === rest.at(-1).group.id) rest.push(above.shift());
  for (const layer of layers) { layer.group = { id, name }; delete layer.combine; }
  glyph.layers.splice(0, glyph.layers.length, ...rest, ...layers, ...above);
  return id;
}
export function ungroupLayers(glyph, id) {
  for (const layer of glyph.layers) if (layer.group?.id === id) { delete layer.group; delete layer.combine; }
  glyph.layers = glyph.layers.filter(layer => !isPlaceholder(layer) || layer.group);
}
/** an empty group is kept by a layer without shapes */
const isPlaceholder = layer => listsItems(layer) && !layer.node.children.length;
const groupName = (glyph, stem = 'Group') => { const names = new Set(glyph.layers.map(layer => layer.group?.name)); let name = stem, n = 2; while (names.has(name)) name = `${stem} ${n++}`; return name; };
/** a group without shapes, on top; returns its id */
export function addEmptyGroup(glyph) {
  const id = newId(new Set(glyph.layers.map(layer => layer.group?.id)), 'group'), name = groupName(glyph);
  glyph.layers.push({ id: newId(layerIds(glyph), 'group-layer'), name, role: 'primary', paint: 'stroke', node: { op: 'union', children: [] }, group: { id, name } }); return id;
}

const MARKS = ['mirrored', 'unmirrored', 'keepsOut'];
/** why these layers cannot become one Boolean group, or null */
const mirrorsDiffer = layers => layers.some(layer => !same(layer.symmetry, layers[0].symmetry));
/** plain group → Boolean group. A shape without an operation yet cuts when `inside(node, below)`, otherwise it joins. Returns its node, or null */
export function booleanOn(glyph, id, inside) {
  const layers = glyph.layers.filter(layer => layer.group?.id === id && layer.node); if (!layers.some(layer => itemsOf(layer).length) || mirrorsDiffer(layers)) return null;
  const base = layers[0], style = styleOf(base), name = base.group.name, children = [], at = glyph.layers.indexOf(layers.at(-1)) + 1 - layers.length;
  // Hidden as a group: the result is hidden, and only what was hidden by itself is marked on its shape.
  const whole = layers.every(isOff) && layers.some(layer => layer.group.hidden);
  for (const layer of layers) {
    const loose = listsItems(layer) && !layer.node.transform, own = styleOf(layer);
    for (const node of loose ? layer.node.children : [layer.node]) {
      node.name ||= layer.name; if (isOff(layer) && !(whole && layer.group.hidden && !layer.node.hidden)) node.hidden = true;
      node.ownLayer = { id: layer.id, ...(layer.name && itemsOf(layer).length === 1 ? { name: layer.name } : {}) };
      if (same(own, style)) delete node.ownStyle; else node.ownStyle = structuredClone(own);
      const operation = layer.combine || (children.length && inside(node, children) ? 'cut' : 'join');
      if (operation === 'join') delete node.combine; else node.combine = operation;
      children.push(node);
    }
  }
  // the mirror of the icon is for whole objects, so the group takes over what its shapes were marked with
  const marks = MARKS.filter(mark => children.every(child => child[mark])); for (const child of children) for (const mark of MARKS) delete child[mark];
  const node = { op: 'union', boolean: true, name, children, ...Object.fromEntries(marks.map(mark => [mark, true])) }, visible = !whole && children.some(child => !child.hidden);
  if (!whole && !visible) for (const child of children) delete child.hidden;
  const layer = { ...style, id: base.id, name, node }; if (!visible) layer.visible = false;
  glyph.layers = glyph.layers.filter(other => !layers.includes(other)); glyph.layers.splice(at, 0, layer);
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
  const { children, op, boolean, combine, ownStyle, ownLayer, name: _, fillet, mirrored, unmirrored, keepsOut, ...effects } = node;
  const wrapped = effects.transform || effects.symmetry || effects.array || effects.pulses;
  const operations = children.map((child, i) => operationOf(node, i));
  ids.delete(layer.id);
  const layers = children.map((child, i) => {
    let content = wrapped ? { op: 'union', name: child.name, ...structuredClone(effects), children: [child] } : child;
    if (mirrored) content.mirrored = true; if (unmirrored) content.unmirrored = true; if (keepsOut) content.keepsOut = true;
    content = root ? { ...structuredClone({ ...root, children: [] }), children: [content] } : { op: 'union', children: [content] };
    const next = { ...structuredClone(child.ownStyle || style), id: newId(ids, child.ownLayer?.id || layer.id), name: child.ownLayer?.name || child.name || `${name} ${i + 1}`, node: content, group: { id, name } };
    if (operations[i]) next.combine = operations[i];
    if (child.hidden || isOff(layer)) next.visible = false;
    if (isOff(layer) && !child.hidden) next.group.hidden = true;
    delete child.hidden; delete child.combine; delete child.ownStyle; delete child.ownLayer;
    return next;
  });
  glyph.layers.splice(l, 1, ...layers);
  return id;
}

/** shows or hides the object or group of a row */
export function toggleRow(glyph, row) {
  const show = row.hidden;
  if (row.id) {
    const layers = glyph.layers.filter(layer => layer.group?.id === row.id), marked = layers.filter(layer => layer.group.hidden);
    if (!show) for (const layer of layers) { if (!isOff(layer)) { layer.visible = false; layer.group.hidden = true; } }
    else if (marked.length) for (const layer of marked) { delete layer.visible; delete layer.group.hidden; }
    else for (const layer of layers) { showLayer(layer); for (const item of itemsOf(layer)) delete item.hidden; } // each was hidden by itself
    return;
  }
  const layer = glyph.layers[row.l], items = itemsOf(layer);
  if (!items.includes(row.node) || items.length > 1 && !isOff(layer)) { if (show) delete row.node.hidden; else row.node.hidden = true; return; }
  if (!show) { layer.visible = false; return; }
  // One object of a hidden layer: the others stay hidden.
  showLayer(layer); for (const item of items) if (item === row.node) delete item.hidden; else item.hidden = true;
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

// ---------- a row deleted or repeated ----------
const nodeAt = (layer, path) => path.reduce((node, i) => node.children[i], layer.node);
/** takes away the object or group of a row with all it holds; returns true when something changed */
export function removeRow(glyph, row, boundsOf) {
  let gone = [];
  if (row.id) gone = glyph.layers.filter(layer => layer.group?.id === row.id);
  else {
    const at = locate(glyph, row.node); if (!at) return false;
    const layer = glyph.layers[at.l]; let path = at.p;
    // A Boolean group that has no shapes left goes too.
    while (path.length) { const parent = nodeAt(layer, path = path.slice(0, -1)), i = at.p[path.length]; pinOrigin(parent, boundsOf); parent.children.splice(i, 1); if (parent.children.length) break; if (!path.length) gone = [layer]; }
    if (!at.p.length) gone = [layer];
    // The last layer of a plain group keeps the group, which is then empty.
    if (gone.length && layer.group && !glyph.layers.some(other => other !== layer && other.group?.id === layer.group.id)) { layer.node = { op: 'union', children: [] }; return true; }
  }
  if (!gone.length && row.id) return false;
  glyph.layers = glyph.layers.filter(layer => !gone.includes(layer));
  if (!glyph.layers.length) glyph.layers.push({ id: 'l1', name: 'Layer 1', role: 'primary', paint: 'stroke', node: { op: 'union', children: [] } }); // an icon always has a layer to draw in
  return true;
}
/** repeats the object or group of a row in place, directly above it, as a drawing of its own; returns the new objects, or null */
export function duplicateRow(glyph, row) {
  const names = new Set(); const collect = rows => { for (const other of rows) { names.add(other.name); if (other.rows) collect(other.rows); } }; collect(layerRows(glyph));
  const stem = `${row.name.replace(/ copy( \d+)?$/, '').slice(0, 200)} copy`; let name = stem, n = 2; while (names.has(name)) name = `${stem} ${n++}`;
  const ids = layerIds(glyph), copyOf = layer => ({ ...structuredClone(layer), id: newId(ids, layer.id.slice(0, 100)) });
  if (row.id) {
    const layers = glyph.layers.filter(layer => layer.group?.id === row.id); if (!layers.length) return null;
    const id = newId(new Set(glyph.layers.map(layer => layer.group?.id)), 'group'), copies = layers.map(layer => ({ ...copyOf(layer), group: { ...layer.group, id, name } }));
    glyph.layers.splice(glyph.layers.indexOf(layers.at(-1)) + 1, 0, ...copies); return copies.flatMap(itemsOf);
  }
  const at = locate(glyph, row.node); if (!at) return null;
  const layer = glyph.layers[at.l]; let node;
  if (itemsOf(layer).length === 1 && itemsOf(layer)[0] === row.node) { const copy = copyOf(layer); copy.name = name; [node] = itemsOf(copy); glyph.layers.splice(at.l + 1, 0, copy); }
  else {
    const parent = nodeAt(layer, at.p.slice(0, -1)), i = at.p.at(-1); node = structuredClone(row.node); parent.children.splice(i + 1, 0, node);
    if (!i && operationOf(parent, 1) !== 'join') setOperation(parent, 1, 'join'); // a second base must not cut the first
  }
  node.name = name; if (node.ownLayer) node.ownLayer.name = name; return [node];
}

// ---------- dropping a layer into a group, and taking it out ----------
const holderOf = (glyph, node) => { const at = locate(glyph, node); if (!at?.p.length) return null; let parent = glyph.layers[at.l].node; for (const i of at.p.slice(0, -1)) parent = parent.children[i]; return parent === glyph.layers[at.l].node && listsItems(glyph.layers[at.l]) ? null : parent; };
const targetOf = row => row.id ? { id: row.id } : row.boolean ? { holder: row.node } : row.list && typeof row.list === 'object' ? { holder: row.list } : row.list ? { id: row.list } : {};
/** true when a row, always a single object, can go into the group of `target`, or form one with it */
export function canDropInto(glyph, row, target) {
  if (row.id || row === target || row.node === target.node) return false; const { id, holder } = targetOf(target), from = holderOf(glyph, row.node);
  if (from && (from === holder || !canSeparate(glyph, from)) || holder && (row.boolean || !canSeparate(glyph, holder))) return false;
  return !id || row.list !== id;
}
/** a layer with only this object, above the group it was in; `home` is what that group is now */
function takeOut(glyph, node, boundsOf, inside) {
  const holder = holderOf(glyph, node); let id = null;
  if (holder && !(id = booleanOff(glyph, holder, boundsOf))) return null;
  const [layer] = ownLayers(glyph, glyph.layers[locate(glyph, node).l], [node], boundsOf); id ||= layer.group?.id; delete layer.group; delete layer.combine; delete node.combine; let home = id ? { id } : null;
  if (id) {
    const rest = glyph.layers.filter(other => other.group?.id === id); if (!rest.length) return { layer, home: null };
    if (rest.every(other => itemsOf(other).every(item => item.mirrored))) delete node.mirrored;
    glyph.layers.splice(glyph.layers.indexOf(layer), 1); glyph.layers.splice(glyph.layers.indexOf(rest.at(-1)) + 1, 0, layer);
    if (holder && rest.length > 1) { const made = booleanOn(glyph, id, inside); if (made) home = { node: made }; }
  }
  return { layer, home };
}
/** puts an object into the group of `target`, right above it, or makes a group of the two; returns the object, or null */
export function dropInto(glyph, node, target, boundsOf, inside) {
  const row = { node, list: glyph.layers[locate(glyph, node)?.l]?.group?.id, boolean: isOperandGroup(node) }; if (!canDropInto(glyph, row, target)) return null;
  const { id: own, holder } = targetOf(target), taken = takeOut(glyph, node, boundsOf, inside); if (!taken) return null; const { layer } = taken, id = holder ? booleanOff(glyph, holder, boundsOf) : own;
  const place = below => { glyph.layers.splice(glyph.layers.indexOf(layer), 1); glyph.layers.splice(glyph.layers.indexOf(below) + 1, 0, layer); };
  if (!id) { place(ownLayers(glyph, glyph.layers[locate(glyph, target.node).l], [target.node], boundsOf)[0]); return groupObjects(glyph, [target.node, node], boundsOf) && node; }
  const members = glyph.layers.filter(other => other.group?.id === id), at = target.id || target.node === holder ? members.at(-1) : glyph.layers[locate(glyph, target.node).l], filled = members.filter(other => itemsOf(other).length);
  if (filled.length && filled.every(other => itemsOf(other).every(item => item.mirrored))) node.mirrored = true;
  place(at); layer.group = { id, name: members[0].group.name }; glyph.layers = glyph.layers.filter(other => !(other.group?.id === id && isPlaceholder(other)));
  if (holder) booleanOn(glyph, id, inside); return node;
}
/** takes an object out of its group, to just above or below the row `beside`, which is not inside a group; returns the object, or null */
export function dropOut(glyph, node, beside, above, boundsOf, inside) {
  const held = holderOf(glyph, node), taken = takeOut(glyph, node, boundsOf, inside); if (!taken) return null;
  const mine = held && beside.node === held || beside.id && taken.home?.id === beside.id, wanted = mine ? taken.home : beside, rows = layerRows(glyph), from = rows.findIndex(row => row.node === node), at = wanted ? rows.findIndex(row => wanted.id ? row.id === wanted.id : row.node === wanted.node) : -1; if (at < 0) return node;
  moveRow(glyph, rows, from, at + (above ? 1 : 0) - (from < at + (above ? 1 : 0) ? 1 : 0), boundsOf); return node;
}
