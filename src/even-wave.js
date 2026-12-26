/** Make an open, alternating pen line into an even sine-like wave in its shown space. */
const r4 = value => Math.round(value * 1e4) / 1e4;
const shown = (M, point) => ({ x: M[0] * point.x + M[2] * point.y + M[4], y: M[1] * point.x + M[3] * point.y + M[5] });
const vector = (M, point) => ({ x: M[0] * point.x + M[2] * point.y, y: M[1] * point.x + M[3] * point.y });
const inverse = M => { const d = M[0] * M[3] - M[1] * M[2]; return Math.abs(d) < 1e-9 ? null : [M[3] / d, -M[1] / d, -M[2] / d, M[0] / d]; };
const local = (I, point) => ({ x: r4(I[0] * point.x + I[2] * point.y), y: r4(I[1] * point.x + I[3] * point.y) });
const same = (a, b) => Math.abs(a - b) < 5e-5;

function wave(node, M) {
  if (node?.shape !== 'pen' || node.closed || !Array.isArray(node.pts) || node.pts.length < 4 || !Array.isArray(M) || !inverse(M)) return null;
  const points = node.pts.map(point => shown(M, point)); if (points.some(point => !Number.isFinite(point.x) || !Number.isFinite(point.y))) return null;
  const seen = ways(points).map(raw => measure(points, M, raw)).filter(Boolean).sort((a, b) => a.error - b.error); return seen[0] || null;
}
/** Directions the wave may run in. Crests lie on one line and troughs on another beside it, so each kind is measured by itself; ends that stop halfway are neither. */
function ways(points) {
  const line = { x: points.at(-1).x - points[0].x, y: points.at(-1).y - points[0].y }, fit = groups => {
    let xx = 0, xy = 0, yy = 0; for (const group of groups) { const mx = group.reduce((sum, p) => sum + p.x, 0) / group.length, my = group.reduce((sum, p) => sum + p.y, 0) / group.length; for (const p of group) { const x = p.x - mx, y = p.y - my; xx += x * x; xy += x * y; yy += y * y; } }
    if (xx + yy < 1e-9) return null; const turn = .5 * Math.atan2(2 * xy, xx - yy), way = { x: Math.cos(turn), y: Math.sin(turn) }; return way.x * line.x + way.y * line.y < 0 ? { x: -way.x, y: -way.y } : way;
  }, kinds = list => [list.filter((_, i) => i % 2), list.filter((_, i) => i % 2 === 0)], size = Math.hypot(line.x, line.y);
  return [fit(kinds(points.slice(1, -1))), fit(kinds(points)), size > 1e-6 ? { x: line.x / size, y: line.y / size } : null, fit([points])].filter(Boolean);
}
function measure(points, M, raw) {
  const angle = Math.atan2(raw.y, raw.x) * 180 / Math.PI, near = target => Math.abs((((angle - target) % 180) + 270) % 180 - 90) <= 10;
  const direction = near(0) ? { x: raw.x < 0 ? -1 : 1, y: 0 } : near(90) ? { x: 0, y: raw.y < 0 ? -1 : 1 } : raw, across = { x: -direction.y, y: direction.x };
  const along = points.map(point => point.x * direction.x + point.y * direction.y), offset = points.map(point => point.x * across.x + point.y * across.y);
  if (along.slice(1).some((value, index) => value - along[index] <= 1e-6)) return null;
  const kinds = Array(points.length).fill(null);
  for (let index = 1; index < points.length - 1; index++) {
    if (offset[index] > offset[index - 1] + 1e-6 && offset[index] > offset[index + 1] + 1e-6) kinds[index] = 'crest';
    else if (offset[index] < offset[index - 1] - 1e-6 && offset[index] < offset[index + 1] - 1e-6) kinds[index] = 'trough';
    else return null;
  }
  const mean = kind => { const all = offset.filter((_, index) => kinds[index] === kind); return all.reduce((sum, value) => sum + value, 0) / all.length; };
  let crest = mean('crest'), trough = mean('trough'); if (!Number.isFinite(crest) || !Number.isFinite(trough) || Math.abs(crest - trough) < 1e-6) return null;
  let center = (crest + trough) / 2, amplitude = Math.abs(crest - trough) / 2;
  for (const index of [0, points.length - 1]) {
    const neighbor = index ? index - 1 : 1, sign = offset[index] - center, other = offset[neighbor] - center;
    if (Math.abs(sign) > amplitude * .25 && sign * other < 0) kinds[index] = sign > 0 ? 'crest' : 'trough'; else kinds[index] = 'crossing';
  }
  crest = mean('crest'); trough = mean('trough'); center = (crest + trough) / 2; amplitude = Math.abs(crest - trough) / 2;
  if (amplitude < 1e-6) return null;
  const units = points.slice(1).map((_, index) => (index === 0 && kinds[0] === 'crossing' || index === points.length - 2 && kinds.at(-1) === 'crossing') ? .5 : 1), gap = (along.at(-1) - along[0]) / units.reduce((sum, value) => sum + value, 0);
  const level = { crest, trough, crossing: center }, error = offset.reduce((sum, value, index) => sum + Math.abs(value - level[kinds[index]]), 0) / amplitude + (direction === raw ? .25 : 0); // of two that fit, the level or upright one
  return { error, points, I: inverse(M), direction, across, along, offset, kinds, crest, trough, center, amplitude, gap, units };
}

export function isWave(node, M) { return !!wave(node, M); }

export function evenWave(node, M) {
  const data = wave(node, M); if (!data) return false;
  const { points, I, direction, across, along, kinds, crest, trough, center, gap, units } = data, next = node.pts.map(point => ({ ...point }));
  let place = along[0];
  next.forEach((point, index) => {
    if (index) place += units[index - 1] * gap;
    const level = kinds[index] === 'crest' ? crest : kinds[index] === 'trough' ? trough : center, at = local(I, { x: direction.x * place + across.x * level - M[4], y: direction.y * place + across.y * level - M[5] });
    point.x = at.x; point.y = at.y;
    const arm = (alongBy, acrossBy) => { const out = local(I, vector(M, { x: direction.x * alongBy + across.x * acrossBy, y: direction.y * alongBy + across.y * acrossBy })); return [out.x, out.y]; };
    if (index) point.in = arm(-(kinds[index - 1] === 'crossing' ? .1809 : .3642) * gap, 0);
    else delete point.in;
    if (index < next.length - 1) point.out = arm((kinds[index + 1] === 'crossing' ? .1809 : .3642) * gap, 0);
    else delete point.out;
    if (kinds[index] === 'crossing') {
      const neighbor = index ? index - 1 : 1, acrossBy = (kinds[neighbor] === 'crest' ? crest : trough) - center;
      if (index) point.in = arm(-.1631 * gap, acrossBy * .5123);
      else point.out = arm(.1631 * gap, acrossBy * .5123);
    }
  });
  const changed = next.some((point, index) => ['x', 'y'].some(key => !same(point[key], node.pts[index][key])) || ['in', 'out'].some(key => JSON.stringify(point[key]) !== JSON.stringify(node.pts[index][key])));
  if (!changed) return false;
  next.forEach((point, index) => Object.assign(node.pts[index], point)); return true;
}
