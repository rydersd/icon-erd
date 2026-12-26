// Turns a filled outline back into the lines it was drawn with. A coarse grid, thinned (Guo and Hall, 1989), only tells how the
// strokes hang together; where a line runs is then measured on the outline itself, in the middle between its two sides.
import paper from 'paper';

const r4 = v => Math.round(v * 1e4) / 1e4, sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y }), along = (p, d, t) => ({ x: p.x + d.x * t, y: p.y + d.y * t }), dot = (a, b) => a.x * b.x + a.y * b.y, cross = (a, b) => a.x * b.y - a.y * b.x, far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const unit = v => { const l = Math.hypot(v.x, v.y) || 1; return { x: v.x / l, y: v.y / l }; }, back = v => ({ x: -v.x, y: -v.y }), median = list => [...list].sort((a, b) => a - b)[list.length >> 1];
const EIGHT = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];

// ---------- the outline ----------
/** the outline as straight pieces, with its mean thickness; null when it holds no area */
function readOutline(d) {
  if (typeof d !== 'string' || !d || /nan|infinity/i.test(d)) return null;
  const path = new paper.CompoundPath({ pathData: d, fillRule: 'evenodd', insert: false });
  try {
    const rings = path.children.filter(ring => ring.segments.length > 1).map(ring => { ring.closed = true; ring.flatten(.01); return ring.segments.map(({ point }) => ({ x: point.x, y: point.y })); }), sides = [];
    const spots = rings.flat(); let least = Infinity, most = -Infinity; for (const { x, y } of spots) { least = Math.min(least, x, y); most = Math.max(most, x, y); } if (!(most - least < 300) || spots.length > 6000) return null; // icons are 24 wide; more would take too long
    let area = 0, length = 0;
    for (const ring of rings) { const inside = rings.filter(other => other !== ring && holds(other, ring[0])).length; let own = 0; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], l = far(a, b); if (l < 1e-6) return; own += cross(a, b) / 2; length += l; sides.push({ a, b, l, u: unit(sub(b, a)) }); }); area += Math.abs(own) * (inside % 2 ? -1 : 1); }
    return area > .02 && length > 0 ? { sides, rings, length, mean: 2 * area / length } : null;
  } finally { path.remove(); }
}
function holds(ring, p) { let odd = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) odd = !odd; } return odd; }
const inside = (ink, p) => ink.rings.reduce((odd, ring) => odd !== holds(ring, p), false);
function nearest(sides, p) { let best = null, least = Infinity; for (const { a, u, l } of sides) { const v = sub(p, a), t = Math.min(l, Math.max(0, dot(v, u))), x = v.x - u.x * t, y = v.y - u.y * t, far2 = x * x + y * y; if (far2 < least) { least = far2; best = along(a, u, t); } } return { point: best, away: Math.sqrt(least) }; }
/** how far it is from `p` in direction `d` to the outline */
function reach(sides, p, d) { let least = Infinity; for (const { a, u, l } of sides) { const k = cross(d, u); if (Math.abs(k) < 1e-9) continue; const v = sub(a, p), t = cross(v, u) / k, s = cross(v, d) / k; if (t > 1e-6 && t < least && s >= -1e-6 && s <= l + 1e-6) least = t; } return least; }

