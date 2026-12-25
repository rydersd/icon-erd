/**
 * A closed shape drawn on a solid: fully inside it cuts a hole, over its edge it joins, beside it it stays on its own. The two
 * become one Boolean group, the same kind as in the Layers panel, so what the shape does can be changed later.
 */
import { OPERATIONS, setOperation } from './boolean-ops.js';
import { isOperandGroup, styleOf } from './layer-groups.js';
import { itemsOf, listsItems, locate, pinOrigin } from './layer-objects.js';

const areaOf = item => item ? Math.abs((item.children || [item]).reduce((sum, path) => sum + path.area, 0)) : 0;
/** 'cut', 'join' or null for a shape drawn over another */
export function relation(shape, below) {
  if (!shape || !below || !shape.bounds.intersects(below.bounds)) return null;
  const own = areaOf(shape), shared = areaOf(shape.intersect(below)); if (shared < Math.min(.05, own * .02)) return null;
  return shared > own * .985 ? 'cut' : 'join';
}
/** a group made here that only holds its shapes: nothing was done to the group itself */
const plain = group => group.positioned && Object.entries(group).every(([key, value]) => value == null || ['op', 'boolean', 'positioned', 'name', 'children'].includes(key));
export function createPositioner(core, paper) {
  const matrix = m => new paper.Matrix(...m);
  /** from the space of what a node is in to the canvas */
  function spaceOf(glyph, { l, p }) { let node = glyph.layers[l].node; const M = new paper.Matrix(); for (const i of p) { M.append(matrix(core.nodeMatrix(node))); node = node.children[i]; } return M; }
  const closedAt = (node, space) => { const { closed } = core.evalNode(node); if (!closed) return null; const shown = closed.clone(); shown.transform(space); return shown; };
  /** puts a node that is in the space `from` into the space `to` */
  function carry(node, from, to) {
    const M = to.inverted().append(from); if (M.isIdentity()) return node;
    const pen = core.toPen(node); if (pen?.shape !== 'pen') return node;
    const turn = v => [M.a * v[0] + M.c * v[1], M.b * v[0] + M.d * v[1]];
    pen.pts = pen.pts.map(p => { const q = M.transform(new paper.Point(p.x, p.y)); return { ...p, x: q.x, y: q.y, ...(p.in ? { in: turn(p.in) } : {}), ...(p.out ? { out: turn(p.out) } : {}) }; }); return pen;
  }
  /** takes a node out of its place; a layer or a wrapper that only held it goes too */
  function take(glyph, node) {
    const at = locate(glyph, node), space = spaceOf(glyph, at), layer = glyph.layers[at.l]; const leave = () => { node.ownLayer = { id: layer.id, ...(layer.name ? { name: layer.name } : {}) }; node.ownStyle = structuredClone(styleOf(layer)); glyph.layers.splice(at.l, 1); };
    if (!at.p.length) { leave(); return space; }
    const parentPath = at.p.slice(0, -1), parent = parentPath.reduce((n, i) => n.children[i], layer.node); pinOrigin(parent, core.rawBounds); parent.children.splice(at.p.at(-1), 1);
    if (!parent.children.length && !parentPath.length) leave();
    else if (plain(parent) && parent.children.length === 1) { const only = parent.children[0]; delete only.combine; if (parentPath.length) parentPath.slice(0, -1).reduce((n, i) => n.children[i], layer.node).children[parentPath.at(-1)] = only; else layer.node = only; }
    return space;
  }
  /** the topmost solid object the node was drawn on, and what the node does to it */
  function under(glyph, node) {
    const at = locate(glyph, node); let shape = closedAt(node, spaceOf(glyph, at)); if (!shape) return null;
    const side = glyph.layers[at.l].symmetry === false ? null : core.oneSide(glyph.symmetry);
    if (side) { const axis = core.axisOf(glyph.symmetry), turned = shape.clone(); turned.rotate(-axis.angle, [axis.x, axis.y]); if (core.pastMirror({ ...glyph.symmetry, axis: { ...axis, angle: 0 } }, turned.bounds.center) > 1e-3) shape.transform(matrix(core.symmetryMatrices(glyph.symmetry)[1])); }
    for (let l = glyph.layers.length - 1; l >= 0; l--) {
      const layer = glyph.layers[l]; if (layer.visible === false || (layer.paint || 'stroke') === 'stroke' || layer.node?.hidden) continue;
      for (const item of itemsOf(layer).toReversed()) { if (item === node || item.hidden) continue; const does = relation(shape, closedAt(item, spaceOf(glyph, locate(glyph, item)))); if (does) return { item, does }; }
    }
    return null;
  }
  /** makes the node work on `item`; returns the node as it is in the group */
  function attach(glyph, node, item, operation) {
    if (!OPERATIONS.includes(operation) || !locate(glyph, item)) return null;
    const from = take(glyph, node), within = locate(glyph, item), holder = within.p.length ? within.p.slice(0, -1).reduce((n, i) => n.children[i], glyph.layers[within.l].node) : null;
    if (holder?.positioned) item = holder; // the group a shape was taken out of, kept because it was turned or moved
    const at = locate(glyph, item), layer = glyph.layers[at.l]; pinOrigin(layer.node, core.rawBounds); let group = item, to = spaceOf(glyph, at);
    if (isOperandGroup(item) && !item.deform?.length && !item.array) { pinOrigin(item, core.rawBounds); to.append(matrix(core.nodeMatrix(item))); }
    else { group = { op: 'union', boolean: true, positioned: true, name: item.name || layer.name || 'Shape', children: [item] }; if (listsItems(layer) && at.p.length) layer.node.children[at.p[0]] = group; else layer.node = { op: 'union', children: [group] }; }
    const own = carry(node, from, to); group.children.push(own); setOperation(group, group.children.length - 1, operation); return own;
  }
  /** takes the node out of its group again; `place(own)` makes room for it and returns the layer it goes in, a new one when `own` */
  function detach(glyph, node, place) {
    const from = take(glyph, node); const { ownLayer, ownStyle } = node; for (const key of ['combine', 'ownLayer', 'ownStyle']) delete node[key];
    const l = place(!!ownLayer), layer = glyph.layers[l], own = carry(node, from, matrix(core.nodeMatrix(layer.node))); layer.node.children.push(own); if (!ownLayer) return own;
    const { id, name, visible, node: content } = layer, free = !glyph.layers.some(other => other.id === ownLayer.id); for (const key of Object.keys(layer)) delete layer[key];
    Object.assign(layer, { id: free ? ownLayer.id : id, name: ownLayer.name || name, ...(visible == null ? {} : { visible }), ...ownStyle, node: content }); return own;
  }
  return { under, attach, detach };
}
