import {resolveFusionLayer} from './proximity-fusion.js';
import {strokeWeight,layerStyleGlyph} from './stroke-weight.js';
import {gradientSVG,referenceSVG} from './app-icon-paint.js';
import {paintColors} from './library-output.js';
import {OPERAND_KEYS,isMixed,operationOf} from './boolean-ops.js';
import {arrayMatrices, hasArray} from './array.js';
import {pulseMatrices, pulseSpans, pulsing} from './pulses.js';
import {cornerOf,cutBack,joinOf} from './corner-treatment.js';
import {listsItems} from './layer-objects.js';
import {twoColors} from './layer-colors.js';
/* Shared Paper.js geometry evaluator for the editor and headless tests. */
export function createGlyphCore(paper) {
  'use strict';
  paper.settings.insertItems = false;
  paper.settings.applyMatrix = true;
  const P = (x, y) => new paper.Point(x, y);
  const C = 12;
  const EPS = 1e-4;
  const ROLE_VARS = {
    primary: 'currentColor',
    secondary: 'var(--icon-color-secondary, #7a8494)',
    accent: 'var(--icon-color-accent, #0267e0)',
  };
  const ROLE_DEFAULTS = { primary: '#1d2430', secondary: '#7a8494', accent: '#0267e0' };

  // ---------- corner rounding (used by rect, polyline/polygon 'round' deformer) ----------
  // verts: [{p:Point, r}] ; closed polygon or open polyline. Emits a paper.Path with cubic fillets.
  function filletPath(verts, closed) {
    const n = verts.length;
    // pass 1: geometry + desired tangent length per vertex
    const info = verts.map((v, i) => {
      const isEnd = !closed && (i === 0 || i === n - 1);
      if (isEnd || !(v.r > 0)) return null;
      const prev = verts[(i - 1 + n) % n].p, next = verts[(i + 1) % n].p;
      const a = v.p.subtract(prev), b = next.subtract(v.p);
      const la = a.length, lb = b.length;
      if (la < EPS || lb < EPS) return null;
      const u = a.divide(la), w = b.divide(lb);
      const phi = Math.acos(Math.max(-1, Math.min(1, u.dot(w)))); // turning angle
      if (phi < 1e-3) return null;
      return { u, w, la, lb, phi, t: v.r * Math.tan(phi / 2) };
    });
    // pass 2: where two neighbouring fillets want more than their shared edge, scale both down
    // proportionally (CSS border-radius behaviour) so unequal radii — a dome over a flat base — survive
    const tOf = i => (info[i] ? info[i].t : 0);
    const scale = verts.map(() => 1);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n; if (!closed && j === 0) break;
      const len = verts[j].p.subtract(verts[i].p).length, want = tOf(i) + tOf(j);
      if (want > len && want > 0) { const f = len / want; scale[i] = Math.min(scale[i], f); scale[j] = Math.min(scale[j], f); }
    }
    const segs = [];
    for (let i = 0; i < n; i++) {
      const v = verts[i], I = info[i];
      if (!I) { segs.push(new paper.Segment(v.p)); continue; }
      const t = I.t * scale[i];
      const r = t / Math.tan(I.phi / 2);
      const h = (4 / 3) * Math.tan(I.phi / 4) * r;
      const p1 = v.p.subtract(I.u.multiply(t)), p2 = v.p.add(I.w.multiply(t));
      segs.push(new paper.Segment(p1, null, I.u.multiply(h)));
      segs.push(new paper.Segment(p2, I.w.multiply(-h), null));
    }
    // collapse coincident neighbours (two fillets meeting exactly mid-edge)
    const out = [];
    for (const sg of segs) {
      const last = out[out.length - 1];
      if (last && last.point.isClose(sg.point, EPS)) { last.handleOut = sg.handleOut; continue; }
      out.push(sg);
    }
    if (closed && out.length > 1 && out[0].point.isClose(out[out.length - 1].point, EPS)) { out[0].handleIn = out[out.length - 1].handleIn; out.pop(); }
    return new paper.Path({ segments: out, closed });
  }

  // ---------- shapes ----------
  const num = (v, d = 0) => (typeof v === 'number' && isFinite(v) ? v : d);
  function shapeItems(n) {
    switch (n.shape) {
      case 'rect': {
        let x = num(n.x), y = num(n.y), w = num(n.w, 1), h = num(n.h, 1);
        if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
        const rr = Array.isArray(n.r) ? n.r : [n.r, n.r, n.r, n.r];
        const lim = Math.min(w, h);
        const r = [0, 1, 2, 3].map(i => Math.max(0, Math.min(num(rr[i]), lim)));
        return [filletPath([
          { p: P(x, y), r: r[0] }, { p: P(x + w, y), r: r[1] },
          { p: P(x + w, y + h), r: r[2] }, { p: P(x, y + h), r: r[3] }], true)];
      }
      case 'circle': {
        const p = new paper.Path.Circle({ center: [num(n.cx, C), num(n.cy, C)], radius: Math.abs(num(n.r, 1)) });
        if (n.clockwise === false) p.reverse();
        return [p];
      }
      case 'triangle': {
        // isosceles in its box, apex at top centre; optional uniform corner radius r
        let x = num(n.x), y = num(n.y), w = num(n.w, 1), h = num(n.h, 1);
        if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }
        const r = Math.max(0, num(n.r));
        return [filletPath([{ p: P(x + w / 2, y), r }, { p: P(x + w, y + h), r }, { p: P(x, y + h), r }], true)];
      }
      case 'pen': {
        // anchors with optional relative bezier handles: {x, y, in:[dx,dy], out:[dx,dy]}
        const pts = (n.pts || []).filter(q => q && isFinite(q.x) && isFinite(q.y));
        if (pts.length < 2) return [];
        const h = v => (Array.isArray(v) ? P(num(v[0]), num(v[1])) : null);
        let p = new paper.Path({ segments: pts.map(q => new paper.Segment(P(q.x, q.y), h(q.in), h(q.out))), closed: !!n.closed });
        // optional per-anchor corner radius r (rounds that vertex only; smooth anchors are left alone)
        if (pts.some(q => num(q.r) > 0)) p = filletCurves(p, pts.map(q => Math.max(0, num(q.r))));
        if (n.cap) p.data.cap = n.cap;
        return [p];
      }
      case 'ellipse': {
        const p = new paper.Path.Ellipse({ center: [num(n.cx, C), num(n.cy, C)], radius: [Math.abs(num(n.rx, 1)), Math.abs(num(n.ry, num(n.rx, 1)))] });
        if (n.clockwise === false) p.reverse();
        return [p];
      }
      case 'line': {
        const p = new paper.Path({ segments: [[num(n.x1), num(n.y1)], [num(n.x2), num(n.y2)]], closed: false });
        if (n.cap) p.data.cap = n.cap;
        return [p];
      }
      case 'polyline': {
        const pts = (n.pts || []).filter(q => Array.isArray(q) && q.length >= 2);
        if (pts.length < 2) return [];
        // optional third value per point = that vertex's corner radius (like a vertex radius in Figma)
        const p = pts.some(q => num(q[2]) > 0)
          ? filletPath(pts.map(q => ({ p: P(num(q[0]), num(q[1])), r: Math.max(0, num(q[2])) })), !!n.closed)
          : new paper.Path({ segments: pts.map(q => [num(q[0]), num(q[1])]), closed: !!n.closed });
        if (n.cap) p.data.cap = n.cap;
        return [p];
      }
      case 'polygon': {
        const sides = Math.max(3, Math.round(num(n.sides, 6)));
        const cx = num(n.cx, C), cy = num(n.cy, C), r = num(n.r, 6), rot = num(n.rotation);
        const inner = n.star ? num(n.star.inner, r / 2) : null;
        const count = inner != null ? sides * 2 : sides;
        const segs = [];
        for (let i = 0; i < count; i++) {
          const ang = (rot - 90 + (i * 360) / count) * Math.PI / 180;
          const rad = inner != null && i % 2 ? inner : r;
          segs.push([cx + rad * Math.cos(ang), cy + rad * Math.sin(ang)]);
        }
        return [new paper.Path({ segments: segs, closed: true })];
      }
      case 'arc': {
        // angles in degrees, 0 = 12 o'clock, clockwise (y-down screen space)
        const cx = num(n.cx, C), cy = num(n.cy, C), r = Math.abs(num(n.r, 6));
        let s = num(n.start), e = num(n.end, 90);
        if (e < s) e += 360;
        if (e - s >= 359.999) return [new paper.Path.Circle({ center: [cx, cy], radius: r })];
        const at = d => { const a = (d - 90) * Math.PI / 180; return P(cx + r * Math.cos(a), cy + r * Math.sin(a)); };
        const p = new paper.Path.Arc(at(s), at((s + e) / 2), at(e));
        if (n.cap) p.data.cap = n.cap;
        return [p];
      }
      case 'path': {
        if (!n.d || typeof n.d !== 'string') return [];
        let cp;
        try { cp = new paper.CompoundPath(n.d); } catch (err) { return []; }
        const kids = cp.children.slice().map(k => k.clone());
        kids.forEach(k => { if (n.cap && !k.closed) k.data.cap = n.cap; });
        return kids;
      }
      default: return [];
    }
  }

  // ---------- deformers (non-destructive, applied in order on the shape's paper paths) ----------
  function boundsOf(items) {
    let b = null;
    for (const it of items) { const ib = it.bounds; b = b ? b.unite(ib) : ib.clone(); }
    return b;
  }
  function mapSegments(items, fn) {
    for (const it of items) for (const s of it.segments) {
      const p = s.point.clone();
      const hi = p.add(s.handleIn), ho = p.add(s.handleOut);
      const np = fn(p), nhi = fn(hi), nho = fn(ho);
      s.point = np; s.handleIn = nhi.subtract(np); s.handleOut = nho.subtract(np);
    }
  }
  function taper(items, d) {
    const b = boundsOf(items);
    if (!b || b.width < EPS || b.height < EPS) return items;
    const cx = b.center.x, cy = b.center.y;
    mapSegments(items, p => {
      let x = p.x, y = p.y;
      const tt = (b.bottom - p.y) / b.height, tb = (p.y - b.top) / b.height;
      const tl = (b.right - p.x) / b.width, tr = (p.x - b.left) / b.width;
      const sx = 1 - (2 * num(d.top) / b.width) * tt - (2 * num(d.bottom) / b.width) * tb;
      const sy = 1 - (2 * num(d.left) / b.height) * tl - (2 * num(d.right) / b.height) * tr;
      x = cx + (p.x - cx) * sx; y = cy + (p.y - cy) * sy;
      return P(x, y);
    });
    return items;
  }
  function skew(items, d) {
    const b = boundsOf(items); if (!b) return items;
    const kx = Math.tan(num(d.x) * Math.PI / 180), ky = Math.tan(num(d.y) * Math.PI / 180);
    const c = b.center;
    mapSegments(items, p => P(p.x + kx * (p.y - c.y), p.y + ky * (p.x - c.x)));
    return items;
  }
  function roundCorners(items, d) {
    const r = Math.max(0, num(d.r));
    if (!r) return items;
    return items.map(it => {
      // only sharp corners (no handles on either side) are filleted; curved joins are left alone
      const segs = it.segments;
      const allStraight = segs.every(s => s.handleIn.isZero() && s.handleOut.isZero());
      if (allStraight) {
        const out = filletPath(segs.map(s => ({ p: s.point.clone(), r })), it.closed);
        out.data = Object.assign({}, it.data);
        return out;
      }
      return it;
    });
  }
  function offset(items, d) {
    const dist = num(d.d);
    if (!dist) return items;
    return items.map(it => {
      const curved = it.segments.some(s => !s.handleIn.isZero() || !s.handleOut.isZero());
      const src = it.clone();
      if (curved) src.flatten(0.02);
      const pts = src.segments.map(s => s.point);
      const n = pts.length; if (n < 2) return it;
      const closed = it.closed;
      // sign: positive offset grows a closed path outward
      const sgn = closed ? (it.clockwise ? 1 : -1) : 1;
      const normal = (a, b) => { const v = b.subtract(a).normalize(); return P(-v.y, v.x).multiply(-1); };
      const out = [];
      for (let i = 0; i < n; i++) {
        const hasPrev = closed || i > 0, hasNext = closed || i < n - 1;
        const nPrev = hasPrev ? normal(pts[(i - 1 + n) % n], pts[i]) : null;
        const nNext = hasNext ? normal(pts[i], pts[(i + 1) % n]) : null;
        let m;
        if (nPrev && nNext) {
          const sum = nPrev.add(nNext); const len = sum.length;
          if (len < 1e-6) m = nNext; else { const bis = sum.divide(len); const c = Math.max(0.25, bis.dot(nNext)); m = bis.divide(c); }
        } else m = nPrev || nNext;
        out.push(pts[i].add(m.multiply(dist * sgn)));
      }
      const p = new paper.Path({ segments: out, closed });
      if (curved) p.simplify(0.0025);
      p.data = Object.assign({}, it.data);
      return p;
    });
  }
  const DEFORMERS = { taper, skew, round: roundCorners, offset };

  // ---------- evaluation ----------
  // result: { closed: PathItem|null, open: Path[] }
  const EMPTY = () => ({ closed: null, open: [] });
  function closedOf(items) {
    const cl = items.filter(i => i.closed);
    if (!cl.length) return null;
    if (cl.length === 1) return cl[0];
    return uniteAll(cl);
  }
  function uniteAll(list) {
    let acc = null;
    for (const it of list) if (it && !isEmpty(it)) acc = acc ? acc.unite(it) : it;
    return acc;
  }
  function isEmpty(it) { return !it || (it.children ? it.children.length === 0 : it.segments.length === 0); }
  function openParts(item) {
    if (!item) return [];
    const list = item.children ? item.children.slice() : [item];
    return list.filter(p => p.segments && p.segments.length > 1).map(p => p.clone());
  }
  function evalShape(n) {
    let items = shapeItems(n);
    for (const d of n.deform || []) {
      const fn = DEFORMERS[d && d.type];
      if (fn && items.length) items = fn(items, d);
    }
    let closed = n.shape === 'path' && items.filter(item => item.closed).length > 1 ? null : closedOf(items);
    if (n.shape === 'path' && items.filter(item => item.closed).length > 1) {
      const compound = new paper.CompoundPath({ children: items.filter(item => item.closed).map(item => item.clone()), insert: false });
      compound.fillRule = n.fillRule === 'evenodd' ? 'evenodd' : 'nonzero';
      closed = compound.resolveCrossings().reorient(compound.fillRule === 'nonzero', true);
    }
    return { closed, open: items.filter(i => !i.closed) };
  }
  // ---------- non-destructive transform: { origin:[x,y], rotate, scaleX, scaleY, flipX, flipY } ----------
  // p' = origin + R(rotate) · S(scaleX·flipX, scaleY·flipY) · (p − origin). Without an origin, the centre of the
  // node's own (untransformed) bounds is used. Stroke weight is never scaled (it is applied at render time).
  function hasTransform(t) {
    return !!t && ((+t.rotate || 0) !== 0 || (t.scaleX != null && +t.scaleX !== 1) || (t.scaleY != null && +t.scaleY !== 1) || !!t.flipX || !!t.flipY);
  }
  function resultBounds(r) { const items = [].concat(r.closed ? [r.closed] : [], r.open); return items.length ? boundsOf(items) : null; }
  function transformMatrix(t, origin) {
    const o = t.origin && t.origin.length === 2 ? P(num(t.origin[0]), num(t.origin[1])) : origin || P(C, C);
    const sx = (t.scaleX == null ? 1 : num(t.scaleX, 1)) * (t.flipX ? -1 : 1);
    const sy = (t.scaleY == null ? 1 : num(t.scaleY, 1)) * (t.flipY ? -1 : 1);
    const a = num(t.rotate) * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
    // linear part A = R·S
    const A = [cs * sx, sn * sx, -sn * sy, cs * sy]; // paper order a,b,c,d : x' = a x + c y + tx ; y' = b x + d y + ty
    const tx = o.x - (A[0] * o.x + A[2] * o.y), ty = o.y - (A[1] * o.x + A[3] * o.y);
    return new paper.Matrix(A[0], A[1], A[2], A[3], tx, ty);
  }
  function applyMatrix(r, M) {
    if (r.closed) { r.closed = r.closed.clone(); r.closed.transform(M); }
    r.open = r.open.map(o => { const c = o.clone(); c.transform(M); c.data = Object.assign({}, o.data); return c; });
    return r;
  }
  /** Matrix of one node's own transform as [a,b,c,d,tx,ty] (identity if none). */
  function nodeMatrix(n) {
    if (!n || !hasTransform(n.transform)) return [1, 0, 0, 1, 0, 0];
    let o = null;
    if (!(n.transform.origin && n.transform.origin.length === 2)) { const b = resultBounds(evalRaw(n)); o = b ? b.center : null; }
    const M = transformMatrix(n.transform, o);
    return [M.a, M.b, M.c, M.d, M.tx, M.ty];
  }
  /** Untransformed bounds of a node's own geometry (in its parent's space) as [x,y,w,h]. */
  function rawBounds(n) { const b = resultBounds(evalRaw(n)); return b ? [b.x, b.y, b.width, b.height] : null; }
  /** the box a node turns around when it has no origin of its own: its geometry with its own mirror */
  function turnBounds(n) { const b = resultBounds(evalNode({ ...n, transform: undefined, array: undefined, pulses: undefined, foldMatrix: undefined })); return b ? [b.x, b.y, b.width, b.height] : null; }
  const arrayOf = node => (arrayMatrices(node?.array) || [[1, 0, 0, 1, 0, 0]]).map(m => new paper.Matrix(...m));
  function applyArray(r, array) {
    const places = arrayMatrices(array); if (!places) return r;
    const closed = [], open = [];
    for (const place of places.map(m => new paper.Matrix(...m))) {
      if (r.closed) { const copy = r.closed.clone(); copy.transform(place); closed.push(copy); }
      for (const line of r.open) { const copy = line.clone(); copy.transform(place); copy.data = { ...line.data }; open.push(copy); }
    }
    // Only copies that can touch are united; the rest lie beside each other.
    const groups = [];
    for (const copy of closed) {
      const near = groups.filter(group => group.some(other => other.bounds.expand(.02).intersects(copy.bounds)));
      for (const group of near.slice(1)) { near[0].push(...group); groups.splice(groups.indexOf(group), 1); }
      if (near.length) near[0].push(copy); else groups.push([copy]);
    }
    const united = groups.map(group => group.length > 1 ? uniteAll(group) : group[0]).filter(item => item && !isEmpty(item));
    const all = united.length > 1 ? new paper.CompoundPath({ children: united.flatMap(item => item.children ? item.children.slice() : [item]), insert: false }) : united[0];
    return { closed: all || null, open: joinOpen(dedupeOpen(open)) };
  }
  /** the matrices that put a shape at the places of its pulses, in the space of its parent; `r`: its geometry with mirror and array */
  const pulsesOf = (node, r = null) => { const b = pulsing(node) && resultBounds(r || evalNode({ ...node, pulses: undefined })); return (pulseMatrices(node?.pulses, b ? b.center : { x: 0, y: 0 }) || [[1, 0, 0, 1, 0, 0]]).map(m => new paper.Matrix(...m)); };
  /** every place where pulses and an array show a node */
  const placesOf = node => pulsesOf(node).flatMap(pulse => arrayOf(node).map(place => pulse.clone().append(place)));
  /** a fresh open piece of a path; the source can be an open or closed contour */
  function pathPiece(path, from, to) {
    const copy = path.clone({ insert: false }); copy.data = { ...path.data }; copy.closed = false;
    const length = copy.length;
    if (!(length > EPS) || !(to > from)) { copy.remove(); return null; }
    if (to < 1) copy.splitAt(length * to)?.remove();
    if (from > 0) { const piece = copy.splitAt(length * from); copy.remove(); if (!piece) return null; piece.data = { ...path.data }; return piece; }
    return copy;
  }
  /** cuts every contour after it has been evaluated, without changing the cached source paths */
  function cutTravel(r, travel) {
    if (!travel) return r;
    const open = [];
    const cut = path => { const piece = pathPiece(path, travel.from, travel.to); if (piece) open.push(piece); };
    const closed = r.closed ? r.closed.children || [r.closed] : [];
    for (const path of closed) cut(path);
    for (const path of r.open) cut(path);
    r.closed?.remove(); r.open.forEach(path => path.remove());
    return { ...r, closed: null, open, joins: [], ends: [] };
  }
  /** pulses lie over each other: they are not united, and their lines are not joined */
  function applyPulses(r, node) {
    if (!pulsing(node)) return r;
    if (node.pulses.along) {
      const at = node.pulses.at;
      if (!Number.isFinite(at)) return r;
      const spans = pulseSpans(node.pulses, at);
      if (!spans.length) return cutTravel(r, { from: 0, to: 0 });
      const pieces = spans.flatMap(span => {
        const copy = { closed: r.closed?.clone(), open: r.open.map(path => path.clone()) };
        return cutTravel(copy, span).open;
      });
      r.closed?.remove(); r.open.forEach(path => path.remove());
      return { closed: null, open: pieces, joins: [], ends: [] };
    }
    const closed = [], open = [];
    for (const place of pulsesOf(node, r)) {
      if (r.closed) { const copy = r.closed.clone(); copy.transform(place); closed.push(copy); }
      for (const line of r.open) { const copy = line.clone(); copy.transform(place); copy.data = { ...line.data, apart: 'pulses' }; open.push(copy); }
    }
    const all = closed.length > 1 ? new paper.CompoundPath({ children: closed.flatMap(item => item.children ? item.children.slice() : [item]), insert: false }) : closed[0];
    return { closed: all || null, open };
  }
  function evalNode(n) {
    if (!n || n.hidden) return EMPTY();
    let r = evalRaw(n);
    if (n.symmetry && n.symmetry !== false && (n.symmetry.mirror || (n.symmetry.rotate || 1) > 1)) r = applySym(r, n.symmetry);
    if (hasTransform(n.transform)) {
      const b = n.transform.origin ? null : resultBounds(r);
      applyMatrix(r, transformMatrix(n.transform, b ? b.center : null));
    }
    r = applyPulses(applyArray(r, n.array), n);
    if (n.foldMatrix) applyMatrix(r, n.foldMatrix);
    return r;
  }
  // ---------- fillet: round the sharp corners of a boolean result ----------
  // Every vertex whose tangent turns by more than ~6 deg gets a circular-ish blend of radius r (clamped to
  // 45% of each neighbouring curve, so short edges never invert). Works on curved results (arc meets arc).
  function filletCurves(path, r) {
    const n = path.segments.length, closed = path.closed;
    if (n < 2) return path.clone();
    const curves = path.curves, m = curves.length;
    const inC = i => closed ? curves[(i - 1 + m) % m] : (i > 0 ? curves[i - 1] : null);
    const outC = i => closed ? curves[i % m] : (i < m ? curves[i] : null);
    const corner = [];
    for (let i = 0; i < n; i++) {
      const a = inC(i), b = outC(i);
      if (!a || !b) { corner.push(null); continue; }
      const t1 = a.getTangentAtTime(1), t2 = b.getTangentAtTime(0);
      if (t1.isZero() || t2.isZero()) { corner.push(null); continue; }
      const phi = Math.abs(t1.getDirectedAngle(t2)) * Math.PI / 180;
      if (phi < 0.1 || phi > Math.PI - 0.05) { corner.push(null); continue; }
      const wanted = typeof r === 'function' ? r(path.segments[i].point) : Array.isArray(r) ? r[i] : r, ri = wanted?.size ?? wanted;
      if (!(ri > 0)) { corner.push(null); continue; }
      const d = Math.min(ri * Math.tan(phi / 2), a.length * 0.45, b.length * 0.45);
      if (wanted?.own) wanted.own.cut = Math.max(wanted.own.cut, d);
      corner.push(d > 1e-3 ? { d, phi, straight: wanted?.style === 'chamfer' } : null);
    }
    const parts = curves.map((c, i) => {
      const s0 = corner[i], s1 = corner[(i + 1) % n];
      const t0 = s0 ? c.getTimeAt(s0.d) : 0, t1 = s1 ? c.getTimeAt(c.length - s1.d) : 1;
      return c.getPart(t0 == null ? 0 : t0, t1 == null ? 1 : t1);
    });
    const segs = [];
    for (let i = 0; i < n; i++) {
      const prev = closed ? parts[(i - 1 + m) % m] : (i > 0 ? parts[i - 1] : null);
      const cur = closed ? parts[i % m] : (i < m ? parts[i] : null);
      const k = corner[i];
      if (k && prev && cur) {
        const reff = k.d / Math.tan(k.phi / 2), h = k.straight ? 0 : (4 / 3) * Math.tan(k.phi / 4) * reff;
        const ta = prev.getTangentAtTime(1).normalize(h), tb = cur.getTangentAtTime(0).normalize(h);
        segs.push(new paper.Segment(prev.point2, prev.handle2, ta));
        segs.push(new paper.Segment(cur.point1, tb.multiply(-1), cur.handle1));
      } else {
        const pt = cur ? cur.point1 : prev.point2;
        segs.push(new paper.Segment(pt, prev ? prev.handle2 : null, cur ? cur.handle1 : null));
      }
    }
    const out = new paper.Path({ segments: segs, closed, insert: false });
    out.data = Object.assign({}, path.data);
    return out;
  }
  function fillet(item, r) {
    if (item.children) return new paper.CompoundPath({ children: item.children.map(p => filletCurves(p, r)), insert: false, fillRule: 'nonzero' });
    return filletCurves(item, r);
  }
  /** open paths cut by, or kept inside, a closed shape */
  function trimOpen(paths, shape, method) {
    return paths.flatMap(p => openParts(p[method](shape, { trace: false })).map(q => { if (p.data.cap) q.data.cap = p.data.cap; return q; }));
  }
  /** a clearance cut removes outline without drawing an edge of its own, so the closed result becomes open strokes */
  function clearOutline(closed, open, clear, cap) {
    const trimmed = [];
    for (const p0 of closed ? (closed.children ? closed.children.slice() : [closed]) : []) {
      // open the loop first (trace:false on a closed path is ambiguous in paper.js); joinOpen re-welds the seam
      const p = p0.clone(); p.closed = false; p.add(new paper.Segment(p0.firstSegment.point, p0.firstSegment.handleIn, null));
      for (const q of openParts(p.subtract(clear, { trace: false }))) { if (cap) q.data.cap = cap; trimmed.push(q); }
    }
    return { closed: null, open: [...trimmed, ...trimOpen(open, clear, 'subtract')] };
  }
  /** a group whose shapes have operations of their own: each works on the result of those below it */
  function evalMixed(n, kids) {
    let { closed, open } = kids[0]; const clears = [];
    for (let i = 1; i < kids.length; i++) {
      const shape = kids[i].closed, operation = operationOf(n, i);
      if (operation === 'join' || operation === 'exclude') open = open.concat(kids[i].open);
      if (!shape) continue;
      if (operation === 'cut' && n.children[i].edge === 'open') { clears.push(shape); continue; }
      if (operation === 'join') closed = uniteAll([closed, shape]);
      else if (operation === 'exclude') closed = closed ? closed.exclude(shape) : shape;
      else { const method = operation === 'cut' ? 'subtract' : 'intersect'; closed = closed && closed[method](shape); open = trimOpen(open, shape, method); }
      if (isEmpty(closed)) closed = null;
    }
    if (closed && +n.fillet > 0) closed = fillet(closed, +n.fillet);
    return clears.length ? clearOutline(closed, open, uniteAll(clears), n.cap) : { closed, open };
  }
  function evalRaw(n) {
    if (!n || n.hidden) return EMPTY();
    if (n.shape) return evalShape(n);
    const kids = (n.children || []).map(evalNode);
    if (!kids.length) return EMPTY();
    if (isMixed(n)) return evalMixed(n, kids);
    switch (n.op) {
      case 'subtract': {
        // Cutters are children[1..]. A cutter with edge:'open' is a clearance cutter: it removes outline
        // without drawing its own boundary (the closed result is opened into stroked segments).
        const kidsC = kids.slice(1), nodesC = n.children.slice(1);
        const cutter = uniteAll(kidsC.filter((k, i) => nodesC[i].edge !== 'open').map(k => k.closed));
        const clear = uniteAll(kidsC.filter((k, i) => nodesC[i].edge === 'open').map(k => k.closed));
        const subj = kids[0];
        let closed = subj.closed ? (cutter ? subj.closed.subtract(cutter) : subj.closed) : null;
        if (isEmpty(closed)) closed = null;
        if (closed && +n.fillet > 0) closed = fillet(closed, +n.fillet);
        let open = [];
        for (const p of subj.open) {
          const cap = p.data.cap;
          for (const q of cutter ? openParts(p.subtract(cutter, { trace: false })) : [p.clone()]) { if (cap) q.data.cap = cap; open.push(q); }
        }
        if (clear) {
          return clearOutline(closed, open, clear, n.cap);
        }
        return { closed, open };
      }
      case 'intersect': {
        const subj = kids[0];
        let mask = null;
        for (const k of kids.slice(1)) if (k.closed) mask = mask ? mask.intersect(k.closed) : k.closed;
        if (!mask) return subj;
        const closed = subj.closed ? subj.closed.intersect(mask) : null;
        const open = [];
        for (const p of subj.open) { const cap = p.data.cap; for (const q of openParts(p.intersect(mask, { trace: false }))) { if (cap) q.data.cap = cap; open.push(q); } }
        return { closed: isEmpty(closed) ? null : closed, open };
      }
      case 'compound': {
        // One filled outline made of subpaths, like an SVG <path> with several M…Z runs: holes come from
        // winding (fillRule 'nonzero', the default) or parity ('evenodd'). Each child keeps its own drawn
        // direction, so an imported counter stays a counter while its anchors are edited. Open children
        // are closed implicitly, as SVG fill does.
        const subs = [];
        for (const k of kids) {
          if (k.closed) for (const p of (k.closed.children ? k.closed.children : [k.closed])) subs.push(p.clone());
          for (const o of k.open) { const c = o.clone(); c.closed = true; subs.push(c); }
        }
        if (!subs.length) return EMPTY();
        const cp = new paper.CompoundPath({ children: subs, insert: false });
        cp.fillRule = n.fillRule === 'evenodd' ? 'evenodd' : 'nonzero';
        const res = cp.resolveCrossings().reorient(cp.fillRule === 'nonzero', true);
        return { closed: isEmpty(res) ? null : res, open: [] };
      }
      case 'exclude': {
        let acc = null;
        for (const k of kids) if (k.closed) acc = acc ? acc.exclude(k.closed) : k.closed;
        return { closed: acc, open: kids.flatMap(k => k.open) };
      }
      case 'union':
      default:
        return { closed: uniteAll(kids.map(k => k.closed)), open: kids.flatMap(k => k.open) };
    }
  }

  // ---------- symmetry ----------
  function symmetryGroup(sym) {
    if (sym?.off) return [[1, 0, 0, 1]];
    const rotations = Math.max(1, Math.min(32, Math.round(Number(sym?.rotate) || 1)));
    const mirror = sym?.mirror;
    // Two perpendicular mirrors add a half-turn. For odd rotation counts the closure has 2n rotations.
    const count = mirror === 'xy' && rotations % 2 ? rotations * 2 : rotations;
    const out = [];
    const reflection = mirror === 'y' ? [1, 0, 0, -1] : [-1, 0, 0, 1];
    for (let i = 0; i < count; i++) {
      const angle = 2 * Math.PI * i / count;
      const c = Math.abs(Math.cos(angle)) < 1e-12 ? 0 : Math.cos(angle);
      const v = Math.abs(Math.sin(angle)) < 1e-12 ? 0 : Math.sin(angle);
      out.push([c, -v, v, c]);
    }
    if (mirror) for (const [a, b, c, d] of out.slice()) out.push([a * reflection[0], b * reflection[3], c * reflection[0], d * reflection[3]]);
    return out;
  }
  const toMatrix = T => new paper.Matrix(T[0], T[2], T[1], T[3], C - C * T[0] - C * T[1], C - C * T[2] - C * T[3]);
  // The symmetry axis: a line through (x, y) whose direction is 'angle' degrees clockwise from vertical
  // (default: the vertical centre line). mirror 'x' reflects across that line, 'y' across its perpendicular,
  // rotate n turns about (x, y).
  function axisOf(sym) { const a = (sym && sym.axis) || {}; return { x: num(a.x, C), y: num(a.y, C), angle: num(a.angle, 0) }; }
  function axisFrame(sym) { const a = axisOf(sym); return new paper.Matrix().translate(a.x, a.y).rotate(a.angle); }
  function symMatrices(sym) {
    const F = axisFrame(sym), Fi = F.inverted();
    return symmetryGroup(sym).map(T => F.clone().append(new paper.Matrix(T[0], T[2], T[1], T[3], 0, 0)).append(Fi));
  }
  /** Symmetry images as [a,b,c,d,tx,ty] (identity first). */
  function symmetryMatrices(sym) { return symMatrices(sym).map(M => [M.a, M.b, M.c, M.d, M.tx, M.ty]); }
  // draw-half: the drawn geometry is clipped to one side of the axis (the side holding most of it) before it
  // is mirrored, so the two halves meet exactly on the axis and unite without a seam or a doubled sliver.
  function halfRegion(sym, closed, open) {
    const L = 1000, F = axisFrame(sym), m = sym.mirror;
    const sides = m === 'xy' ? [[-L, -L], [0, -L], [0, 0], [-L, 0]].map(([x, y]) => [x, y, L, L])
      : m === 'y' ? [[-L, -L, 2 * L, L], [-L, 0, 2 * L, L]] : [[-L, -L, L, 2 * L], [0, -L, L, 2 * L]];
    const regions = sides.map(([x, y, w, h]) => { const r = new paper.Path.Rectangle({ point: [x, y], size: [w, h], insert: false }); r.transform(F); return r; });
    const score = rg => {
      if (closed) { const i = closed.intersect(rg); return Math.abs(i.area || 0); }
      return open.reduce((t, o) => t + clipOpen(o, rg).reduce((u, q) => u + q.length, 0), 0);
    };
    let best = regions[0], bs = -1;
    for (const rg of regions) { const v = score(rg); if (v > bs + 1e-6) { bs = v; best = rg; } }
    return best;
  }
  // One-sided mirroring: the icon is drawn on one side of the mirror line and the other side only ever shows its
  // reflection. A form drawn mostly on the other side is folded over, and what still crosses the axis is cut there, so
  // nothing shows twice. The recipe keeps every form where it was drawn. Forms marked beforeMirror were already on the
  // other side when the mirror was turned on; they are cut away instead, and return when it is turned off.
  const SIDES = { x: ['left', 'right'], y: ['top', 'bottom'] };
  function oneSide(sym) { return sym && !sym.off && (sym.rotate || 1) <= 1 && !sym.half && SIDES[sym.mirror]?.includes(sym.oneSided) ? sym.oneSided : null; }
  const across = sym => sym.mirror === 'y' ? 'y' : 'x', beyond = side => side === 'left' || side === 'top' ? 1 : -1;
  /** signed distance from the mirror line: negative on its left, or above it */
  function fromAxis(sym, point) { return axisFrame(sym).inverted().transform(P(point.x, point.y))[across(sym)]; }
  function sideRegion(sym, side) {
    const L = 1000, low = beyond(side) > 0 ? -L : 0, flat = across(sym) === 'y', r = new paper.Path.Rectangle({ point: flat ? [-L, low] : [low, -L], size: flat ? [2 * L, L] : [L, 2 * L], insert: false });
    r.transform(axisFrame(sym)); return r;
  }
  /** how far the middle of a node's result is from the mirror line, or 0 when it draws nothing; space: node to glyph */
  function middleFromAxis(sym, node, space) {
    const r = evalNode(node); if (!r.closed && !r.open.length) return 0;
    applyMatrix(r, axisFrame(sym).inverted().append(space)); return resultBounds(r).center[across(sym)];
  }
  /** with one-sided mirroring: how far a point, or the middle of a node, is into the side that is not drawn */
  const pastMirror = (sym, point) => fromAxis(sym, point) * beyond(oneSide(sym)), middlePast = (sym, node, space) => middleFromAxis(sym, node, space) * beyond(oneSide(sym));
  /** calls visit for each form that is folded as a whole: a shape, or a group with symmetry of its own */
  function eachFold(node, space, visit, path = []) {
    if (!node || node.hidden) return node;
    if (node.shape || hasArray(node) || pulsing(node) || node.symmetry && symmetryGroup(node.symmetry).length > 1) return visit(node, space, path);
    const inner = space.clone().append(new paper.Matrix(...nodeMatrix(node)));
    let changed = false;
    const children = (node.children || []).map((child, i) => { const next = eachFold(child, inner, visit, path.concat(i)); changed ||= next !== child; return next; });
    return changed ? { ...node, children } : node;
  }
  function foldNode(node, sym) {
    const side = oneSide(sym); if (!side) return node;
    const reflection = symMatrices(sym)[1];
    const fold = (n, space) => {
      if (!n.beforeMirror && arrayMatrices(n.array)) { // every copy goes to the side it belongs to
        const { array, combine, edge, ...one } = n;
        return { op: 'union', ...(combine ? { combine } : {}), ...(edge ? { edge } : {}), children: arrayOf(n).map(place => { const next = fold(one, space.clone().append(place)); return { ...one, foldMatrix: next.foldMatrix ? place.append(next.foldMatrix) : place }; }) };
      }
      if (n.beforeMirror || middleFromAxis(sym, n, space) * beyond(side) <= 1e-3) return n;
      return { ...n, foldMatrix: space.inverted().append(reflection).append(space) }; // only in the evaluated copy
    };
    return eachFold(node, new paper.Matrix(), fold);
  }
  /** Turns on one-sided mirroring for the icon, on the side that shows more of the drawing. */
  function startOneSided(glyph) {
    const sym = glyph.symmetry, layers = glyph.layers.filter(layer => layer.symmetry !== false);
    const shown = side => layers.reduce((total, layer) => {
      const { closed, open } = evalNode(mirroredPart(layer, glyph)), region = sideRegion(sym, side);
      return total + (closed ? Math.abs(closed.intersect(region).area || 0) : 0) + open.flatMap(o => clipOpen(o, region)).reduce((t, o) => t + o.length, 0);
    }, 0);
    const [first, second] = SIDES[sym.mirror]; sym.oneSided = shown(second) > shown(first) + 1e-6 ? second : first;
    for (const layer of layers) eachFold(mirroredPart(layer, glyph), new paper.Matrix(), (n, space) => {
      if (middlePast(sym, n, space) > 1e-3) n.beforeMirror = true;
      return n;
    });
    keepWhatIsAlone(glyph);
  }
  /**
   * Shapes that lie wholly on the other side stay as they are, unmirrored, unless the reflection takes their place: then it
   * runs along all of them, no more than SAME away. What crosses the line is cut there.
   */
  const SAME = 1.5;
  function keepWhatIsAlone(glyph) {
    const sym = glyph.symmetry, flip = symMatrices(sym)[1], near = [], found = []; sym.settled = true;
    const drawn = (n, space, matrix) => { const r = applyMatrix(evalNode(n), matrix.clone().append(space)); return [...(r.closed ? r.closed.children || [r.closed] : []), ...r.open]; };
    for (const layer of glyph.layers) if (layer.symmetry !== false && layer.node) {
      const list = listsItems(layer), space = list ? new paper.Matrix(...nodeMatrix(layer.node)) : new paper.Matrix();
      for (const item of list ? layer.node.children : [layer.node]) {
        if (leftAlone(item, sym)) continue; const forms = []; eachFold(item, space, (n, at) => { forms.push({ n, at }); return n; }); if (!forms.length) continue;
        const paths = forms.flatMap(({ n, at }) => drawn(n, at, new paper.Matrix())), past = forms.every(({ n }) => n.beforeMirror) && paths.every(path => path.segments.every(({ point }) => pastMirror(sym, point) >= -1e-3));
        if (past) found.push({ item, paths }); else near.push(...forms.flatMap(({ n, at }) => drawn(n, at, flip)));
      }
    }
    const replaced = path => Array.from({ length: 13 }, (_, i) => path.getPointAt(path.length * i / 12)).every(point => !point || near.some(other => other.getNearestPoint(point).getDistance(point) <= SAME));
    let kept = false; for (const { item, paths } of found) if (!paths.every(replaced)) { eachFold(item, new paper.Matrix(), n => { delete n.beforeMirror; return n; }); item.unmirrored = true; kept = true; }
    return kept;
  }
  /** For drawings from before shapes could be left out of the mirror. True when that brought something back. */
  function settleMirror(glyph) { return !!oneSide(glyph.symmetry) && !glyph.symmetry.settled && keepWhatIsAlone(glyph); }
  function stopOneSided(glyph) {
    for (const key of ['oneSided', 'settled', 'only']) delete glyph.symmetry[key];
    // a component made from the mirrored drawing keeps its own side and marks
    const clear = n => { if (!n || n.symmetry?.oneSided) return; delete n.beforeMirror; if (!n.keepsOut) delete n.unmirrored; delete n.mirrored; (n.children || []).forEach(clear); };
    glyph.layers.forEach(layer => clear(layer.node));
  }
  function clipOpen(o, region) {
    const r = o.intersect(region, { trace: false });
    const parts = (r.children ? r.children.slice() : [r]).filter(q => q.segments && q.segments.length > 1 && q.length > 1e-4);
    parts.forEach(q => { q.data = Object.assign({}, o.data); });
    return parts;
  }
  /** the part of a drawing that is repeated: what is drawn, without what one-sided mirroring or draw-half cuts away */
  function halfOf({ closed, open }, sym) {
    const side = oneSide(sym);
    if (side || sym.half && sym.mirror) {
      const rg = side ? sideRegion(sym, side) : halfRegion(sym, closed, open);
      if (closed) closed = closed.intersect(rg);
      // A line that runs along the axis is on both sides, so it is kept whole.
      open = open.flatMap(o => side && Math.max(...o.segments.map(s => Math.abs(fromAxis(sym, s.point)))) < 1e-3 && !o.curves.some(c => c.hasHandles()) ? [o] : clipOpen(o, rg));
    }
    return { closed, open };
  }
  function applySym(base, sym) {
    const Ms = symMatrices(sym);
    if (Ms.length < 2) return base;
    const { closed, open } = halfOf(base, sym), cl = [], op = [];
    for (const M of Ms) {
      if (closed && !isEmpty(closed)) { const c = closed.clone(); c.transform(M); cl.push(c); }
      for (const o of open) { const c = o.clone(); c.transform(M); c.data.cap = o.data.cap; if (sym.join === false) c.data.apart = [sym.mirror, ...Ms[1].values].join(); op.push(c); }
    }
    const u = uniteAll(cl), lines = dedupeOpen(op);
    return { closed: u && !isEmpty(u) ? u : null, open: sym.join === false ? lines : joinOpen(lines) };
  }
  // ---------- editing helpers: shape -> pen, insert an anchor on a segment ----------
  const r4 = v => Math.round(v * 10000) / 10000;
  function segsToPts(path) {
    return path.segments.map(sg => {
      const q = { x: r4(sg.point.x), y: r4(sg.point.y) };
      if (!sg.handleIn.isZero()) q.in = [r4(sg.handleIn.x), r4(sg.handleIn.y)];
      if (!sg.handleOut.isZero()) q.out = [r4(sg.handleOut.x), r4(sg.handleOut.y)];
      return q;
    });
  }
  /** Converts a primitive into an editable pen node in place (same transform, role and cutter edge; from: <shape>). */
  function toPen(n) {
    if (!n || !n.shape) return null;
    if (n.shape === 'pen' && !(n.deform?.length) && !(n.pts || []).some(point => point.r > 0)) return JSON.parse(JSON.stringify(n));
    const keep = {};
    for (const key of ['name', 'transform', 'symmetry', 'symmetryStage', 'array', 'pulses', 'edge', 'cap', 'hidden', 'fillRule', 'roundingAnchors', 'component', ...OPERAND_KEYS]) if (n[key] != null) keep[key] = JSON.parse(JSON.stringify(n[key]));
    // Bake the visible local geometry once; deformers and parametric radii must not run again afterward.
    let items = shapeItems(n);
    for (const deformer of n.deform || []) if (DEFORMERS[deformer.type]) items = DEFORMERS[deformer.type](items, deformer);
    if (!items.length) return null;
    const children = items.map(path => ({ shape: 'pen', closed: path.closed, pts: segsToPts(path), ...(n.cap ? { cap: n.cap } : {}) }));
    if (children.length === 1) return Object.assign(children[0], { from: n.shape }, keep);
    // Keep counters together, even when the same SVG also includes open strokes.
    const closed = children.filter(path => path.closed), open = children.filter(path => !path.closed);
    if (!open.length) return Object.assign({ op: 'compound', children, from: n.shape }, keep);
    const combined = closed.length > 1 ? [{ op: 'compound', children: closed, ...(n.fillRule ? { fillRule: n.fillRule } : {}) }, ...open] : children;
    return Object.assign({ op: 'union', children: combined, from: n.shape }, keep);
  }
  /** Inserts an anchor on a pen node's nearest segment to (x, y) (node-local units). Returns { node, index, dist } or null. */
  function insertPoint(n, x, y) {
    const pts = (n.pts || []); if (pts.length < 2) return null;
    const h = v => (Array.isArray(v) ? P(v[0], v[1]) : null);
    const path = new paper.Path({ segments: pts.map(q => new paper.Segment(P(q.x, q.y), h(q.in), h(q.out))), closed: !!n.closed, insert: false });
    const loc = path.getNearestLocation(P(x, y)); if (!loc) return null;
    const ci = loc.curve.index, t = loc.time;
    if (t < 1e-3 || t > 1 - 1e-3) return null;
    loc.curve.divideAtTime(t);
    const out = segsToPts(path);
    const at = ci + 1;
    out.forEach((q, j) => { const src = j < at ? pts[j] : j > at ? pts[j - 1] : null; if (src) for (const key of ['r', 'corner', 'end']) if (src[key]) q[key] = src[key]; });
    const node = JSON.parse(JSON.stringify(n)); node.pts = out;
    if (Array.isArray(node.roundingAnchors)) node.roundingAnchors = [...node.roundingAnchors.map(index => index >= at ? index + 1 : index), at];
    return { node, index: at, dist: loc.point.getDistance(P(x, y)) };
  }
  const round3 = v => Math.round(v * 1000) / 1000;
  function pathKey(p) { return p.curves.map(curve => curve.values.map(round3).join(',')).join(' '); }
  function dedupeOpen(paths) {
    const seen = new Set(), out = [];
    for (const p of paths) {
      const k = pathKey(p), r = p.clone(); r.reverse(); const kr = pathKey(r);
      if (seen.has(k) || seen.has(kr)) continue;
      seen.add(k); out.push(p);
    }
    return out;
  }
  function joinOpen(paths, tol = 1e-3) {
    const list = paths.slice(), endsOf = p => { if (p.closed) return [NaN, NaN, NaN, NaN]; const { point: a } = p.firstSegment, { point: b } = p.lastSegment; return [a.x, a.y, b.x, b.y]; }, near = (x, y, u, v) => Math.abs(x - u) <= tol && Math.hypot(x - u, y - v) <= tol, spots = list.map(endsOf); // read once: every pair is compared
    let changed = true;
    while (changed) {
      changed = false;
      outer: for (let i = 0; i < list.length; i++) for (let j = 0; j < list.length; j++) {
        if (i === j) continue;
        const [x0, y0, x1, y1] = spots[i], [u0, v0, u1, v1] = spots[j]; if (!(near(x0, y0, u0, v0) || near(x0, y0, u1, v1) || near(x1, y1, u0, v0) || near(x1, y1, u1, v1))) continue;
        const a = list[i], b = list[j];
        if (a.closed || b.closed || (a.data.cap || '') !== (b.data.cap || '') || a.data.apart && a.data.apart === b.data.apart) continue; // halves that were not to merge
        const cap = a.data.cap, apart = a.data.apart || b.data.apart;
        a.join(b, tol);
        if (cap) a.data.cap = cap; if (apart) a.data.apart = apart;
        spots[i] = endsOf(a); list.splice(j, 1); spots.splice(j, 1);
        changed = true;
        break outer;
      }
    }
    for (const p of list) {
      if (!p.closed && p.segments.length > 2 && p.firstSegment.point.isClose(p.lastSegment.point, tol)) {
        const last = p.lastSegment; p.firstSegment.handleIn = last.handleIn.clone(); last.remove(); p.closed = true;
      }
    }
    return list;
  }

  // Anchor tags refer to source segment indices, before set rounding inserts new segments.
  /**
   * Where marked anchors are in the result, as { point, value }. `marks(node)` gives null for a path without any, or a
   * function from an anchor's index to its mark (undefined: none).
   */
  function markedPoints(node, marks, ancestors = []) {
    if (!node || node.hidden) return [];
    if (!node.shape) return (node.children || []).flatMap(child => markedPoints(child, marks, ancestors.concat(node)));
    const valueOf = marks(node); if (!valueOf) return [];
    // A baked radius puts more points in the path, so the anchors are found without it.
    if (node.shape === 'pen' && node.pts.some(point => point.r > 0)) { const [x, y, w, h] = rawBounds(node); node = { ...node, ...(hasTransform(node.transform) ? { transform: { origin: [x + w / 2, y + h / 2], ...node.transform } } : {}), pts: node.pts.map(point => ({ ...point, r: 0 })) }; }
    // The anchors are those of the shape as drawn; its own symmetry and array repeat them.
    const mirrored = symmetryGroup(node.symmetry).length > 1, places = (hasArray(node) || pulsing(node)) && placesOf(node);
    const result = mirrored ? evalRaw(node) : evalNode(places ? { ...node, array: null, pulses: null } : node);
    let points = [...(result.closed ? result.closed.children || [result.closed] : []), ...result.open].flatMap(path => path.segments.map(segment => segment.point.clone()));
    points = points.map((point, index) => ({ point, value: valueOf(index) })).filter(({ value }) => value !== undefined);
    const put = matrices => { points = points.flatMap(({ point, value }) => matrices.map(matrix => ({ point: matrix.transform(point), value }))); };
    if (mirrored) {
      put(symMatrices(node.symmetry));
      if (hasTransform(node.transform)) { const bounds = node.transform.origin ? null : resultBounds(applySym(result, node.symmetry)); put([transformMatrix(node.transform, bounds ? bounds.center : null)]); }
    }
    if (places) put(places);
    if (mirrored && node.foldMatrix) put([node.foldMatrix]);
    for (const ancestor of ancestors.slice().reverse()) {
      put(symMatrices(ancestor.symmetry)); const matrix = new paper.Matrix(...nodeMatrix(ancestor)); put(placesOf(ancestor).map(place => place.append(matrix)));
    }
    return points;
  }
  /** where the anchors of paths with corner tags are: the tagged ones, or those that stay sharp */
  const cornerPoints = (node, tagged, ancestors) => markedPoints(node, n => Array.isArray(n.roundingAnchors) ? index => n.roundingAnchors.includes(index) === tagged || undefined : null, ancestors).map(({ point }) => point);
  /** where exceptions are: anchors with a corner of their own, or ends of lines with an end of their own */
  const ownPoints = (node, key, ancestors) => markedPoints(node, n => n.shape === 'pen' && n.pts?.some(point => point[key]) ? index => n.pts[index]?.[key] : null, ancestors);
  function excludedForGlyph(glyph, layerIndex) {
    return (glyph.layers || []).flatMap((layer, index) => {
      if (layerIndex != null && index !== layerIndex) return [];
      const points = roundingExcluded(layer.node);
      return layer.symmetry === false ? points : points.flatMap(point => symMatrices(glyph.symmetry).map(matrix => matrix.transform(point)));
    });
  }
  const roundingExcluded = (node, ancestors) => cornerPoints(node, false, ancestors);
  const radiusAt = (radius, excluded, tagged = [], corner = null) => point => {
    const here = other => other.isClose(point, 1e-4);
    return excluded.some(here) ? 0 : corner && tagged.some(here) ? corner : radius;
  };
  /** the corner at each point: the exception there, or what `rest` says */
  const withOwn = (own, rest) => own.length ? point => { const here = own.find(({ point: other }) => other.isClose(point, 1e-4)); return here ? { style: here.value.style, size: cutBack(here.value), own: here.spot } : rest(point); } : rest;
  const spotted = marks => marks.map(mark => ({ ...mark, spot: { cut: 0 } }));

  /** the shapes that the icon's mirror can repeat */
  const mirrorItems = glyph => glyph.layers.filter(layer => layer.symmetry !== false && layer.node).flatMap(layer => listsItems(layer) ? layer.node.children : [layer.node]);
  /** a shape that a mirror does not repeat: taken out by itself, or not one of those that it is for */
  const leftAlone = (item, sym) => !!item && (!!item.unmirrored || !!sym?.only && !item.mirrored);
  /** the shapes that the mirror is for, or null when it is for the whole icon */
  const mirrorMembers = glyph => glyph.symmetry?.only ? mirrorItems(glyph).filter(item => item.mirrored) : null;
  /** makes the mirror of the icon about these shapes; with null about all of them */
  function mirrorOnly(glyph, items) {
    delete glyph.symmetry.only; for (const item of mirrorItems(glyph)) { delete item.mirrored; if (items) delete item.unmirrored; }
    if (items) { glyph.symmetry.only = true; for (const item of items) item.mirrored = true; }
  }

  /** the layer without the shapes that its mirror leaves alone, and those shapes; null when there are none */
  function leftOut(layer, glyph) {
    // a component made from a mirrored drawing holds that drawing, and mirrors it itself
    const made = layer.node?.symmetryStage === 'layer' && layer.node.children?.length === 1 ? layer.node : null, sym = made ? made.symmetry : layer.symmetry === false ? null : glyph.symmetry;
    if (!layer.node || !sym || symmetryGroup(sym).length < 2) return null;
    const node = made ? made.children[0] : layer.node, list = listsItems({ node }), items = list ? node.children : [node]; if (!items.some(item => leftAlone(item, sym))) return null;
    const part = children => list ? { ...node, children } : children[0] || { op: 'union', children: [] };
    return { made, sym, mirrored: part(items.filter(item => !leftAlone(item, sym))), alone: items.filter(item => leftAlone(item, sym)).map(item => part([item])) };
  }
  /** the shapes of a layer that its mirror repeats */
  const mirroredPart = (layer, glyph) => { const apart = leftOut(layer, glyph); return !apart || apart.made ? layer.node : apart.mirrored; };

  const halves = sym => sym ? { ...sym, join: false } : sym, unjoined = node => ({ ...node, ...(node.symmetry ? { symmetry: halves(node.symmetry) } : {}), ...(node.children ? { children: node.children.map(unjoined) } : {}) });
  function evalLayer(layer, glyph) {
    if (layer.travel && layer.node) { layer = { ...layer, node: unjoined(layer.node) }; glyph = { ...glyph, symmetry: halves(glyph.symmetry) }; } // each half of a mirror has a pulse of its own
    const apart = leftOut(layer, glyph); if (!apart) return cutTravel(evalWhole(layer, glyph), layer.travel);
    const { made, sym } = apart, holder = made && { ...made, transform: undefined };
    const kids = [evalWhole({ ...layer, node: made ? { ...holder, children: [apart.mirrored] } : apart.mirrored }, glyph), ...apart.alone.map(node => evalWhole({ ...layer, symmetry: false, node: made ? { ...holder, symmetry: false, symmetryStage: undefined, children: [node] } : node }, glyph))];
    const closed = uniteAll(kids.map(kid => kid.closed)), open = kids.flatMap(kid => kid.open), out = { closed: isEmpty(closed) ? null : closed, open: sym.join === false ? open : joinOpen(open), joins: kids.flatMap(kid => kid.joins), ends: kids.flatMap(kid => kid.ends) };
    if (made && hasTransform(made.transform)) {
      const bounds = made.transform.origin ? null : resultBounds(out), M = transformMatrix(made.transform, bounds ? bounds.center : null); applyMatrix(out, M);
      for (const mark of [...out.joins, ...out.ends]) { const { x, y } = M.transform(P(mark.x, mark.y)); mark.x = x; mark.y = y; }
    }
    return cutTravel(out, layer.travel);
  }
  function evalWhole(layer, glyph) {
    // A promoted component retains the original layer-stage symmetry order:
    // fillet closed source contours first, then mirror the complete form.
    const deferred = layer.node.symmetryStage === 'layer';
    const drawn = deferred ? {...layer.node,symmetry:false,transform:undefined} : layer.node;
    const source = foldNode(drawn, deferred ? layer.node.symmetry : layer.symmetry === false ? null : glyph.symmetry), full = deferred ? layer.node : source;
    const base = evalNode(source);
    // One setting for every corner of the icon, or in older drawings the library's rounding and the tagged corners.
    const whole = glyph.corner?.all ? glyph.corner : null, own = glyph.unrounded ? [] : spotted(ownPoints(full, 'corner')), rounding = whole ? cutBack(whole) : Math.max(0, num(layer.rounding ?? glyph.setStyle?.rounding));
    const corner = !whole && glyph.corner ? cornerOf(glyph, layer) : null, tagged = corner?.size > 0 ? cornerPoints(full, true) : [];
    const rounds = rounding > 0 || tagged.length > 0 || own.length > 0, excluded = rounds && !whole ? roundingExcluded(full) : [];
    const policy = (own, excluded, tagged) => withOwn(own, whole ? () => ({ style: whole.style, size: rounding }) : radiusAt(rounding, excluded, tagged, corner));
    if (rounds && base.closed) base.closed = fillet(base.closed, deferred ? policy(ownPoints(source, 'corner').map((mark, i, all) => ({ ...mark, spot: own[i * (own.length / all.length)]?.spot })), whole ? [] : roundingExcluded(source), tagged.length ? cornerPoints(source, true) : []) : policy(own, excluded, tagged));
    const useSym = layer.symmetry !== false;
    let closed = base.closed, open = base.open;
    if(deferred) {
      ({closed,open}=applySym({closed,open},layer.node.symmetry));
      if(hasTransform(layer.node.transform)) {
        const result={closed,open},bounds=layer.node.transform.origin?null:resultBounds(result);
        applyMatrix(result,transformMatrix(layer.node.transform,bounds?bounds.center:null));
      }
    }
    if (useSym && glyph.symmetry && symmetryGroup(glyph.symmetry).length > 1) ({ closed, open } = applySym(base, glyph.symmetry));
    if (!(useSym && glyph.symmetry?.mirror && !glyph.symmetry.off && glyph.symmetry.join === false)) open = joinOpen(open); // its halves stay apart
    const images = layer.symmetry === false ? null : symMatrices(glyph.symmetry), copies = points => images ? points.flatMap(point => images.map(matrix => matrix.transform(point))) : points, repeat = marks => images ? marks.flatMap(mark => images.map(matrix => ({ ...mark, point: matrix.transform(mark.point) }))) : marks;
    if (rounds && open.length) { const at = policy(repeat(own), copies(excluded), copies(tagged)); open = open.map(path => filletCurves(path, at)); }
    // An exception that joins in another way than the rest, and an end of its own, are drawn as pieces; see strokeTipsSVG.
    const join = whole ? joinOf(whole) : null, joins = own.some(({ value }) => joinOf(value) !== join) ? repeat(own).map(({ point, value, spot }) => ({ x: point.x, y: point.y, reach: spot.cut, look: joinOf(value) })) : [];
    return { closed: isEmpty(closed) ? null : closed, open, joins, ends: repeat(ownPoints(full, 'end')).map(({ point, value }) => ({ x: point.x, y: point.y, reach: 0, look: value })) };
  }

  // ---------- path data ----------
  const fmt = v => { const s = (Math.round(v * 1000) / 1000).toString(); return s === '-0' ? '0' : s; };
  function itemD(item) {
    if (!item) return '';
    const paths = item.children ? item.children : [item];
    let d = '';
    for (const p of paths) {
      const segs = p.segments; if (!segs.length) continue;
      d += 'M' + fmt(segs[0].point.x) + ' ' + fmt(segs[0].point.y);
      const n = segs.length, m = p.closed ? n : n - 1;
      for (let i = 0; i < m; i++) {
        const a = segs[i], b = segs[(i + 1) % n];
        if (a.handleOut.isZero() && b.handleIn.isZero()) d += 'L' + fmt(b.point.x) + ' ' + fmt(b.point.y);
        else {
          const c1 = a.point.add(a.handleOut), c2 = b.point.add(b.handleIn);
          d += 'C' + [c1.x, c1.y, c2.x, c2.y, b.point.x, b.point.y].map(fmt).join(' ');
        }
      }
      if (p.closed) d += 'Z';
    }
    return d;
  }

  /** Resolve every layer to path data. Returns [{ id, name, role, paint, opacity, visible, d, parts:[{d, cap}] }]. */
  function resolve(glyph, opts = {}) {
    return (glyph.layers || []).map((layer, layerIndex) => {
      let r;
      try { r = evalLayer(layer, glyph); } catch (err) { r = { closed: null, open: [], error: String(err && err.message || err) }; }
      const parts = [];
      const closedD = itemD(r.closed);
      const plain = r.open.filter(p => !p.data.cap).map(itemD).join('');
      if (closedD || plain) parts.push({ d: closedD + plain, cap: null });
      const byCap = {};
      for (const p of r.open) if (p.data.cap) (byCap[p.data.cap] = byCap[p.data.cap] || []).push(itemD(p));
      for (const cap in byCap) parts.push({ d: byCap[cap].join(''), cap });
      for (const key of ['joins', 'ends']) if (r[key]?.length) for (const part of parts) part[key] = r[key];
      const raw = {
        strokeWidth: layer.strokeWidth, strokeCap:layer.strokeCap,strokeJoin:layer.strokeJoin,rounding:layer.rounding,endRounding:layer.endRounding, id: layer.id, name: layer.name, role: layer.role || 'primary', paint: layer.paint || 'stroke', color: layer.color || null, fillColor:layer.fillColor || null,strokeColor:layer.strokeColor || null,colorToken:layer.colorToken || null,fillToken:layer.fillToken || null,strokeToken:layer.strokeToken || null,fillGradient:layer.fillGradient || null,
        opacity: layer.opacity == null ? 1 : layer.opacity, visible: layer.visible !== false,
        d: parts.map(p => p.d).join(''), parts, error: r.error || null,
      };
      r.closed?.remove();r.open.forEach(item=>item.remove());
      return opts.skipFusion || raw.error ? raw : resolveFusionLayer(layer,glyph,layerIndex,raw,{resolve,evalNode,strokeStyle,strokeTipsSVG,itemD},opts);
    });
  }

  // ---------- pixel hinting (preview only) ----------
  function hintD(d, sizePx, weight, paint) {
    if (!d) return { d, weight };
    const s = sizePx / 24;
    const wpx = Math.max(1, Math.round(weight * s));
    const off = paint === 'fill' ? 0 : (wpx % 2 ? 0.5 : 0);
    const snap = v => (Math.round(v * s - off) + off) / s;
    let cp; try { cp = new paper.CompoundPath(d); } catch (e) { return { d, weight }; }
    for (const p of cp.children) for (const seg of p.segments) seg.point = P(snap(seg.point.x), snap(seg.point.y));
    return { d: itemD(cp), weight: wpx / s };
  }

  // ---------- SVG ----------
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /** `part` is a part of a resolved layer, or only its own cap */
  function strokeStyle(glyph, opts = {}, part = null) {
    const partCap = typeof part === 'string' ? part : part?.cap, corner = glyph.corner?.all ? joinOf(glyph.corner) : null, ends = glyph.ends;
    const rounded = num(glyph.setStyle?.rounding) > 0;
    const roundedEnds = !ends && num(glyph.setStyle?.endRounding ?? glyph.setStyle?.rounding) > 0;
    const join = part?.joins ? 'bevel' : corner || (rounded ? 'round' : glyph.strokeJoin), cap = part?.ends || roundedEnds ? 'butt' : ends ? glyph.layerStrokeCap || partCap || ends : glyph.layerStrokeCap || partCap || glyph.strokeCap;
    return { cap: cap || opts.cap || 'round', join: join || opts.join || 'round', runtimeCap: cap || 'var(--icon-stroke-linecap,round)', runtimeJoin: join || 'var(--icon-stroke-linejoin,round)' };
  }
  // SVG round caps cannot express a corner radius, and one path has one kind of join and end. So the tips of rounded ends,
  // and all joins or ends of a path where a point is an exception, are drawn explicitly. They are in stroke-width units, so
  // runtime CSS width overrides still scale them.
  function strokeTipsSVG(glyph, d, opts = {}) {
    const radius = glyph.ends ? 0 : Math.max(0, num(glyph.setStyle?.endRounding ?? glyph.setStyle?.rounding)), { joins, ends } = opts.part || {};
    if (!radius && !joins && !ends || !d) return '';
    const weight = opts.weight ?? strokeWeight(glyph);
    const excluded = radius ? excludedForGlyph(glyph, opts.layerIndex) : [], usual = strokeStyle(glyph, {}, opts.part?.cap), out = [];
    const makeTip = r => { const h = 0.5, k = 0.5522847498; return `M0 ${-h}L${fmt(h - r)} ${-h}C${fmt(h - r + k * r)} ${-h} ${h} ${fmt(-h + r - k * r)} ${h} ${fmt(-h + r)}L${h} ${fmt(h - r)}C${h} ${fmt(h - r + k * r)} ${fmt(h - r + k * r)} ${h} ${fmt(h - r)} ${h}L0 ${h}Z`; };
    const scale = opts.mode === 'baked' || opts.fixedWidth ? `transform="scale(${fmt(weight)})"` : `style="transform:scale(var(--icon-stroke-width,${weight}))"`;
    const add = (point, angle, shape, kind) => out.push(`<g ${kind} transform="translate(${fmt(point.x)} ${fmt(point.y)}) rotate(${fmt(angle)})"${opts.opacity != null && opts.opacity !== 1 ? ` opacity="${opts.opacity}"` : ''}><path d="${shape}" fill="${esc(opts.color || 'currentColor')}" ${scale}/></g>`);
    const lookAt = (marks, point) => { let best = null, near = Infinity; for (const mark of marks) { const far = Math.hypot(mark.x - point.x, mark.y - point.y); if (far <= mark.reach + 2e-3 && far < near) { best = mark; near = far; } } return best?.look; };
    const compound = new paper.CompoundPath(d);
    for (const path of compound.children) {
      if (!path.curves.length) continue;
      if (joins) path.segments.forEach((segment, i) => {
        const before = path.curves[(i - 1 + path.curves.length) % path.curves.length], after = path.curves[i % path.curves.length]; if (!path.closed && (i === 0 || i === path.segments.length - 1)) return;
        const a = before.getTangentAtTime(1), b = after.getTangentAtTime(0), turn = a.isZero() || b.isZero() ? 0 : a.getDirectedAngle(b); if (Math.abs(turn) < 1) return;
        const look = lookAt(joins, segment.point) || usual.join; if (look === 'bevel') return;
        const half = turn / 2 * Math.PI / 180, side = turn > 0 ? -.5 : .5, to = a => `${fmt(-side * Math.sin(a))} ${fmt(side * Math.cos(a))}`; // the outer edge is on the side it turns away from
        if (look === 'round') { const steps = Math.ceil(Math.abs(turn) / 90), step = 2 * half / steps, k = 4 / 3 * Math.tan(step / 4); let shape = `M0 0L${to(0)}`; for (let n = 0; n < steps; n++) { const p = n * step, q = p + step, at = (a, by) => `${fmt(-side * (Math.sin(a) + by * k * Math.cos(a)))} ${fmt(side * (Math.cos(a) - by * k * Math.sin(a)))}`; shape += `C${at(p, 1)} ${at(q, -1)} ${to(q)}`; } add(segment.point, a.angle, shape + 'Z', 'data-join="round"'); return; }
        const reach = 1 / Math.cos(half); if (!(reach <= 4)) return; // as SVG does, a very sharp point is cut off
        add(segment.point, a.angle, `M0 0L${to(0)}L${fmt(-side * Math.sin(half) * reach)} ${fmt(side * Math.cos(half) * reach)}L${to(2 * half)}Z`, 'data-join="miter"');
      });
      if (path.closed || !radius && !ends) continue;
      for (const [point, tangent] of [[path.firstSegment.point, path.getTangentAt(0)?.multiply(-1)], [path.lastSegment.point, path.getTangentAt(path.length)]]) {
        if (!tangent || tangent.isZero()) continue;
        const own = ends && lookAt(ends, point), look = own || (radius ? 'tip' : usual.cap); if (look === 'butt') continue;
        if (look !== 'tip') add(point, tangent.angle, makeTip(look === 'round' ? .5 : 0), `data-end="${look}"`);
        else add(point, tangent.angle, makeTip(excluded.some(other => other.isClose(point, 1e-4)) ? 0 : Math.min(0.5, radius / weight)), 'data-stroke-tip="true"');
      }
    }
    compound.remove(); return out.join('');
  }
  /**
   * opts.mode 'runtime' (default): stroke width / cap / join and role colours use CSS vars.
   * Positive set rounding draws explicit tips with the requested radius and rounds joins.
   * opts.mode 'baked': numbers inlined (for rasterising in tools that lack CSS — resvg).
   */
  function toSVG(glyph, opts = {}) {
    const mode = opts.mode || 'runtime';
    const weight = opts.weight != null ? opts.weight : (strokeWeight(glyph));
    const layers = opts.resolved || resolve(glyph,opts);
    const colours = Object.assign({}, ROLE_DEFAULTS, opts.colors || {});
    const body = [],defs=[];
    if(!opts.mono)body.push(referenceSVG(glyph));
    for (const [layerIndex, L] of layers.entries()) {
      if (L.error && L.visible) throw Error(L.error);
      if (!L.visible || !L.d) continue;
      const layerWeight = L.strokeWidth ?? weight, styled=layerStyleGlyph(glyph,L);
      const col = L.color || (mode === 'baked' ? (opts.mono ? '#000' : colours[L.role] || '#000') : ROLE_VARS[L.role] || 'currentColor');
      const paint=paintColors(L,glyph,{mode,mono:opts.mono,colors:mode==='baked'?colours:ROLE_VARS,fallback:col,useColorTokens:opts.useColorTokens});
      const gradient=gradientSVG(L,glyph,`export-${glyph.name}-${layerIndex}`,opts.mono,opts.useColorTokens);
      if(gradient){defs.push(gradient.defs);paint.fill=gradient.fill;}
      for (const part of L.parts) {
        const stroke = !part.fusion && (L.paint === 'stroke' || L.paint === 'both');
        const fill = !!part.fusion || L.paint === 'fill' || L.paint === 'both';
        const a = [`d="${part.d}"`];
        a.push(`fill="${fill ? esc(part.fusion ? paint.stroke : paint.fill) : 'none'}"`);
        if (fill) a.push('fill-rule="nonzero"');
        if (fill && (opts.mono || glyph.output?.profile === 'menu-bar' || glyph.output?.colorMode === 'single') && twoColors(L)) a.push('fill-opacity="0.35"');
        if (stroke) {
          a.push(`stroke="${esc(paint.stroke)}"`);
          const style = strokeStyle(styled, opts, part);
          if (mode === 'baked') a.push(`stroke-width="${layerWeight}" stroke-linecap="${style.cap}" stroke-linejoin="${style.join}"`);
          else a.push(`style="stroke-width:${L.strokeWidth ?? `var(--icon-stroke-width,${strokeWeight(glyph)})`};stroke-linecap:${style.runtimeCap};stroke-linejoin:${style.runtimeJoin}"`);
        }
        if (L.opacity !== 1) a.push(`opacity="${L.opacity}"`);
        if (mode === 'runtime') a.push(`data-layer="${esc(L.id)}" data-role="${L.role}"`);
        body.push(`<path ${a.join(' ')}/>`);
        if (stroke) body.push(strokeTipsSVG(styled, part.d, { mode, weight:layerWeight, fixedWidth:L.strokeWidth!=null, color: paint.stroke, opacity: L.opacity, layerIndex, part }));
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${opts.size || glyph.exportSize || 24}" height="${opts.size || glyph.exportSize || 24}"${glyph.name ? ` data-icon="${esc(glyph.name)}"` : ''}>${defs.length?`<defs>${defs.join('')}</defs>`:''}${body.join('')}</svg>`;
  }

  // ---------- stats ----------
  function walk(n, f) { if (!n) return; f(n); (n.children || []).forEach(c => walk(c, f)); }
  function stats(glyph) {
    let nodes = 0, shapes = 0, paths = 0, ops = 0, deformers = 0;
    for (const L of glyph.layers || []) walk(L.node, n => { nodes++; if (n.shape) { shapes++; if (n.shape === 'path') paths++; deformers += (n.deform || []).length; } else ops++; });
    return { layers: (glyph.layers || []).length, nodes, shapes, ops, paths, deformers };
  }

  /** Raw form geometry of one node (after its deformers / booleans, before symmetry) — for canvas guides and hit-testing. */
  /** the geometry of one node on the canvas: for an array that is the original, not its copies */
  function form(node, ancestors, rounding = 0, corner = null) {
    const r = evalNode(node?.array || node?.pulses ? { ...node, array: null, pulses: null } : node);
    for (const a of (ancestors || []).slice().reverse()) { const m = nodeMatrix(a); if (m.join() !== '1,0,0,1,0,0') applyMatrix(r, new paper.Matrix(m[0], m[1], m[2], m[3], m[4], m[5])); }
    if (rounding > 0 || corner) {
      const policy = corner ? withOwn(spotted(ownPoints(node, 'corner', ancestors)), () => ({ style: corner.style, size: cutBack(corner) })) : radiusAt(rounding, roundingExcluded(node, ancestors));
      if (r.closed) r.closed = fillet(r.closed, policy);
      r.open = joinOpen(r.open).map(path => filletCurves(path, policy));
    }
    return { closed: r.closed, open: r.open, d: itemD(r.closed) + r.open.map(itemD).join('') };
  }
  function scaleD(d, scale) { const cp = new paper.CompoundPath(d); cp.scale(scale, P(0,0)); return itemD(cp); }
  function translateD(d, dx, dy) { const cp = new paper.CompoundPath(d); cp.translate(P(dx, dy)); return itemD(cp); }

  return { pulsesOf: node => pulsesOf(node).map(m => [m.a, m.b, m.c, m.d, m.tx, m.ty]), resolve, toSVG, strokeStyle, strokeTipsSVG, form, translateD, scaleD, nodeMatrix, rawBounds, turnBounds, hasTransform, hintD, symmetryGroup, symmetryMatrices, axisOf, oneSide, startOneSided, stopOneSided, settleMirror, mirroredPart, mirrorItems, mirrorMembers, mirrorOnly, leftAlone, ownPoints, pastMirror, middlePast, eachFold, foldNode, halfOf, evalLayer, cornerPoints, symMatrices, spaceOf: node => new paper.Matrix(...nodeMatrix(node)), toPen, insertPoint, evalNode, stats, ROLE_VARS, ROLE_DEFAULTS, itemD, shapeItems, version: 1 };
}