// ---------- the skeleton ----------
function thin({ rings }, cell) {
  const all = rings.flat(), x0 = Math.min(...all.map(p => p.x)) - 2 * cell, y0 = Math.min(...all.map(p => p.y)) - 2 * cell, w = Math.ceil((Math.max(...all.map(p => p.x)) - x0) / cell) + 3, h = Math.ceil((Math.max(...all.map(p => p.y)) - y0) / cell) + 3, grid = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const at = y0 + (y + .5) * cell, cuts = [];
    for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a.y > at) !== (b.y > at)) cuts.push((b.x - a.x) * (at - a.y) / (b.y - a.y) + a.x); }
    cuts.sort((a, b) => a - b); for (let i = 0; i + 1 < cuts.length; i += 2) for (let x = Math.ceil((cuts[i] - x0) / cell - .5); x0 + (x + .5) * cell < cuts[i + 1]; x++) grid[y * w + x] = 1;
  }
  const step = EIGHT.map(([x, y]) => y * w + x), around = i => step.map(s => grid[i + s]);
  let border = []; for (let i = 0; i < grid.length; i++) if (grid[i] && step.some(s => !grid[i + s])) border.push(i);
  for (let changed = true; changed;) {
    changed = false;
    for (const odd of [0, 1]) {
      const gone = []; for (const i of border) { if (!grid[i]) continue; const [a, b, c, d, e, f, g, h] = around(i), turns = (!a && (b || c) ? 1 : 0) + (!c && (d || e) ? 1 : 0) + (!e && (f || g) ? 1 : 0) + (!g && (h || a) ? 1 : 0); if (turns !== 1) continue; const sides = Math.min((h | a) + (b | c) + (d | e) + (f | g), (a | b) + (c | d) + (e | f) + (g | h)); if (sides >= 2 && sides <= 3 && !(odd ? (a | b | !d) & c : (e | f | !h) & g)) gone.push(i); }
      if (!gone.length) continue; changed = true; const next = new Set(border); for (const i of gone) { grid[i] = 0; next.delete(i); } for (const i of gone) for (const s of step) if (grid[i + s]) next.add(i + s); border = [...next];
    }
  }
  // a diagonal step counts only when there is no way around the corner
  const cells = []; for (let i = 0; i < grid.length; i++) if (grid[i]) cells.push(i);
  const near = new Map(cells.map(i => [i, step.filter((s, k) => grid[i + s] && (k % 2 === 0 || !grid[i + step[k - 1]] && !grid[i + step[(k + 1) % 8]])).map(s => i + s)]));
  return { cells, near, at: i => ({ x: x0 + (i % w + .5) * cell, y: y0 + (Math.floor(i / w) + .5) * cell }) };
}
/** links between nodes (ends and junctions); a closed line without a node has none at its ends */
function links({ cells, near }) {
  const node = new Map(), out = [], used = new Set(), key = (a, b) => a < b ? `${a} ${b}` : `${b} ${a}`; let nodes = 0;
  for (const i of cells) { if (node.has(i) || near.get(i).length === 2) continue; const id = nodes++, open = [i]; node.set(i, id); if (near.get(i).length > 2) while (open.length) for (const j of near.get(open.pop())) if (!node.has(j) && near.get(j).length > 2) { node.set(j, id); open.push(j); } }
  const walk = (from, to) => { const path = [from, to]; used.add(key(from, to)); let last = from, i = to; while (!node.has(i)) { const next = near.get(i).find(j => j !== last && !used.has(key(i, j))); if (next == null) break; used.add(key(i, next)); last = i; i = next; path.push(i); } return path; };
  for (const i of node.keys()) for (const j of near.get(i)) if (!used.has(key(i, j)) && !(node.has(j) && node.get(j) === node.get(i))) { const path = walk(i, j); out.push({ path, ends: [node.get(i), node.get(path.at(-1)) ?? null] }); }
  const seen = new Set(out.flatMap(link => link.path)); for (const i of cells) if (!seen.has(i) && !node.has(i)) { const path = walk(i, near.get(i)[0]); path.forEach(j => seen.add(j)); out.push({ path, ends: [null, null], loop: true }); }
  return out;
}

