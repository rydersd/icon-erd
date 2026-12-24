/**
 * Turns what a hand drew into a Pen path: straight parts, corners and smooth curves. A curve gets its anchors where it is
 * furthest out, with level and upright handles, as curves in icons and type are usually drawn. Lengths are icon units.
 */
import { toPts } from './pen-slice.js';

const STEP = .2, NEAR = 2, FAR = 4; // corners are looked for over .4 and .8 units, so a small loop is not one
const FIT = .16, STRAIGHT = .22, OUT = .35;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), lengthOf = points => points.reduce((sum, p, i) => i ? sum + distance(p, points[i - 1]) : 0, 0);
const turn = (a, b, c) => { const v = [b.x - a.x, b.y - a.y], w = [c.x - b.x, c.y - b.y]; return Math.abs(Math.atan2(v[0] * w[1] - v[1] * w[0], v[0] * w[0] + v[1] * w[1])) * 180 / Math.PI; };
const toChord = (p, a, b) => { const l = distance(a, b); return l < 1e-6 ? distance(p, a) : Math.abs((b.x - a.x) * (a.y - p.y) - (a.x - p.x) * (b.y - a.y)) / l; };
const same = p => p, tidy = v => Math.round(v * 1e4) / 1e4;

/** points at even distances, first and last kept */
function even(points, step = STEP) {
  const total = lengthOf(points), count = Math.max(1, Math.round(total / step)), gap = total / count, out = [points[0]]; let passed = 0, next = gap;
  for (let i = 1; i < points.length && out.length < count; i++) {
    const a = points[i - 1], b = points[i], l = distance(a, b);
    while (l > 0 && passed + l >= next - 1e-9 && out.length < count) { const t = (next - passed) / l; out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }); next += gap; }
    passed += l;
  }
  out.push(points.at(-1)); return out;
}
/** the same points without the tremor of a hand; the ends stay */
function calm(points, passes = 3, closed = false) {
  let q = points; const n = q.length;
  for (let pass = 0; pass < passes; pass++) q = q.map((p, i) => { if (!closed && (!i || i === n - 1)) return p; const a = q[(i - 1 + n) % n], b = q[(i + 1) % n]; return { x: (a.x + 2 * p.x + b.x) / 4, y: (a.y + 2 * p.y + b.y) / 4 }; });
  return q;
}
/** where the stroke is back at its start, as an index, or -1; what was drawn past it is to be left out */
export function closesAt(points, reach) {
  const total = lengthOf(points); if (total < reach * 4) return -1;
  let left = 0, best = -1, nearest = reach;
  for (let i = points.length - 1; i > 0 && left <= Math.min(total / 4, 2.5); i--) { const d = distance(points[i], points[0]); if (d < nearest) { nearest = d; best = i; } left += distance(points[i], points[i - 1]); }
  return best;
}
function corners(q, closed) {
  const n = q.length, at = i => q[closed ? (i + n) % n : i], sharp = [];
  for (let i = closed ? 0 : NEAR; i < (closed ? n : n - NEAR); i++) {
    const far = closed ? FAR : Math.min(FAR, i, n - 1 - i), wide = turn(at(i - far), at(i), at(i + far)); sharp[i] = wide > 50 && turn(at(i - NEAR), at(i), at(i + NEAR)) > 35 ? wide : 0;
  }
  const out = []; for (let i = 0; i < n; i++) { if (!sharp[i]) continue; let top = true; for (let k = -FAR; k <= FAR; k++) { const j = closed ? (i + k + n) % n : i + k, other = sharp[j] || 0; if (other > sharp[i] || other === sharp[i] && k < 0) top = false; } if (top) out.push(i); }
  return out;
}
const unit = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
/** the direction a run of points sets off in */
function heading(q) {
  const a = q[0], near = q[Math.min(NEAR + 1, q.length - 1)], far = q[Math.min(2 * NEAR + 2, q.length - 1)], u = unit(near.x - a.x, near.y - a.y), v = unit(far.x - a.x, far.y - a.y); return unit(2 * u[0] - v[0], 2 * u[1] - v[1]);
}
/** one curve through a run of points with the given directions at its ends (u away from the first point, v back from the last), and how far off it is */
function oneCurve(q, u, v) {
  const a = q[0], b = q.at(-1), n = q.length, total = lengthOf(q); let t = [0], best = null;
  for (let i = 1; i < n; i++) t.push(t[i - 1] + distance(q[i], q[i - 1]) / total);
  for (let round = 0; round < 5; round++) {
    let c00 = 0, c01 = 0, c11 = 0, x0 = 0, x1 = 0; const uv = u[0] * v[0] + u[1] * v[1];
    for (let i = 0; i < n; i++) { const s = t[i], z = 1 - s, b1 = 3 * z * z * s, b2 = 3 * z * s * s, k0 = z * z * z + b1, k1 = s * s * s + b2, dx = q[i].x - a.x * k0 - b.x * k1, dy = q[i].y - a.y * k0 - b.y * k1; c00 += b1 * b1; c01 += b1 * b2 * uv; c11 += b2 * b2; x0 += b1 * (u[0] * dx + u[1] * dy); x1 += b2 * (v[0] * dx + v[1] * dy); }
    const det = c00 * c11 - c01 * c01; let l = (x0 * c11 - x1 * c01) / det, m = (x1 * c00 - x0 * c01) / det; const chord = distance(a, b);
    if (!(l > chord * .05) || !(m > chord * .05) || l > total || m > total) l = m = total / 3;
    const p1 = { x: a.x + u[0] * l, y: a.y + u[1] * l }, p2 = { x: b.x + v[0] * m, y: b.y + v[1] * m }; let off = 0, worst = 0;
    const next = t.map((s, i) => {
      const z = 1 - s, x = z * z * z * a.x + 3 * z * z * s * p1.x + 3 * z * s * s * p2.x + s * s * s * b.x, y = z * z * z * a.y + 3 * z * z * s * p1.y + 3 * z * s * s * p2.y + s * s * s * b.y, d = Math.hypot(x - q[i].x, y - q[i].y); if (d > off) { off = d; worst = i; }
      const dx = 3 * (z * z * (p1.x - a.x) + 2 * z * s * (p2.x - p1.x) + s * s * (b.x - p2.x)), dy = 3 * (z * z * (p1.y - a.y) + 2 * z * s * (p2.y - p1.y) + s * s * (b.y - p2.y)), speed = dx * dx + dy * dy;
      return i && i < n - 1 && speed > 1e-9 ? Math.max(0, Math.min(1, s - ((x - q[i].x) * dx + (y - q[i].y) * dy) / speed)) : s;
    });
    if (!best || off < best.off) best = { off, worst, out: [u[0] * l, u[1] * l], in: [v[0] * m, v[1] * m] }; t = next;
  }
  return best;
}
/** where a run is furthest out in x or y, as [index, direction]; small waves do not count */
function outermost(q) {
  const found = [];
  for (const [key, across] of [['x', 'y'], ['y', 'x']]) {
    let high = 0, low = 0, going = 0;
    for (let i = 1; i < q.length; i++) {
      if (q[i][key] > q[high][key]) high = i; if (q[i][key] < q[low][key]) low = i;
      if (going >= 0 && q[high][key] - q[i][key] > OUT) { if (going) found.push([high, across]); going = -1; low = i; high = i; }
      else if (going <= 0 && q[i][key] - q[low][key] > OUT) { if (going) found.push([low, across]); going = 1; high = i; low = i; }
      if (!going && Math.max(q[high][key] - q[0][key], q[0][key] - q[low][key]) > OUT) going = q[i][key] > q[0][key] ? 1 : -1;
    }
  }
  const out = []; for (const at of found.sort((a, b) => a[0] - b[0])) if (at[0] > FAR && at[0] < q.length - 1 - FAR && (!out.length || at[0] - out.at(-1)[0] > FAR)) out.push(at);
  return out.map(([i, across]) => { const d = (q[i + 1][across] - q[i - 1][across]) < 0 ? -1 : 1; return [i, across === 'x' ? [d, 0] : [0, d]]; });
}
/** the anchors of a curved run; first and last give fixed directions at its ends */
function curvePts(q, first = heading(q), last = heading(q.toReversed())) {
  const out = [{ x: q[0].x, y: q[0].y }];
  const span = (from, to, u, v, depth) => {
    const run = q.slice(from, to + 1), curve = oneCurve(run, u, v), at = from + Math.max(2, Math.min(run.length - 3, curve.worst));
    if (curve.off > FIT && depth < 4 && run.length > 2 * FAR) { const d = unit(q[at + 2].x - q[at - 2].x, q[at + 2].y - q[at - 2].y); span(from, at, u, [-d[0], -d[1]], depth + 1); span(at, to, d, v, depth + 1); return; }
    out.at(-1).out = curve.out.map(tidy); out.push({ x: q[to].x, y: q[to].y, in: curve.in.map(tidy) });
  };
  const stops = [[0, first], ...outermost(q), [q.length - 1, [-last[0], -last[1]]]];
  for (let k = 1; k < stops.length; k++) span(stops[k - 1][0], stops[k][0], stops[k - 1][1], [-stops[k][1][0], -stops[k][1][1]], 0);
  return out;
}
/** makes the curve go through an anchor without a kink when it nearly does */
export function smoothJoin(before, after, limit = 40) {
  if (!before || !after) return null;
  const a = Math.hypot(...before), b = Math.hypot(...after); if (a < 1e-6 || b < 1e-6) return null;
  const u = [-before[0] / a, -before[1] / a], v = [after[0] / b, after[1] / b]; if (Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) * 180 / Math.PI > limit) return null;
  const s = [u[0] + v[0], u[1] + v[1]], l = Math.hypot(...s), r = x => Math.round(x * 1e4) / 1e4; return { in: [r(-s[0] / l * a), r(-s[1] / l * a)], out: [r(s[0] / l * b), r(s[1] / l * b)] };
}
/** the anchors of a stroke, or null when it is too small; snap(point, corner) moves the anchors, `closed` joins the last to the first */
export function fitStroke(points, { closed = false, snap = same } = {}) {
  let line = points.filter((p, i) => !i || distance(p, points[i - 1]) > 1e-3); if (line.length < 2 || lengthOf(line) < .5) return null;
  if (closed && distance(line[0], line.at(-1)) > 1e-3) line = [...line, line[0]];
  let q = even(line); if (closed) q = q.slice(0, -1);
  const found = corners(calm(q, 1, closed), closed), from = closed ? found[0] ?? q.reduce((top, p, i) => p.y < q[top].y ? i : top, 0) : 0, round = closed && !found.length; if (closed) q = [...q.slice(from), ...q.slice(0, from), q[from]];
  const breaks = [...new Set([0, ...found.map(i => i - from), q.length - 1])].sort((a, b) => a - b), out = [];
  for (let k = 1; k < breaks.length; k++) {
    const part = q.slice(breaks[k - 1], breaks[k] + 1), a = part[0], b = part.at(-1), straight = Math.max(...part.map(p => toChord(p, a, b))) < Math.max(STRAIGHT, distance(a, b) * .035);
    let pts = [{ x: a.x, y: a.y }, { x: b.x, y: b.y }];
    if (round) { const wide = [...q.slice(-1 - FAR, -1), ...q, ...q.slice(1, 1 + FAR)], still = calm(wide).slice(FAR, -FAR), d = still[1].x < still.at(-2).x ? -1 : 1; pts = curvePts(still, [d, 0], [-d, 0]); }
    else if (!straight) pts = curvePts(calm(part));
    if (out.length && pts[0].out) out.at(-1).out = pts[0].out;
    out.push(...(out.length ? pts.slice(1) : pts));
  }
  if (closed && out.length > 2) {
    const last = out.pop(); if (last.in) out[0].in = last.in;
  }
  const pts = []; for (const p of out) { const { x, y } = snap(p), next = { ...p, x: Math.round(x * 1e4) / 1e4, y: Math.round(y * 1e4) / 1e4 }, before = pts.at(-1); if (before && distance(before, next) < 1e-3) { if (next.out) before.out = next.out; else delete before.out; continue; } pts.push(next); }
  if (closed) { while (pts.length > 1 && distance(pts[0], pts.at(-1)) < 1e-3) { const last = pts.pop(); if (last.in) pts[0].in = last.in; } if (pts.length < 3 && !(pts.length === 2 && pts.some(p => p.in || p.out))) return null; }
  return pts.length > 1 ? pts : null;
}

