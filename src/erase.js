/**
 * The eraser of the draw layout. One stroke is gathered point by point; `apply` then changes the recipe:
 * lines and outlines are divided where the eraser crossed them, solids and Boolean groups get a shape that cuts.
 * Whatever is rubbed on a mirrored half or another copy changes the real shape, once.
 */
import { arrayMatrices } from './array.js';
import { OPERAND_KEYS, isUnion, setOperation } from './boolean-ops.js';
import { pinOrigin } from './layer-objects.js';
import { isOperandGroup } from './layer-groups.js';
import { strokeWeight } from './stroke-weight.js';

export const RADIUS = 1;
const STEPS = 16, SHORTEST = .35;
const PLACE = ['transform', 'symmetry', 'symmetryStage', 'array', ...OPERAND_KEYS];
const round = v => Math.round(v * 1e4) / 1e4;
const toSegment = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)) : 0; return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy); };
const omit = (node, keys) => Object.fromEntries(Object.entries(node).filter(([key]) => !keys.includes(key)));

export function createEraser(glyph, core, paper, radius = RADIUS) {
  const matrix = m => new paper.Matrix(...m), identity = () => new paper.Matrix(), stroke = [], units = []; let onFused = false; const fused = [];
  const pathOf = node => new paper.Path({ insert: false, closed: !!node.closed, segments: node.pts.map(p => new paper.Segment([p.x, p.y], p.in, p.out)) });
  const images = node => node.symmetry && (node.symmetry.mirror || node.symmetry.rotate > 1) ? core.symmetryMatrices(node.symmetry).map(matrix) : [identity()];
  /** every place where the inside of a node shows, from its own space to the canvas */
  const inside = (node, places) => { const own = matrix(core.nodeMatrix(node)), copies = images(node), repeats = (arrayMatrices(node.array) || [[1, 0, 0, 1, 0, 0]]).map(matrix); return places.flatMap(place => repeats.flatMap(repeat => copies.map(copy => place.clone().append(repeat).append(own).append(copy)))); };
  const plain = node => omit(node, ['transform', 'symmetry', 'symmetryStage', 'array']);
  const partsOf = item => item ? item.children || [item] : [];

  function sample(paths, places) {
    const points = [];
    for (const [k, path] of paths.entries()) path.curves.forEach((curve, i) => { for (let j = 0; j < STEPS; j++) points.push({ k, u: i + j / STEPS, p: curve.getPointAtTime(j / STEPS) }); if (!path.closed && i === path.curves.length - 1) points.push({ k, u: i + 1, p: curve.point2 }); });
    return { points, hit: new Uint8Array(points.length), shown: places.map(place => points.map(({ p }) => place.transform(p))) };
  }
  function addUnit(unit, paths, places) { units.push({ ...unit, places, paths, ...sample(paths, places) }); }

  /** a line, or an outline of its own: it is divided */
  const line = (layer, parent, node, pen, places, reach) => addUnit({ kind: 'line', layer, parent, node, pen, reach }, [pathOf(pen)], inside(node, places));
  /** an area: `members` are its shapes and `into` is the group that takes the cut, or null when one has to be made */
  function area(layer, parent, members, into, places, reach, clear) {
    const alone = members.length === 1 && !members[0].component ? members[0] : null, own = into || alone ? inside(into || alone, places) : places;
    const closed = core.evalNode(into ? plain(into) : alone ? plain(alone) : { op: 'union', children: members }).closed; if (!closed) return;
    addUnit({ kind: 'area', layer, parent, members, into, alone, reach, clear, closed }, partsOf(closed), own);
  }
  function walk(layer, node, parent, places, half, solid) {
    if (!node || node.hidden) return;
    const reach = radius + half;
    if (node.shape) {
      const pen = node.shape === 'pen' && !node.deform?.length && !node.pts.some(p => p.r > 0) ? node : core.toPen(node);
      if (pen?.shape === 'pen' && pen.pts.length > 1 && !(pen.closed && solid)) line(layer, parent, node, pen, places, reach);
      else area(layer, parent, [node], null, places, solid ? radius + (layer.paint === 'both' ? half : 0) : reach, !solid);
    } else if (isUnion(node) && !node.component && !node.deform?.length) {
      if (node.fusion?.enabled) { const item = core.evalNode(node).closed; if (item) fused.push(...places.map(place => { const shown = item.clone(); shown.transform(place); return shown; })); return; } // its shapes only exist together
      const inner = inside(node, places), children = (node.children || []).filter(child => !child.hidden);
      // Outlines that overlap read as one. Opening one of them would show what the others hide, so they are erased together.
      const left = new Set(children), closed = solid ? new Map() : new Map(children.map(child => [child, core.evalNode(child).closed]).filter(([, item]) => item));
      for (const [child, item] of closed) {
        if (!left.has(child)) continue;
        const members = [child]; for (const member of members) for (const [other, area] of closed) if (!members.includes(other) && closed.get(member).bounds.intersects(area.bounds) && (closed.get(member).intersects(area) || closed.get(member).contains(area.firstSegment?.point || area.firstChild.firstSegment.point) || area.contains(item.firstSegment?.point || item.firstChild.firstSegment.point))) members.push(other);
        if (members.length < 2) continue;
        for (const member of members) left.delete(member);
        area(layer, node, children.filter(other => members.includes(other)), null, inner, reach, true);
      }
      for (const child of children) if (left.has(child)) walk(layer, child, node, inner, half, solid);
    } else area(layer, parent, [node], isOperandGroup(node) && !node.deform?.length ? node : null, places, solid ? radius + (layer.paint === 'both' ? half : 0) : reach, !solid);
  }
  for (const layer of glyph.layers) {
    if (layer.visible === false || !layer.node) continue;
    const solid = (layer.paint || 'stroke') !== 'stroke', half = layer.paint === 'fill' ? 0 : (layer.strokeWidth ?? strokeWeight(glyph)) / 2;
    walk(layer, layer.node, null, layer.symmetry === false ? [identity()] : images(glyph), half, solid);
  }

  const near = (p, reach) => stroke.some((b, i) => toSegment(p, stroke[Math.max(0, i - 1)], b) < reach);
  function add(point) {
    const from = stroke.at(-1) || point; if (stroke.length && from.x === point.x && from.y === point.y) return;
    stroke.push({ x: point.x, y: point.y }); onFused ||= fused.some(item => item.contains([point.x, point.y]));
    for (const unit of units) {
      for (const shown of unit.shown) for (let i = 0; i < shown.length; i++) if (!unit.hit[i] && toSegment(shown[i], from, point) < unit.reach) { unit.hit[i] = 1; unit.touched = true; }
      if (unit.closed && !unit.touched) unit.touched = unit.places.some(place => unit.closed.contains(place.inverseTransform(new paper.Point(point.x, point.y))));
    }
  }

  // ---------- what the stroke does ----------
  function replace(layer, parent, node, nodes) {
    if (parent) { parent.children.splice(parent.children.indexOf(node), 1, ...nodes); return; }
    if (nodes.length === 1) layer.node = nodes[0]; else layer.node = nodes.length ? { op: 'union', children: nodes } : null;
  }
  /** the parts of a path that stay, as [from, to] along its curves; a closed one may run past its start */
  function kept(unit) {
    const { points, hit, places, reach } = unit, path = unit.paths[0], count = path.curves.length, last = points.length;
    const gone = u => { const at = u >= count && path.closed ? u - count : u, i = Math.min(Math.floor(at), count - 1), p = path.curves[i].getPointAtTime(at - i); return places.some(place => near(place.transform(p), reach)); };
    const edge = (stays, goes) => { for (let i = 0; i < 14; i++) { const middle = (stays + goes) / 2; if (gone(middle)) goes = middle; else stays = middle; } return stays; };
    const runs = []; for (let i = 0; i < last; i++) if (!hit[i]) { if (i && !hit[i - 1]) runs.at(-1)[1] = i; else runs.push([i, i]); }
    const spans = runs.map(([a, b]) => [a ? edge(points[a].u, points[a - 1].u) : 0, b < last - 1 ? edge(points[b].u, points[b + 1].u) : path.closed ? hit[0] ? edge(points[b].u, count) : count : count]);
    if (path.closed && spans.length > 1 && !hit[0] && !hit[last - 1]) { const [from] = spans.pop(); spans[0] = [from, spans[0][1] + count]; }
    return spans;
  }
  function piece(unit, [from, to]) {
    const { pen } = unit, path = unit.paths[0], count = path.curves.length, segments = [], tags = [];
    for (let i = Math.floor(from); i < to - 1e-6; i++) {
      const t0 = Math.max(0, from - i), t1 = Math.min(1, to - i); if (t1 - t0 < 1e-6) continue;
      const curve = path.curves[i % count].getPart(t0, t1), straight = !path.curves[i % count].hasHandles();
      if (segments.length) { segments.at(-1).handleOut = straight ? new paper.Point(0, 0) : curve.handle1; if (t0 === 0 && pen.roundingAnchors?.includes(i % count)) tags.push(segments.length - 1); }
      else segments.push(new paper.Segment(curve.point1, null, straight ? null : curve.handle1));
      segments.push(new paper.Segment(curve.point2, straight ? null : curve.handle2, null));
    }
    if (new paper.Path({ insert: false, segments: segments.map(s => s.clone()) }).length < SHORTEST) return null;
    const pts = segments.map(({ point, handleIn, handleOut }) => ({ x: round(point.x), y: round(point.y), ...(handleIn.isZero() ? {} : { in: [round(handleIn.x), round(handleIn.y)] }), ...(handleOut.isZero() ? {} : { out: [round(handleOut.x), round(handleOut.y)] }) }));
    return { pts, tags };
  }
  /** with a one-sided mirror: the part of a shape beyond the middle does not show, so a piece of it must not either */
  function settle(unit) {
    const sym = glyph.symmetry, side = unit.layer.symmetry === false || unit.node.array ? null : core.oneSide(sym); if (!side) return () => {};
    const axis = core.axisOf(sym), place = unit.places[0], sign = side === 'left' ? 1 : -1;
    const middle = pen => { const path = pathOf(pen); path.transform(place); path.rotate(-(axis.angle || 0), [axis.x, axis.y]); return (path.bounds.center.x - axis.x) * sign; };
    if (!unit.node.beforeMirror && middle(unit.pen) > 1e-3) {
      // It is shown folded over; the pieces are taken from where it shows.
      const fold = place.inverted().append(matrix(core.symmetryMatrices(sym)[1])).append(place), at = p => fold.transform(new paper.Point(p.x, p.y)), zero = fold.transform(new paper.Point(0, 0));
      unit.pen = { ...unit.pen, pts: unit.pen.pts.map(p => { const q = at(p), next = { ...p, x: q.x, y: q.y }; for (const key of ['in', 'out']) if (p[key]) { const h = fold.transform(new paper.Point(p[key])).subtract(zero); next[key] = [h.x, h.y]; } return next; }) };
      unit.paths = [pathOf(unit.pen)];
    }
    return node => { if (middle(node) > 1e-3) node.beforeMirror = true; };
  }
  function divide(unit) {
    const { layer, parent, node } = unit, settled = settle(unit), pieces = kept(unit).map(span => piece(unit, span)).filter(Boolean);
    pinOrigin(node, core.rawBounds);
    const base = (node.name || 'Line').replace(/ \d+$/, ''), rest = { ...omit(unit.pen, ['pts', 'closed', 'roundingAnchors', 'from']), ...Object.fromEntries(['transform', 'array'].filter(key => node[key]).map(key => [key, node[key]])) };
    const nodes = pieces.map(({ pts, tags }, i) => { const next = { ...structuredClone(rest), shape: 'pen', closed: false, pts, name: pieces.length > 1 ? `${base} ${i + 1}` : node.name }; if (Array.isArray(unit.pen.roundingAnchors) && (tags.length || !unit.pen.roundingAnchors.length)) next.roundingAnchors = tags; settled(next); return next; });
    replace(layer, parent, node, nodes);
  }
  const areas = new Map();
  /** the stroke as an area on the canvas; solids rubbed at the same width share it */
  const rubbed = reach => { if (!areas.has(reach)) areas.set(reach, outline(reach)); return areas.get(reach); };
  function outline(reach) {
    const keep = (points, tolerance) => { if (points.length < 3) return points; let far = 0, at = 0; for (let i = 1; i < points.length - 1; i++) { const d = toSegment(points[i], points[0], points.at(-1)); if (d > far) { far = d; at = i; } } return far > tolerance ? [...keep(points.slice(0, at + 1), tolerance).slice(0, -1), ...keep(points.slice(at), tolerance)] : [points[0], points.at(-1)]; };
    const points = keep(stroke, .06), parts = [new paper.Path.Circle({ center: points[0], radius: reach, insert: false })];
    for (let i = 1; i < points.length; i++) {
      const a = new paper.Point(points[i - 1]), b = new paper.Point(points[i]), along = b.subtract(a); if (along.length < 1e-6) continue;
      const side = along.normalize(reach).rotate(90), front = along.normalize(reach);
      const capsule = new paper.Path({ insert: false, segments: [a.add(side), a.subtract(front), a.subtract(side), b.subtract(side), b.add(front), b.add(side)] }); capsule.segments.forEach(s => s.clearHandles());
      const k = .5523; const set = (i, h1, h2) => { if (h1) capsule.segments[i].handleIn = h1; if (h2) capsule.segments[i].handleOut = h2; };
      set(0, null, front.multiply(-k)); set(1, side.multiply(k), side.multiply(-k)); set(2, front.multiply(-k), null); set(3, null, front.multiply(k)); set(4, side.multiply(-k), side.multiply(k)); set(5, front.multiply(k), null); capsule.closed = true;
      parts.push(capsule);
    }
    const join = (from, to) => { if (to - from < 2) return parts[from]; const middle = (from + to) >> 1; return join(from, middle).unite(join(middle, to)); };
    return join(0, parts.length);
  }
  function cutter(region) {
    const pens = partsOf(region).filter(path => path.segments.length > 1).map(path => ({ shape: 'pen', closed: true, pts: path.segments.map(({ point, handleIn, handleOut }) => ({ x: round(point.x), y: round(point.y), ...(handleIn.isZero() ? {} : { in: [round(handleIn.x), round(handleIn.y)] }), ...(handleOut.isZero() ? {} : { out: [round(handleOut.x), round(handleOut.y)] }) })) }));
    return { ...(pens.length === 1 ? pens[0] : { op: 'compound', children: pens.map((pen, i) => ({ ...pen, name: `Part ${i + 1}` })) }), name: 'Eraser', from: 'eraser' };
  }
  function cut(unit) {
    const { layer, parent, members, clear, closed } = unit, canvas = rubbed(unit.reach); let region = null;
    for (const place of unit.places) { const here = canvas.clone(); here.transform(place.inverted()); if (here.bounds.intersects(closed.bounds)) region = region ? region.unite(here) : here; }
    if (!region) return false;
    const size = item => partsOf(item).reduce((sum, path) => sum + path.area, 0), total = Math.abs(size(closed));
    if (clear ? unit.hit.every(Boolean) : Math.abs(size(closed.subtract(region))) < total * .04) { replace(layer, parent, members[0], []); for (const other of members.slice(1)) replace(layer, parent, other, []); return true; }
    let { into } = unit;
    if (!into) {
      const { alone } = unit; if (alone) pinOrigin(alone, core.rawBounds);
      into = { op: 'union', boolean: true, name: `Erased ${members[0].name || 'shape'}`, ...(alone ? Object.fromEntries(PLACE.filter(key => alone[key] != null).map(key => [key, alone[key]])) : {}) };
      const inner = members.map(member => alone ? omit(member, PLACE) : member); replace(layer, parent, members[0], [into]); for (const other of members.slice(1)) replace(layer, parent, other, []); into.children = inner;
    } else pinOrigin(into, core.rawBounds);
    const top = into.children.at(-1);
    if (top.from === 'eraser' && into.children.length > 1 && (top.edge === 'open') === !!clear && !top.hidden && !top.transform) { const before = core.evalNode(top).closed; into.children.pop(); if (before) region = region.unite(before); }
    into.children.push(cutter(region)); setOperation(into, into.children.length - 1, 'cut'); if (clear) into.children.at(-1).edge = 'open';
    return true;
  }
  return {
    add, get stroke() { return stroke; }, get fused() { return onFused; },
    /** the outlines, on the canvas, of the areas that will get a cut */
    areas: () => units.filter(unit => unit.touched && unit.kind === 'area').flatMap(unit => unit.outlines ||= unit.places.map(place => { const shown = unit.closed.clone(); shown.transform(place); return core.itemD(shown); })),
    /** where lines will go, on the canvas: runs of points with the thickness of their line */
    marks() {
      const out = [];
      for (const unit of units) if (unit.touched && unit.kind === 'line') for (const shown of unit.shown) { let run = null; for (let i = 0; i <= shown.length; i++) if (i < shown.length && unit.hit[i]) (run ||= []).push(shown[i]); else if (run) { out.push({ width: 2 * (unit.reach - radius), points: run }); run = null; } }
      return out;
    },
    /** changes the glyph; true when something was erased */
    apply() {
      let changed = false;
      for (const unit of units) if (unit.touched) { if (unit.kind === 'line') { if (unit.hit.some(Boolean)) { divide(unit); changed = true; } } else changed = cut(unit) || changed; }
      if (changed) glyph.layers = glyph.layers.filter(layer => layer.node && !(layer.node.children && !layer.node.children.length));
      return changed;
    },
  };
}