// ---------- fitting ----------
function lineThrough(points) { const n = points.length, m = { x: points.reduce((a, p) => a + p.x, 0) / n, y: points.reduce((a, p) => a + p.y, 0) / n }; let xx = 0, xy = 0, yy = 0; for (const p of points) { const v = sub(p, m); xx += v.x * v.x; xy += v.x * v.y; yy += v.y * v.y; } const angle = Math.atan2(2 * xy, xx - yy) / 2; let d = { x: Math.cos(angle), y: Math.sin(angle) }; if (dot(d, sub(points.at(-1), points[0])) < 0) d = back(d); return { m, d, stray: Math.max(...points.map(p => Math.abs(cross(sub(p, m), d)))) }; }
/** the direction in which a run leaves its last point */
function leaving(run, w) { const end = run.at(-1); let i = run.length - 1; while (i > 0 && far(run[i], end) < w * 1.2) i--; const tail = run.slice(i); if (tail.length < 2) return null; const { m, d, stray } = lineThrough(tail); if (stray < .02) return { p: along(m, d, dot(sub(end, m), d)), d }; const mid = tail[tail.length >> 1], a = unit(sub(mid, tail[0])), b = unit(sub(end, mid)), turn = Math.atan2(cross(a, b), dot(a, b)) / 2, c = Math.cos(turn), s = Math.sin(turn); return { p: end, d: { x: b.x * c - b.y * s, y: b.x * s + b.y * c } }; }
const bezier = ([a, b, c, d], t) => { const s = 1 - t, q = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t]; return { x: q[0] * a.x + q[1] * b.x + q[2] * c.x + q[3] * d.x, y: q[0] * a.y + q[1] * b.y + q[2] * c.y + q[3] * d.y }; };
/** cubic pieces through points, with given directions at both ends (Schneider, 1990) */
function curves(points, from, to, most) {
  const a = points[0], z = points.at(-1), chord = far(a, z), t = [0]; for (let i = 1; i < points.length; i++) t.push(t[i - 1] + far(points[i], points[i - 1])); const total = t.at(-1) || 1; for (let i = 0; i < t.length; i++) t[i] /= total;
  if (points.length < 3) return [[a, along(a, from, chord / 3), along(z, to, chord / 3), z]];
  let best = null, worst = Infinity, split = points.length >> 1;
  for (let round = 0; round < 5; round++) {
    let c00 = 0, c01 = 0, c11 = 0, x0 = 0, x1 = 0; points.forEach((p, i) => { const u = t[i], s = 1 - u, b0 = s * s * s, b1 = 3 * s * s * u, b2 = 3 * s * u * u, b3 = u * u * u, v = { x: p.x - a.x * (b0 + b1) - z.x * (b2 + b3), y: p.y - a.y * (b0 + b1) - z.y * (b2 + b3) }; c00 += b1 * b1; c01 += b1 * b2 * dot(from, to); c11 += b2 * b2; x0 += b1 * dot(from, v); x1 += b2 * dot(to, v); });
    const det = c00 * c11 - c01 * c01; let l = (x0 * c11 - x1 * c01) / det, r = (c00 * x1 - c01 * x0) / det; if (!(l > chord * .02 && r > chord * .02) || l > total * 1.5 || r > total * 1.5) l = r = total / 3;
    const curve = [a, along(a, from, l), along(z, to, r), z]; let stray = 0, at = split; points.forEach((p, i) => { const e = far(bezier(curve, t[i]), p); if (e > stray) { stray = e; at = i; } }); if (stray < worst) { worst = stray; best = curve; split = at; } if (worst < most / 3) break;
    points.forEach((p, i) => { if (!i || i === points.length - 1) return; const q = bezier(curve, t[i]), s = 1 - t[i], [A, B, C, D] = curve, d1 = { x: 3 * (s * s * (B.x - A.x) + 2 * s * t[i] * (C.x - B.x) + t[i] * t[i] * (D.x - C.x)), y: 3 * (s * s * (B.y - A.y) + 2 * s * t[i] * (C.y - B.y) + t[i] * t[i] * (D.y - C.y)) }, k = dot(d1, d1); if (k > 1e-9) t[i] = Math.min(1, Math.max(0, t[i] - dot(sub(q, p), d1) / k)); });
  }
  if (worst <= most || points.length < 8) return [best];
  split = Math.min(points.length - 4, Math.max(3, split)); const way = unit(sub(points[Math.min(points.length - 1, split + 2)], points[split - 2])); return [...curves(points.slice(0, split + 1), from, back(way), most), ...curves(points.slice(split), way, to, most)];
}
/** straight stretches of a smooth run: [first, last] indexes. One is found strictly, then grows as far as its line holds. */
function straights(points, least) {
  const out = [], on = ({ m, d }, p) => Math.abs(cross(sub(p, m), d)) < .025;
  for (let i = 0; i < points.length - 2;) {
    let j = i + 2, good = -1; while (j < points.length && lineThrough(points.slice(i, j + 1)).stray <= .009) good = j++;
    if (good < 0 || far(points[i], points[good]) < least) { i++; continue; }
    const line = lineThrough(points.slice(i, good + 1)), last = out.at(-1); let a = i, b = good; while (a > (last ? last[1] : 0) && on(line, points[a - 1])) a--; while (b < points.length - 1 && on(line, points[b + 1])) b++;
    if (last && a - last[1] < 2 && lineThrough(points.slice(last[0], b + 1)).stray < .03) last[1] = b; else out.push([a, b]); i = b;
  }
  return out;
}
/** the circle all points but a few lie on (least squares after Kasa) */
function circleOf(points) {
  const n = points.length, mx = points.reduce((a, p) => a + p.x, 0) / n, my = points.reduce((a, p) => a + p.y, 0) / n; let uu = 0, uv = 0, vv = 0, a = 0, b = 0; for (const p of points) { const u = p.x - mx, v = p.y - my, q = (u * u + v * v) / 2; uu += u * u; uv += u * v; vv += v * v; a += u * q; b += v * q; }
  const det = uu * vv - uv * uv; if (Math.abs(det) < 1e-9) return null; const x = mx + (a * vv - b * uv) / det, y = my + (b * uu - a * uv) / det, away = points.map(p => Math.hypot(p.x - x, p.y - y)), r = median(away), stray = away.map(v => Math.abs(v - r)).sort((p, q) => p - q);
  return stray[Math.floor(n * .9)] < .05 && stray.at(-1) < .2 ? { x, y, r } : null;
}
/** one smooth stretch as pen points; `closed` runs back into its start */
function smooth(points, w, closed = false) {
  const strict = fit(points, w, closed, true); if (strict.length < 4) return strict; const loose = fit(points, w, closed, false); return loose.length < strict.length - 1 ? loose : strict;
}
function fit(points, w, closed, lined) {
  if (!closed && far(points[0], points.at(-1)) > .05 && Math.max(...points.map(p => Math.abs(cross(sub(p, points[0]), unit(sub(points.at(-1), points[0])))))) < .05) return [points[0], points.at(-1)].map(p => ({ ...p }));
  const round = closed && circleOf(points); if (round) { const { x, y, r } = round, k = r * .5522847; return [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([a, b]) => ({ x: x + r * a, y: y + r * b, in: [b * k, -a * k], out: [-b * k, a * k] })); }
  let flat = lined ? straights(points, Math.max(w * 1.4, 1.4)) : [];
  if (closed && flat.length) { const [i] = flat[0], turned = [...points.slice(i), ...points.slice(0, i)]; flat = straights(points = turned, Math.max(w * 1.4, 1.4)); points = [...points, points[0]]; } else if (closed) points = [...points, points[0]];
  // each straight stretch lies on its own best line; what is between them is curved and leaves in their directions
  const lines = flat.map(([i, j]) => { const { m, d } = lineThrough(points.slice(i, j + 1)), on = p => along(m, d, dot(sub(p, m), d)); return { i, j, a: i === 0 && !closed ? points[0] : on(points[i]), b: j === points.length - 1 && !closed ? points[j] : on(points[j]), d }; }), out = [], put = (p, o) => { const last = out.at(-1); if (last && far(last, p) < .01) { if (o) last.out = o; } else out.push({ x: p.x, y: p.y, ...(o ? { out: o } : {}) }); };
  const bend = (part, from, to) => { if (part.length < 2) return; const n = part.length, first = from || unit(sub(part[Math.min(2, n - 1)], part[0])), last = to || unit(sub(part[Math.max(0, n - 3)], part[n - 1])); for (const [a, b, c, d] of curves(part, first, last, from && to ? .08 : .045)) { put(a, [b.x - a.x, b.y - a.y]); put(d); out.at(-1).in = [c.x - d.x, c.y - d.y]; } };
  if (!lines.length) { const loop = closed && unit(sub(points[1], points.at(-2))); bend(points, loop || null, loop ? back(loop) : null); }
  lines.forEach((line, n) => { const before = lines[n - 1]; if (!n && line.i > 0) bend([...points.slice(0, line.i), line.a], null, back(line.d)); else if (before && far(before.b, line.a) > .01) bend([before.b, ...points.slice(before.j + 1, line.i), line.a], before.d, back(line.d)); put(line.a); put(line.b); });
  const last = lines.at(-1); if (last && last.j < points.length - 1) { if (closed) bend([last.b, ...points.slice(last.j + 1, -1), lines[0].a], last.d, back(lines[0].d)); else bend([last.b, ...points.slice(last.j + 1)], last.d, null); }
  if (closed) { const end = out.at(-1); if (out.length > 1 && far(end, out[0]) < .03) { if (end.in) out[0].in = end.in; out.pop(); } }
  return out;
}

