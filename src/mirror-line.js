/** Mirror-line geometry in the coordinate space supplied by its caller. */
import { hasArray } from './array.js';
import { carryLooks } from './corner-treatment.js';
import { penPath, slicePen } from './pen-slice.js';

const ON = 1e-3, r4 = v => Math.round(v * 1e4) / 1e4;
/** the direction of a mirror line; 'x' mirrors left and right, so its line stands upright until it is turned clockwise */
export function lineDirection(mirror, angle = 0) { const t = angle * Math.PI / 180; return mirror === 'y' ? { x: Math.cos(t), y: Math.sin(t) } : { x: Math.sin(t), y: -Math.cos(t) }; }
/** where a line through a point leaves the icon's square, `by` units outside it: the upper or left end first */
export function lineEnds({ x, y }, dir, by = .3) {
  const reach = sign => Math.max(1, Math.min(...['x', 'y'].filter(k => Math.abs(dir[k]) > 1e-9).map(k => { const v = dir[k] * sign; return ((v > 0 ? 24 + by : -by) - { x, y }[k]) / v; })));
  const ends = [1, -1].map(sign => { const t = reach(sign) * sign; return { x: x + dir.x * t, y: y + dir.y * t }; }); return Math.abs(dir.x) > Math.abs(dir.y) && dir.x > 0 ? ends.reverse() : ends;
}

