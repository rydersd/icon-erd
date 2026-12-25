/**
 * Edges: the lines between two neighboring anchors of Pen paths. An edge is `{ node, index, M }`: it runs from anchor `index`
 * to the next one, and M takes the path to the canvas. Everything is measured on the canvas, so paths that are turned or
 * scaled work together. Nothing stays behind in the recipe: the anchors move once.
 */
const r4 = v => Math.round(v * 1e4) / 1e4 || 0;
const minus = (a, b) => ({ x: a.x - b.x, y: a.y - b.y }), plus = (a, v, by = 1) => ({ x: a.x + v.x * by, y: a.y + v.y * by }), size = v => Math.hypot(v.x, v.y);
const cross = (a, b) => a.x * b.y - a.y * b.x, dot = (a, b) => a.x * b.x + a.y * b.y, unit = v => { const l = size(v); return l > 1e-9 ? { x: v.x / l, y: v.y / l } : null; };
const at = (M, p) => ({ x: M[0] * p.x + M[2] * p.y + M[4], y: M[1] * p.x + M[3] * p.y + M[5] }), along = (M, [x, y]) => ({ x: M[0] * x + M[2] * y, y: M[1] * x + M[3] * y });
const inverse = ([a, b, c, d, e, f]) => { const k = a * d - b * c; return [d / k, -b / k, -c / k, a / k, (c * f - d * e) / k, (b * e - a * f) / k]; };
const DEGREE = Math.PI / 180, STEEP = Math.sin(15 * DEGREE), EXACT = 1e-4;

export const edgeCount = node => node.closed ? node.pts.length : node.pts.length - 1;
export const edgeEnds = (node, index) => [index, (index + 1) % node.pts.length];
/** an edge as it is on the canvas: its two ends, its curve handles, and its length and angle (0 to 180 degrees, counterclockwise) */
export function edgeLine({ node, index, M }) {
  const [i, j] = edgeEnds(node, index), p = node.pts[i], q = node.pts[j], a = at(M, p), b = at(M, q), v = minus(b, a), angle = Math.atan2(-v.y, v.x) / DEGREE;
  return { a, b, out: p.out ? plus(a, along(M, p.out)) : a, in: q.in ? plus(b, along(M, q.in)) : b, curved: !!(p.out || q.in), length: size(v), angle: ((Math.round(angle * 100) / 100) % 180 + 180) % 180 };
}
/** the angle between two directions, 0 to 90 degrees */
export const between = (one, other) => { const [a, b] = [one, other].map(edgeLine).map(({ a, b }) => unit(minus(b, a))); return a && b ? Math.atan2(Math.abs(cross(a, b)), Math.abs(dot(a, b))) / DEGREE : 0; };
const wayOf = edge => { const { a, b } = edgeLine(edge); return unit(minus(b, a)); };

