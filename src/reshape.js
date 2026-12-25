/** Drawing over a line: the part between where the stroke leaves the line and where it comes back takes the form that was drawn. */
import { carryLooks } from './corner-treatment.js';
import { fitStroke, smoothJoin } from './freehand.js';
import { penPath, slicePen } from './pen-slice.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/** the nearest place on a path; an anchor close by is used itself, so that no second one is put beside it */
function placeOn(path, p, reach) {
  const at = path.getNearestLocation([p.x, p.y]); let place = at.index + at.time;
  const near = path.segments.reduce((best, s, i) => { const d = s.point.getDistance(at.point); return d < best.d ? { d, i } : best; }, { d: Math.min(.5, reach), i: -1 });
  if (near.i >= 0) place = near.i;
  const { x, y } = near.i >= 0 ? path.segments[near.i].point : at.point; return { place, x, y, far: at.point.getDistance([p.x, p.y]) };
}
/**
 * Changes the anchors of `node`, a Pen path, to follow `points`, a stroke in the node's own space that starts on the line. An
 * open line that the stroke does not come back to gets a new end. `pts` replaces the smoothed stroke, for a held line or arc.
 * Returns false, with nothing changed, when there is nothing to do: a closed shape has to be met again.
 */
export function reshape(paper, node, points, { reach, snap = p => p, pts = null }) {
  const path = penPath(paper, node), count = path.curves.length, tags = node.roundingAnchors, start = placeOn(path, points[0], reach), end = placeOn(path, points.at(-1), reach), met = end.far <= reach * 1.5;
  if (node.closed && (!met || distance(start, end) < .5)) return false;
  const ends = met ? [start, end] : [start, null], own = ends.filter(Boolean), exact = p => own.find(q => distance(p, q) < 1e-3) || snap(p);
  const drawn = [start, ...points.slice(1, met ? -1 : undefined), ...(met ? [end] : [])].map(({ x, y }) => ({ x, y }));
  let fresh = pts ? structuredClone(pts) : fitStroke(drawn, { snap: exact }); if (!fresh) return false;
  Object.assign(fresh[0], { x: start.x, y: start.y }); if (met) Object.assign(fresh.at(-1), { x: end.x, y: end.y });
  const turned = () => fresh = fresh.toReversed().map(({ in: a, out: b, ...p }) => ({ ...p, ...(b ? { in: b } : {}), ...(a ? { out: a } : {}) }));
  const slice = (from, to) => to - from > 1e-6 ? slicePen(paper, path, tags, from, to) : null; let before = null, after = null;
  const keep = place => Number.isInteger(place) && tags?.includes(place % path.segments.length);
  if (node.closed) {
    // Two ways lead from one end to the other; the stroke replaces the one it runs along.
    const [a, b] = [start.place % count, end.place % count], ways = [[a, b < a ? b + count : b], [b, a < b ? a + count : a]], middle = [.25, .5, .75].map(t => drawn[Math.floor((drawn.length - 1) * t)]);
    const far = ([from, to]) => { const part = penPath(paper, { pts: slice(from, to).pts }); return middle.reduce((sum, p) => sum + part.getNearestPoint([p.x, p.y]).getDistance([p.x, p.y]), 0); };
    if (far(ways[0]) <= far(ways[1])) after = slice(...ways[1]); else { turned(); after = slice(...ways[0]); }
  } else if (met) {
    if (Math.abs(start.place - end.place) < 1e-6) return false;
    if (end.place < start.place) turned();
    before = slice(0, Math.min(start.place, end.place)); after = slice(Math.max(start.place, end.place), count);
  } else {
    const ahead = path.getTangentAt(path.getOffsetOf(path.getNearestPoint([start.x, start.y]))), first = drawn.find(p => distance(p, start) > .8) || drawn.at(-1);
    const forward = start.place < 1e-6 ? false : start.place > count - 1e-6 ? true : ahead.x * (first.x - start.x) + ahead.y * (first.y - start.y) >= 0;
    if (forward) before = slice(0, start.place); else { turned(); after = slice(start.place, count); }
  }
  const out = [], kept = [];
  const add = (part, own) => {
    if (!part) return; const at = out.length ? out.length - 1 : 0;
    if (out.length) { const joint = out.at(-1), next = part[0]; if (next.out) joint.out = next.out; else delete joint.out; Object.assign(joint, smoothJoin(joint.in, joint.out) || {}); }
    out.push(...(out.length ? part.slice(1) : part).map(p => ({ ...p }))); for (const i of own) kept.push(at + i);
  };
  if (before) { add(before.pts, before.tags); if (keep(0)) kept.push(0); }
  if (keep(before ? Math.min(start.place, met ? end.place : Infinity) : NaN)) kept.push(before.pts.length - 1);
  add(fresh, []); const seam = out.length - 1; add(after?.pts, after?.tags || []);
  if (after && !node.closed) { if (keep(met ? Math.max(start.place, end.place) : start.place)) kept.push(seam); if (keep(count)) kept.push(out.length - 1); }
  if (node.closed) {
    const last = out.pop(); if (last.in) out[0].in = last.in; else delete out[0].in; Object.assign(out[0], smoothJoin(out[0].in, out[0].out) || {});
    if (keep(start.place)) kept.push(far0(start, out)); if (keep(end.place)) kept.push(far0(end, out));
  }
  if (out.length < 2) return false;
  node.pts = carryLooks(node.pts, out); if (Array.isArray(tags)) node.roundingAnchors = [...new Set(kept)].filter(i => i >= 0 && i < out.length).sort((a, b) => a - b);
  return true;
}
const far0 = (p, pts) => pts.findIndex(q => distance(p, q) < 1e-3);