export function createMirrorLine(core, paper) {
  const mirrored = (glyph, layer) => layer.symmetry !== false && !!glyph.symmetry?.mirror && !glyph.symmetry.off && (glyph.symmetry.rotate || 1) <= 1;
  /** for each line of the mirror, the signed distance of a point from it */
  const distances = sym => { const a = core.axisOf(sym); return [...sym.mirror].map(way => { const d = lineDirection(way, a.angle), n = { x: -d.y, y: d.x }; return { n, of: p => (p.x - a.x) * n.x + (p.y - a.y) * n.y }; }); };
  /** the point on the line when it is closer than `reach`, otherwise the same point */
  function land(sym, point, reach) {
    let at = point; for (const { n, of } of distances(sym)) { const d = of(at); if (Math.abs(d) < reach) at = { x: r4(at.x - d * n.x), y: r4(at.y - d * n.y) }; } return at;
  }
  /** For a shape under one-sided mirroring: how far a point is into the part that is cut away. Null when nothing of it is cut. */
  function cutOff(glyph, layer, node) {
    const sym = glyph.symmetry; if (!mirrored(glyph, layer) || !core.oneSide(sym)) return null;
    let found = null; core.eachFold(core.mirroredPart(layer, glyph), new paper.Matrix(), (n, space) => { if (n === node) { const sign = !n.beforeMirror && core.middlePast(sym, n, space) > ON ? -1 : 1; found = p => core.pastMirror(sym, p) * sign; } return n; }); return found;
  }
  /** Shortens an open path whose ends are past the line to where it meets the line. `matrix`: from the path to the icon. */
  function trim(node, cut, matrix) {
    if (!cut || node?.shape !== 'pen' || node.closed || node.pts.length < 2 || hasArray(node)) return false;
    const path = penPath(paper, node), shown = path.clone({ insert: false }); shown.transform(new paper.Matrix(...matrix));
    const past = [shown.firstSegment, shown.lastSegment].map(({ point }) => cut(point) > ON); if (!past.some(Boolean)) return false;
    // The line is where the distance changes its sign; two points on either side of it show where it runs.
    const crossings = shown.curves.flatMap((curve, i) => roots(t => cut(curve.getPointAtTime(t))).map(t => i + t)); if (!crossings.length) return false;
    const from = past[0] ? crossings[0] : 0, to = past[1] ? crossings.at(-1) : path.curves.length, { pts, tags, length } = slicePen(paper, path, node.roundingAnchors, from, to); if (!(length > .05)) return false;
    node.pts = carryLooks(node.pts, pts); if (Array.isArray(node.roundingAnchors)) node.roundingAnchors = tags; return true;
  }
  /** how much of the move `by`, from 0 to 1, the ends of an open path among `indices` can make before one of them meets the line */
  function room(node, indices, cut, matrix, by) {
    if (!cut || node?.shape !== 'pen' || node.closed || hasArray(node)) return 1; const m = new paper.Matrix(...matrix);
    return Math.min(1, ...[0, node.pts.length - 1].filter(i => indices.includes(i)).map(i => {
      const p = m.transform(new paper.Point(node.pts[i].x, node.pts[i].y)), past = t => cut({ x: p.x + by.x * t, y: p.y + by.y * t }); if (past(0) > ON || past(1) <= ON) return 1;
      let low = 0, high = 1; for (let k = 0; k < 40; k++) { const mid = (low + high) / 2; if (past(mid) > 0) high = mid; else low = mid; } return low;
    }));
  }
  function roots(f) {
    const out = [], N = 32; let a = 0, fa = f(0);
    for (let k = 1; k <= N; k++) {
      const b = k / N, fb = f(b);
      if (fa > 0 !== fb > 0) { let lo = a, hi = b; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (f(mid) > 0 === fa > 0) lo = mid; else hi = mid; } out.push((lo + hi) / 2); }
      a = b; fa = fb;
    }
    return out;
  }
  /**
   * What happens at the line. `merged` and `apart`: where halves meet on it, with merging on or off. `near`: open ends within
   * `reach(layer)` of it that are shown, each {node, index, x, y, to}; `to` is where it would land, in the space of its path.
   */
  function joints(glyph, reach) {
    const sym = glyph.symmetry, on = [], near = [];
    for (const layer of glyph.layers) {
      if (!mirrored(glyph, layer) || layer.visible === false) continue;
      const lines = distances(sym), part = core.mirroredPart(layer, glyph), { open } = core.halfOf(core.evalNode(core.foldNode(part, sym)), sym);
      for (const path of open) {
        if (path.closed || lines.some(({ of }) => path.segments.every(({ point }) => Math.abs(of(point)) <= ON))) continue;
        for (const { point } of [path.firstSegment, path.lastSegment]) if (lines.some(({ of }) => Math.abs(of(point)) <= ON) && !on.some(p => Math.hypot(p.x - point.x, p.y - point.y) <= ON)) on.push({ x: point.x, y: point.y });
      }
      core.eachFold(part, new paper.Matrix(), (n, space) => {
        if (n.shape !== 'pen' || n.closed || hasArray(n) || n.beforeMirror || n.pts.length < 2) return n;
        const cut = cutOff(glyph, layer, n), M = space.clone().append(core.spaceOf(n));
        for (const index of [0, n.pts.length - 1]) {
          const at = M.transform(new paper.Point(n.pts[index].x, n.pts[index].y)), d = Math.min(...lines.map(({ of }) => Math.abs(of(at)))); if (d <= ON || d >= reach(layer) || cut?.(at) > 0) continue;
          const to = M.inverted().transform(new paper.Point(land(sym, at, reach(layer)))); near.push({ node: n, index, x: at.x, y: at.y, to: { x: r4(to.x), y: r4(to.y) } });
        }
        return n;
      });
    }
    return { merged: sym?.join === false ? [] : on, apart: sym?.join === false ? on : [], near };
  }
  /** Joints for one item's raw form. `matrix` maps that form's mirror space to the canvas. */
  function itemJoints(node, sym, matrix, reach) {
    if (!sym?.mirror || sym.off || (sym.rotate || 1) > 1) return { merged: [], apart: [], near: [] };
    const source = { ...node, symmetry: undefined, transform: undefined, array: undefined, pulses: undefined }, lines = distances(sym), on = [], near = [], M = new paper.Matrix(...matrix);
    const half = core.halfOf(core.evalNode(source), sym), cut = itemCut(node, sym, matrix);
    for (const path of half.open) {
      if (path.closed || lines.some(({ of }) => path.segments.every(({ point }) => Math.abs(of(point)) <= ON))) continue;
      for (const { point } of [path.firstSegment, path.lastSegment]) if (lines.some(({ of }) => Math.abs(of(point)) <= ON) && !on.some(p => Math.hypot(p.x - point.x, p.y - point.y) <= ON)) { const shown = M.transform(point); on.push({ x: shown.x, y: shown.y }); }
    }
    core.eachFold(source, new paper.Matrix(), (part, space) => {
      if (part.shape !== 'pen' || part.closed || hasArray(part) || part.beforeMirror || part.pts.length < 2) return part;
      const actual = part === source ? node : part, at = space.clone().append(core.spaceOf(part));
      for (const index of [0, part.pts.length - 1]) {
        const raw = at.transform(new paper.Point(part.pts[index].x, part.pts[index].y)), shown = M.transform(raw), d = Math.min(...lines.map(({ of }) => Math.abs(of(raw)))); if (d <= ON || d >= reach || cut?.(shown) > ON) continue;
        const to = at.inverted().transform(new paper.Point(land(sym, raw, reach))); near.push({ node: actual, index, x: shown.x, y: shown.y, to: { x: r4(to.x), y: r4(to.y) } });
      }
      return part;
    });
    return { merged: sym.join === false ? [] : on, apart: sym.join === false ? on : [], near };
  }
  /** How far a canvas point lies into the half discarded by an item's cut mirror. */
  function itemCut(node, sym, matrix) {
    if (!sym?.half || !sym.mirror) return null;
    const source = { ...node, symmetry: undefined, transform: undefined, array: undefined, pulses: undefined }, lines = distances(sym), half = core.halfOf(core.evalNode(source), sym), points = [...(half.closed ? half.closed.children || [half.closed] : []), ...half.open].flatMap(path => path.segments.map(segment => segment.point));
    let chosen = null; for (const point of points) { const value = lines[0].of(point); if (Math.abs(value) > ON) { chosen = Math.sign(value); break; } }
    if (!chosen) return null;
    const Mi = new paper.Matrix(...matrix).inverted(); return point => -chosen * lines[0].of(Mi.transform(new paper.Point(point.x, point.y)));
  }
  return { land, cutOff, trim, room, joints, itemJoints, itemCut };
}