// ---------- hold: the clean shape a stroke is meant to be ----------
function circleThrough(q) { // least squares
  const n = q.length, mx = q.reduce((s, p) => s + p.x, 0) / n, my = q.reduce((s, p) => s + p.y, 0) / n; let uu = 0, vv = 0, uv = 0, a = 0, b = 0;
  for (const p of q) { const u = p.x - mx, v = p.y - my, z = u * u + v * v; uu += u * u; vv += v * v; uv += u * v; a += u * z; b += v * z; }
  const det = uu * vv - uv * uv; if (Math.abs(det) < 1e-6) return null;
  const x = (a * vv - b * uv) / det / 2, y = (b * uu - a * uv) / det / 2; return { x: mx + x, y: my + y, r: Math.sqrt(x * x + y * y + (uu + vv) / n) };
}
/** an arc from a to b whose middle is `bulge` times the chord away from it */
function arcPts(paper, a, b, bulge) {
  const middle = { x: (a.x + b.x) / 2 - (b.y - a.y) * bulge, y: (a.y + b.y) / 2 + (b.x - a.x) * bulge };
  try { return toPts(new paper.Path.Arc({ from: [a.x, a.y], through: [middle.x, middle.y], to: [b.x, b.y], insert: false }).segments); } catch { return null; }
}
/**
 * The clean shape, or null when the stroke is none. node(from, to) gives it as a recipe node on the canvas after the Pencil moved
 * from `from`, where it was held, to `to`. With `open` only a line or an arc is looked for.
 */