/** the direction of the line beside an end of the edge (0 its start, 1 its end), or null where the path stops */
function beside({ node, index, M }, end) {
  const n = node.pts.length, i = edgeEnds(node, index)[end], other = end ? i + 1 : i - 1; if (!node.closed && (other < 0 || other >= n) || n < 3) return null;
  const point = node.pts[i], arm = end ? point.out : point.in, next = node.pts[(other + n) % n]; return unit(arm && Math.hypot(...arm) > 1e-6 ? along(M, arm) : minus(at(M, next), at(M, point)));
}
/** Turns an edge to the direction `way`. `held` is an end that stays; otherwise a loose end does, or the middle. Ends move along the line beside them, so that line keeps its direction. */
function turn(edge, way, held = null) {
  const { node, index, M } = edge, line = edgeLine(edge), was = minus(line.b, line.a); if (!(line.length > 1e-6)) return; if (dot(way, was) < 0) way = { x: -way.x, y: -way.y };
  const sides = [beside(edge, 0), beside(edge, 1)], ends = [line.a, line.b]; if (held == null && !sides[0] !== !sides[1]) held = sides[0] ? 1 : 0;
  const pivot = held == null ? plus(line.a, was, .5) : ends[held];
  const place = end => {
    if (end === held) return ends[end]; const turned = plus(pivot, way, (end ? 1 : -1) * size(minus(ends[end], pivot))), side = sides[end], slope = side && cross(way, side); if (!side || Math.abs(slope) < STEEP) return turned;
    const slid = plus(ends[end], side, cross(way, minus(pivot, ends[end])) / slope); return size(minus(slid, ends[end])) > line.length ? turned : slid;
  };
  const next = [place(0), place(1)], now = minus(next[1], next[0]), back = inverse(M), scale = size(now) / line.length, turned = Math.atan2(cross(was, now), dot(was, now)), cos = Math.cos(turned) * scale, sin = Math.sin(turned) * scale;
  edgeEnds(node, index).forEach((i, end) => {
    const point = node.pts[i], arm = end ? 'in' : 'out', p = at(back, next[end]);
    if (point[arm]) { const v = along(M, point[arm]), w = along(back, [v.x * cos - v.y * sin, v.x * sin + v.y * cos]); point[arm] = [r4(w.x), r4(w.y)]; }
    point.x = r4(p.x); point.y = r4(p.y);
  });
}
/** the end of `edge` that is also an end of `other`, or null */
const shared = (edge, other) => { if (edge.node !== other.node) return null; const mine = edgeEnds(edge.node, edge.index), end = mine.findIndex(i => edgeEnds(other.node, other.index).includes(i)); return end < 0 ? null : end; };
const across = v => ({ x: -v.y, y: v.x }), off = (edge, way) => { const own = wayOf(edge); return own ? Math.abs(cross(own, way)) : 0; };
/** as good as it gets with anchors on four decimals */
const right = (edge, way) => off(edge, way) < Math.max(EXACT, 3e-4 / edgeLine(edge).length);
/** turns each [edge, square] to the direction of the first edge or square to it; moving one can turn its neighbor, so they are gone over until all are right */
function follow(first, list) {
  const way = wayOf(first); if (!way) return false; let changed = false;
  for (let pass = 0; pass < 6; pass++) { let again = false; for (const [edge, square] of list) { const wanted = square ? across(way) : way; if (right(edge, wanted)) continue; turn(edge, wanted, shared(edge, first)); changed = again = true; } if (!again) break; }
  return changed;
}
/** the first edge stays, the others become parallel to it; true when something moved */
export const makeParallel = ([first, ...others]) => follow(first, others.map(edge => [edge, false]));
/**
 * One edge becomes square to the lines beside it. Of several the first stays: a second becomes square to it, and of more each
 * goes to the closer of parallel and square. Returns { changed, ends }: at how many ends the angle is right, for one edge.
 */
export function makeSquare(edges) {
  const [edge, ...others] = edges;
  if (others.length) { const way = wayOf(edge); return { changed: !!way && follow(edge, others.map(other => [other, others.length === 1 || off(other, way) > Math.SQRT1_2]).sort((a, b) => a[1] - b[1])), ends: null }; }
  const sides = [beside(edge, 0), beside(edge, 1)].filter(Boolean); if (!sides.length) return { changed: false, ends: 0 };
  // Between sides that are not parallel only one angle can be right: the one that is closer already.
  const own = wayOf(edge), [side] = sides.toSorted((a, b) => Math.abs(dot(own, a)) - Math.abs(dot(own, b))), wanted = across(side), changed = !right(edge, wanted); if (changed) turn(edge, wanted);
  return { changed, ends: sides.filter(other => Math.abs(cross(other, side)) < .002).length, of: sides.length };
}

