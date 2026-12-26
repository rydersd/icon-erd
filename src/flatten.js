/** Flatten: shapes, Booleans, copies and mirrored halves become the plain paths that they draw. The drawing looks the same. */
import { OPERAND_KEYS } from './boolean-ops.js';
import { bodyOf, isStack, stackOf } from './modifier-stack.js';
import { listsItems, ownLayers } from './layer-objects.js';
import { toPts } from './pen-slice.js';

const ON = 1e-3, turns = sym => !!sym && !sym.off && (!!sym.mirror || (sym.rotate || 1) > 1), some = (node, test) => !!node && (test(node) || (node.children || []).some(child => some(child, test)));
const joined = node => some(node, n => n.fusion);
/** true when flattening makes a shape simpler; shapes that were fused keep their own controls */
export const canFlatten = node => !!node && !joined(node) && !!(isStack(node) ? stackOf(node).some(({ value }) => !value.off) || canFlatten(bodyOf(node)) : node.children || node.array && !node.array.off || turns(node.symmetry) || node.deform?.length);

export function createFlattener(core, paper) {
  const close = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) <= ON;
  /** a point halfway along a straight line, left where two halves met */
  const idle = (path, segment) => { const { previous: a, next: b } = segment; return a && b && !segment.hasHandles() && a.handleOut.isZero() && b.handleIn.isZero() && Math.abs(b.point.subtract(a.point).normalize().cross(segment.point.subtract(a.point))) <= ON; };
  function pen(path, corners, meets) {
    if (meets) for (const segment of path.segments.slice()) if (path.segments.length > (path.closed ? 3 : 2) && meets(segment.point) && idle(path, segment)) segment.remove();
    const pts = toPts(path.segments); for (const { key, point, value } of corners.own) { const at = pts.find(p => close(p, point)); if (at) at[key] = structuredClone(value); }
    const node = { shape: 'pen', closed: path.closed, pts, ...(path.data?.cap ? { cap: path.data.cap } : {}) };
    if (corners.used) node.roundingAnchors = path.segments.flatMap(({ point }, i) => corners.sharp.some(p => close(p, point)) ? [] : [i]);
    return node;
  }
  /** contours with the holes that are in them; `apart` false keeps everything in one shape */
  function areas(closed, apart) {
    const all = closed ? closed.children ? closed.children.slice() : [closed] : []; if (!apart || all.length < 2) return all.length ? [all] : [];
    const holders = path => all.filter(other => other !== path && Math.abs(other.area) > Math.abs(path.area) && other.contains(path.interiorPoint)), depth = new Map(all.map(path => [path, holders(path).length]));
    return all.filter(path => depth.get(path) % 2 === 0).map(outer => [outer, ...all.filter(path => depth.get(path) === depth.get(outer) + 1 && holders(path).includes(outer))]);
  }
  function pieces({ closed, open }, corners, { name, apart, keep = {}, meets }) {
    const areasOf = areas(closed, apart), made = [...areasOf.map(paths => paths.length > 1 ? { op: 'compound', children: paths.map(path => pen(path, corners, meets)) } : pen(paths[0], corners, meets)), ...open.map(path => pen(path, corners, meets))];
    const nodes = made.map((node, i) => ({ ...node, ...(name ? { name: i ? `${name} ${i + 1}` : name } : {}), ...structuredClone(keep) })); return { nodes, loops: nodes.slice(areasOf.length).filter(node => node.closed) };
  }
  const cornersOf = (node, images = [new paper.Matrix()]) => { const sharp = core.cornerPoints(node, false).flatMap(p => images.map(m => m.transform(p))); const own = ['corner', 'end'].flatMap(key => core.ownPoints(node, key).flatMap(({ point, value }) => images.map(m => ({ key, value, point: m.transform(point) })))); return { sharp, own, used: some(node, n => Array.isArray(n.roundingAnchors)) }; };
  /** A line whose halves close it never joined other closed shapes of its layer. As a closed path it would, so it gets a layer of its own. */
  function separate(glyph, layer, loops) {
    if (!listsItems(layer)) return;
    for (const loop of loops) { const own = glyph.layers.find(l => l.node?.children?.includes(loop)); if (own && own.node.children.some(other => other !== loop && (other.closed || other.shape !== 'pen'))) ownLayers(glyph, own, [loop], core.rawBounds); }
  }
  /** `nodes` take the place of a node, in the space of its parent; copies become shapes of their own unless `whole`. `loops`: see separate */
  function flat(node, whole = false) {
    const bare = { ...node, pulses: undefined }; whole ||= !!node.pulses; // what pulses together stays one object
    const keep = Object.fromEntries([...OPERAND_KEYS, 'edge', 'pulses'].filter(key => node[key] != null).map(key => [key, node[key]]));
    const made = pieces(core.evalNode(bare), cornersOf(bare), { name: node.name, apart: !whole && (isStack(node) || !!node.array && !node.array.off || turns(node.symmetry)), keep: whole ? {} : keep });
    if (!whole) return made; if (made.nodes.length === 1) return { nodes: [Object.assign(made.nodes[0], structuredClone(keep))], loops: [] };
    return { nodes: made.nodes.length ? [{ op: 'union', ...(node.name ? { name: node.name } : {}), children: made.nodes, ...structuredClone(keep) }] : [], loops: [] };
  }
  /** the icon with its mirror and radial copies as real shapes; false when there is nothing to do or shapes are fused */
  function flatIcon(glyph) {
    const sym = glyph.symmetry; if (!turns(sym)) return false;
    const layers = glyph.layers.filter(layer => layer.symmetry !== false && layer.node); if (layers.some(layer => joined(layer.node))) return false;
    const plain = { ...glyph, setStyle: undefined, corner: undefined, unrounded: true }, images = core.symMatrices(sym), lines = images.slice(1), meets = point => lines.some(m => m.transform(point).getDistance(point) <= ON);
    for (const layer of layers) {
      const list = listsItems(layer), items = list ? layer.node.children : [layer.node], made = items.map(item => {
        if (item.hidden) return { nodes: [], loops: [] };
        if (core.leftAlone(item, sym)) { const { unmirrored, mirrored, ...same } = item; return { nodes: [same], loops: [] }; }
        const own = { ...layer, rounding: 0, node: list ? { ...layer.node, children: [item] } : item }; return pieces(core.evalLayer(own, plain), cornersOf(core.foldNode(own.node, sym), images), { name: item.name, apart: true, meets });
      });
      layer.node = { op: 'union', ...(list && layer.node.name ? { name: layer.node.name } : {}), children: made.flatMap(each => each.nodes) }; separate(glyph, layer, made.flatMap(each => each.loops));
    }
    glyph.symmetry = { mirror: null, rotate: 1 }; return true;
  }
  return { flat, flatIcon, separate };
}