export function recognize(paper, points, { snap = same, step = 0, open = false } = {}) {
  const q = calm(even(points), 4), total = lengthOf(q); if (total < 1.5) return null;
  const a = q[0], b = q.at(-1), chord = distance(a, b), to = (v, by = step) => by ? Math.round(v / by) * by : Math.round(v * 100) / 100, end = (from, now) => snap({ x: b.x + now.x - from.x, y: b.y + now.y - from.y });
  if (Math.max(...q.map(p => toChord(p, a, b))) < Math.max(.35, chord * .07) && chord > total * .85) return { kind: 'line', node: (from, now) => ({ shape: 'pen', closed: false, pts: [snap(a), end(from, now)] }) };
  if (!open && chord < Math.max(1.5, total * .18)) {
    const xs = q.map(p => p.x), ys = q.map(p => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; if (w < 1 || h < 1) return null;
    const mean = f => q.reduce((sum, p) => sum + f(p), 0) / q.length, round = mean(p => Math.abs(Math.hypot((p.x - cx) / (w / 2), (p.y - cy) / (h / 2)) - 1)), square = mean(p => Math.min(p.x - x0, x1 - p.x, p.y - y0, y1 - p.y)) / (Math.min(w, h) / 2);
    if (Math.min(round, square) > .13) return null;
    if (round < square) {
      const c = snap({ x: cx, y: cy }), more = (from, now) => distance(c, now) - distance(c, from), size = v => Math.max(step / 2 || .5, to(v, step / 2));
      if (Math.max(w, h) / Math.min(w, h) < 1.22) return { kind: 'circle', node: (from, now) => ({ shape: 'circle', cx: c.x, cy: c.y, r: size((w + h) / 4 + more(from, now)) }) };
      return { kind: 'ellipse', node: (from, now) => { const by = Math.max(.1, 1 + more(from, now) / (Math.max(w, h) / 2)); return { shape: 'ellipse', cx: c.x, cy: c.y, rx: size(w / 2 * by), ry: size(h / 2 * by) }; } };
    }
    return { kind: 'rect', node(from, now) { // the corner nearest to the Pencil follows it, the one across stays
      const left = from.x < cx, top = from.y < cy, dx = now.x - from.x, dy = now.y - from.y, p = snap({ x: x0 + (left ? dx : 0), y: y0 + (top ? dy : 0) }), r = snap({ x: x1 + (left ? 0 : dx), y: y1 + (top ? 0 : dy) }), least = step || .5;
      const x = Math.min(p.x, r.x), y = Math.min(p.y, r.y); return { shape: 'rect', x, y, w: Math.max(least, Math.round(Math.abs(r.x - p.x) * 1e4) / 1e4), h: Math.max(least, Math.round(Math.abs(r.y - p.y) * 1e4) / 1e4) };
    } };
  }
  const circle = circleThrough(q); if (!circle || circle.r > 60) return null;
  const turned = q.reduce((sum, p, i) => { if (!i) return 0; const o = q[i - 1]; return sum + Math.atan2((o.x - circle.x) * (p.y - circle.y) - (o.y - circle.y) * (p.x - circle.x), (o.x - circle.x) * (p.x - circle.x) + (o.y - circle.y) * (p.y - circle.y)); }, 0);
  if (Math.max(...q.map(p => Math.abs(distance(p, circle) - circle.r))) > Math.max(.4, circle.r * .12) || Math.abs(turned) > 5.8 || chord < .5) return null;
  const bulge = -Math.tan(turned / 4) / 2;
  return { kind: 'arc', node(from, now) { const p = snap(a), r = end(from, now), pts = distance(p, r) > .1 && arcPts(paper, p, r, bulge); return pts ? { shape: 'pen', closed: false, pts } : null; } };
}