const SHORTEST = .1, SAME_WAY = Math.SQRT1_2;
/** an end of an edge that is pulled: where it is, the way the edge goes on there, and how far back it can go before the edge would turn over */
function pullOf({ node, index, M, end }) {
  const { a, b, out, in: into } = edgeLine({ node, index, M }), [from, own, far, start] = end ? [b, into, out, a] : [a, out, into, b];
  const way = [own, far, start].map(p => unit(minus(from, p))).find(Boolean); return way && { node, index, M, end, from, way, least: Math.min(0, SHORTEST - dot(minus(from, size(minus(from, own)) > 1e-6 ? start : size(minus(from, far)) > 1e-6 ? far : start), way)) };
}
/** the pulled end, then those of the other edges that face the same way and go with it; a point goes once, and no edge moves as a whole */
export function pulledWith(edge, others) {
  const first = pullOf(edge); if (!first) return []; const pulled = [first], taken = new Map([[edge.node, new Set(edgeEnds(edge.node, edge.index))]]);
  for (const other of others) {
    if (other.node === edge.node && other.index === edge.index) continue;
    const [best] = [0, 1].map(end => pullOf({ ...other, end })).filter(Boolean).sort((a, b) => dot(b.way, first.way) - dot(a.way, first.way)); if (!best || dot(best.way, first.way) < SAME_WAY) continue;
    const ends = edgeEnds(other.node, other.index), used = taken.get(other.node) || new Set(); if (used.has(ends[best.end])) continue; pulled.push(best); taken.set(other.node, new Set([...used, ...ends]));
  }
  return pulled;
}
/** the straight lines beside anchor `i` whose other end stays, as pulled ends: the anchor can go along any of them */
export function pullsAt(node, i, M, stays) {
  const n = node.pts.length, before = node.closed || i > 0 ? (i - 1 + n) % n : null, after = node.closed || i < n - 1 ? (i + 1) % n : null;
  const straight = index => !edgeLine({ node, index, M }).curved;
  return [before != null && stays(before) && straight(before) && pullOf({ node, index: before, M, end: 1 }), after != null && after !== before && stays(after) && straight(i) && pullOf({ node, index: i, M, end: 0 })].filter(Boolean);
}
/** points that move together along the line `first`; `from` is where each began. Each goes along a line of its own that has about that direction, one without such a line goes the same way */
export function slideWith(points, first) {
  return [first, ...points.filter(({ pulls }) => !pulls.includes(first)).map(({ node, index, M, pulls, from }) => {
    const [own] = pulls.toSorted((a, b) => Math.abs(dot(b.way, first.way)) - Math.abs(dot(a.way, first.way))), same = own ? dot(own.way, first.way) : 0;
    if (Math.abs(same) < SAME_WAY) return { node, index, M, end: 0, from, way: first.way, least: -Infinity };
    return same > 0 ? own : { ...own, way: { x: -own.way.x, y: -own.way.y }, least: -Infinity, most: -own.least };
  })];
}
/** moves the pulled ends `by` further than where they began, each along its own edge; returns how far they went */
export function extend(pulled, by) {
  by = Math.min(Math.max(by, ...pulled.map(({ least }) => least)), ...pulled.map(({ most = Infinity }) => most));
  for (const { node, index, M, end, from, way } of pulled) { const p = at(inverse(M), plus(from, way, by)), point = node.pts[edgeEnds(node, index)[end]]; point.x = r4(p.x); point.y = r4(p.y); }
  return by;
}

/** the paths that are left when these edges are gone; a single point is no path */
export function withoutEdges(node, indexes) {
  const gone = new Set(indexes), n = node.pts.length, { pts, roundingAnchors, ...rest } = node, start = node.closed ? (Math.min(...gone) + 1) % n : 0, runs = [[]];
  for (let k = 0; k < n; k++) { const i = (start + k) % n; runs.at(-1).push(i); if (gone.has(i) && k < n - 1) runs.push([]); }
  const base = (node.name || 'Line').replace(/ \d+$/, ''), kept = runs.filter(run => run.length > 1);
  return kept.map((run, k) => {
    const piece = { ...structuredClone(rest), closed: false, pts: run.map(i => structuredClone(pts[i])), ...(kept.length > 1 ? { name: `${base} ${k + 1}` } : {}) }, first = piece.pts[0], last = piece.pts.at(-1); delete first.in; delete last.out;
    for (const end of [first, last]) { delete end.corner; delete end.r; delete end.broken; } if (Array.isArray(roundingAnchors)) piece.roundingAnchors = roundingAnchors.map(i => run.indexOf(i)).filter(i => i > 0 && i < run.length - 1); return piece;
  });
}