/**
 * The lines of one connected filled part (`d`: SVG path data, even-odd), or null when it was not drawn with lines of one
 * thickness: { width, paths: [{ closed, pts: [{ x, y, in?, out? }] }] }, handles relative to their point.
 */
export function traceCenterlines(d) {
  const ink = readOutline(d); if (!ink || ink.mean > 4.5 || ink.mean < .15) return null;
  // a hole narrower than what is around it is a hole in a solid, not the inside of a line
  if (ink.rings.some(ring => { const xs = ring.map(p => p.x), ys = ring.map(p => p.y); return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) < ink.mean * .8; })) return null;
  const { sides } = ink, skeleton = thin(ink, Math.min(.2, Math.max(.06, ink.mean / 10))), measure = i => { const p = skeleton.at(i), { point, away } = nearest(sides, p); if (away < 1e-4) return null; const d = unit(sub(p, point)), chord = away + reach(sides, p, d); return Number.isFinite(chord) ? { ...along(point, d, chord / 2), chord, away, raw: p } : null; };
  let list = links(skeleton).map(link => ({ ...link, spots: link.path.map(measure) })); const chords = list.flatMap(link => link.spots.filter(Boolean).map(p => p.chord)); if (chords.length < 4) return null;
  const w = median(chords); if (w > 5) return null; const good = p => p && Math.abs(p.chord - p.wide) < p.wide * .08; // a part may have lines of two thicknesses, as a magnifier with a thick handle
  for (const link of list) { const own = link.spots.filter(Boolean), wide = own.length > 5 ? median(own.map(p => p.chord)) : w, uses = Math.abs(wide - w) < w * .1 || wide > w * 2 || wide < w / 2 ? w : wide; for (const p of own) p.wide = uses; }
  for (const link of list) { const from = skeleton.at(link.path[0]); link.length = link.path.reduce((sum, i, n) => n ? sum + far(skeleton.at(i), skeleton.at(link.path[n - 1])) : 0, 0); link.good = link.spots.filter(good).length; link.from = from; }
  if (list.reduce((n, link) => n + link.good, 0) < chords.length * .3) return null;

  // Side branches into corners and flat ends go; junctions that only a crossing pulled apart become one.
  const degree = id => list.reduce((n, link) => n + (link.ends[0] === id) + (link.ends[1] === id), 0), weak = link => link.good * 5 < link.path.length || link.good < 3;
  for (let again = true; again;) { again = false; for (const link of list) { const [a, b] = link.ends; if (link.loop || a === b || !weak(link) || link.length > w * 3) continue; const da = degree(a), db = degree(b); if (da === 1 && db === 1) continue; if (da === 1 || db === 1) { const tip = (db === 1 ? link.spots : [...link.spots].reverse()).filter(Boolean).at(-1); if (link.length > w * 1.25 || link.length > w * .4 && tip && tip.away > w * .38) continue; // a branch into a corner narrows, a short stroke does not
      list = list.filter(other => other !== link); } else { list = list.filter(other => other !== link); for (const other of list) other.ends = other.ends.map(id => id === b ? a : id); } again = true; break; } }
  // A stroke hardly longer than it is thick has no clear middle: there the skeleton itself has to do.
  for (const link of list) if (link.good < 3 && !link.loop) { const kept = link.spots.map(p => p && p.away > w * .4 && p.away < w * .56 ? { ...p, ...p.raw, chord: w, wide: w } : null); if (kept.filter(Boolean).length > 2) { link.spots = kept; link.good = kept.filter(Boolean).length; } }
  list = list.filter(link => link.good >= 2 && (link.loop || link.ends[0] !== link.ends[1] || link.length > w * 2)); if (!list.length) return null;

  // At a junction the straightest pair goes on as one line, then the next; what is left ends on them.
  const turned = run => Object.assign([...run].reverse(), { before: [...run.after].reverse(), after: [...run.before].reverse() }), runsOf = link => {
    const spans = []; let last = null; link.spots.forEach((p, i) => { if (!good(p)) return; if (!last || far(p, last) > w * .45) spans.push([i, i]); spans.at(-1)[1] = i; last = p; }); const long = spans.filter(([a, b]) => far(link.spots[a], link.spots[b]) > w * .12), kept = long.length ? long : spans.slice(0, 1), between = (a, b) => link.spots.slice(a, b).filter(p => p && p.chord < w * 1.6);
    const runs = kept.map(([a, b], i) => Object.assign(link.spots.slice(a, b + 1).filter(good), { before: i ? between(kept[i - 1][1] + 1, a) : [], after: i < kept.length - 1 ? between(b + 1, kept[i + 1][0]) : [] }));
    if (link.loop && runs.length) runs[0].before = runs.at(-1).after = [...between(kept.at(-1)[1] + 1, link.spots.length), ...between(0, kept[0][0])]; return runs;
  }, ends = [], mate = new Map();
  list.forEach((link, l) => { link.runs = runsOf(link); if (link.loop) return; for (const side of [0, 1]) { const run = side ? link.runs.at(-1) : [...link.runs[0]].reverse(); ends.push({ link: l, side, node: link.ends[side], ray: leaving(run, w) || leaving(side ? link.spots.filter(Boolean) : link.spots.filter(Boolean).reverse(), w), tip: run.at(-1) }); } });
  for (const id of new Set(ends.map(end => end.node))) { const here = ends.filter(end => end.node === id && end.ray), pairs = here.flatMap((a, i) => here.slice(i + 1).map(b => ({ a, b, straight: -dot(a.ray.d, b.ray.d) }))).sort((p, q) => q.straight - p.straight); for (const { a, b, straight } of pairs) if (!mate.has(a) && !mate.has(b) && (straight > .35 || here.length === 2 || straight > -.6 && straight >= pairs[0].straight - .02)) { mate.set(a, b); mate.set(b, a); } }
  const chains = [], done = new Set(), endOf = (l, side) => ends.find(end => end.link === l && end.side === side);
  const follow = start => { const runs = [], first = start; let end = start, closed = false; for (;;) { const link = list[end.link]; if (done.has(end.link)) { closed = true; break; } done.add(end.link); runs.push(...(end.side ? [...link.runs].reverse().map(turned) : link.runs)); const out = endOf(end.link, 1 - end.side), next = mate.get(out); if (!next) return { runs, start: first, end: out, closed: false }; end = next; } return { runs, closed }; };
  for (const end of ends) if (!mate.has(end) && !done.has(end.link)) chains.push(follow(end)); for (const end of ends) if (!done.has(end.link)) chains.push(follow(end)); for (const [l, link] of list.entries()) if (link.loop) { chains.push({ runs: link.runs, closed: true }); done.add(l); }

  // Runs that meet at an angle meet in a corner; the others go on smoothly.
  const paths = [], joint = (a, b) => { if (far(a.at(-1), b[0]) < w * .35) return null; const p = leaving(a, w), q = leaving([...b].reverse(), w); if (!p || !q) return null; const turn = Math.acos(Math.max(-1, Math.min(1, -dot(p.d, q.d)))); if (turn < .3) return null; const k = cross(p.d, q.d), v = sub(q.p, p.p), s = cross(v, q.d) / k, t = cross(v, p.d) / k; if (!(s > -w * .3 && t > -w * .3 && s < w * 3 && t < w * 3)) return null;
    const at = along(p.p, p.d, s); return a.after.length > 2 && Math.min(...a.after.map(q => far(q, at))) > w * .24 ? null : at; // a bend passes the corner at a distance
  };
  const meet = (end, tip) => { // an end at a junction goes on until it lies on one of the lines there
    const { p, d } = end.ray; let best = null, least = w * 2.6; for (const { item } of paths) for (const hit of new paper.Path.Line({ from: along(p, d, -w * .4), to: along(p, d, w * 2.6), insert: false }).getIntersections(item)) { const away = Math.abs(dot(sub(hit.point, p), d)); if (away < least) { least = away; best = { x: hit.point.x, y: hit.point.y }; } }
    for (const { item } of paths) for (const { point } of item.segments) if (Math.abs(cross(sub(point, p), d)) < w * .3 && dot(sub(point, p), d) > -w * .4 && far(point, best || tip) < w * (best ? .75 : 2.6)) best = { x: point.x, y: point.y };
    return best;
  };
  const flats = [], finish = end => { // a free end: half a thickness before the outline when it is round, on it when it is flat
    const { p, d } = end.ray, own = end.tip.wide, t = reach(sides, p, d); if (!Number.isFinite(t)) return p; const q = along(p, d, t - own * .12), n = { x: -d.y, y: d.x }, wide = reach(sides, q, n) + reach(sides, q, back(n)), tip = along(p, d, wide > own * .86 ? t : Math.max(0, t - own / 2)); if (wide > own * .86) flats.push({ ...tip, wide: own }); return tip;
  };
  const free = end => end && ends.filter(other => other.node === end.node).length < 2, waiting = chains.map(chain => ({ ...chain, needs: [chain.start, chain.end].filter(end => end && !free(end)).length })).sort((a, b) => a.needs - b.needs || b.runs.length - a.runs.length);
  for (const { runs, start, end, closed } of waiting) {
    const parts = [[]]; let corners = 0; // smooth stretches between corners
    runs.forEach((run, i) => { const prev = i ? runs[i - 1] : null, corner = prev && joint(prev, run); if (corner) { parts.at(-1).push(corner); parts.push([corner]); corners++; } else if (prev) parts.at(-1).push(...prev.after); parts.at(-1).push(...run); });
    if (closed) { const corner = joint(runs.at(-1), runs[0]); if (corner) { parts.at(-1).push(corner); parts[0].unshift(corner); corners++; } else { parts.at(-1).push(...runs.at(-1).after); if (corners) parts[0] = [...parts.pop(), ...parts[0]]; } }
    else for (const [side, one] of [[0, start], [1, end]]) { if (!one?.ray) return null; const tip = free(one) ? finish(one) : meet(one, one.tip) || finish(one); if (side) parts.at(-1).push(tip); else parts[0].unshift(tip); }
    const clean = parts.map(part => part.filter((p, i) => !i || i === part.length - 1 || far(p, part[0]) > .05 && far(p, part.at(-1)) > .05 && far(p, part[i - 1]) > .01)), pts = [];
    for (const part of clean) { const next = smooth(part, w, closed && !corners); if (pts.length && next.length) { const last = pts.at(-1); if (next[0].out) last.out = next[0].out; next.shift(); } pts.push(...next); }
    if (closed && corners && pts.length > 1) { const last = pts.pop(); if (last.in) pts[0].in = last.in; }
    if (!closed && pts.length === 2) for (const k of ['x', 'y']) if (free(start) && free(end) && Math.abs(pts[0][k] - pts[1][k]) < .04) pts[0][k] = pts[1][k] = (pts[0][k] + pts[1][k]) / 2;
    if (pts.length < 2) return null; paths.push({ closed: !!closed, pts, wide: median(runs.flat().map(p => p.wide)), item: new paper.Path({ closed: !!closed, insert: false, segments: pts.map(p => new paper.Segment([p.x, p.y], p.in, p.out)) }) });
  }

  // Drawn at the found thickness, the lines must give the outline again.
  const total = paths.reduce((n, { item }) => n + item.length, 0); if (total < w * (paths.some(p => p.closed) && paths.length === 1 ? 6 : .8)) return null;
  // A solid spot, such as a filled arrowhead, holds a larger circle than lines do where they meet; a missed line leaves one long unexplained stretch.
  const widest = Math.max(...paths.map(p => p.wide)); if (skeleton.cells.some(i => nearest(sides, skeleton.at(i)).away > widest * .9)) return null;
  const drawn = paths.map(({ item, wide }) => { const flat = item.clone({ insert: false }); flat.flatten(.01); const spots = flat.segments.map(({ point }) => ({ x: point.x, y: point.y })); if (item.closed) spots.push(spots[0]); return { wide, sides: spots.slice(1).map((b, i) => ({ a: spots[i], l: far(spots[i], b), u: unit(sub(b, spots[i])) })) }; });
  let tried = 0, off = 0, gap = 0, before = null;
  for (const { a, b, u, l } of sides) {
    if (before && far(before, a) > 1e-6) gap = 0; before = b; const n = Math.ceil(l / .3), piece = l / n;
    for (let i = 0; i < n; i++) { const p = along(a, u, piece * (i + .5)); if (flats.some(flat => far(flat, p) < flat.wide * .72)) { gap = 0; continue; } const stray = Math.min(...drawn.map(({ sides, wide }) => Math.abs(nearest(sides, p).away - wide / 2) / wide));
      tried += piece; if (stray > .22) off += piece; else if (stray > .16) off += piece / 2; gap = stray > .25 ? gap + stray * piece : 0; if (gap > w * .7) return null; }
  }
  if (off > tried * .07 || paths.some(({ item }) => Array.from({ length: 24 }, (_, i) => item.getPointAt(item.length * (i + .5) / 24)).filter(p => !inside(ink, p)).length > 1)) return null;
  return { width: r4(w), paths: paths.map(({ closed, pts }) => ({ closed, pts: pts.map(({ x, y, in: i, out: o }) => ({ x: r4(x), y: r4(y), ...(i ? { in: i.map(r4) } : {}), ...(o ? { out: o.map(r4) } : {}) })) })) };
}
