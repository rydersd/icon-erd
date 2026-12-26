/** Recognize separate, sibling-like copies that can become one linear Array again. */
import { MOST, middleOf } from './array.js';

const r4 = value => Math.round(value * 1e4) / 1e4, close = (a, b, tolerance) => Math.abs(a - b) <= tolerance;
const forbidden = node => !!node && (!!node.array || !!node.pulses || !!node.symmetry || (node.children || []).some(forbidden));
const bounds = node => {
  const points = node?.children ? node.children.map(bounds).filter(Boolean).flatMap(box => [[box.x0, box.y0], [box.x1, box.y1]]) : node?.shape === 'pen' ? node.pts.map(point => [point.x, point.y]) : node?.shape === 'polyline' ? node.pts.map(point => [point[0], point[1]]) : node?.shape === 'rect' || node?.shape === 'triangle' ? [[node.x, node.y], [node.x + node.w, node.y + node.h]] : node?.shape === 'line' ? [[node.x1, node.y1], [node.x2, node.y2]] : node?.shape === 'ellipse' ? [[node.cx - node.rx, node.cy - (node.ry ?? node.rx)], [node.cx + node.rx, node.cy + (node.ry ?? node.rx)]] : ['circle', 'polygon', 'arc'].includes(node?.shape) ? [[node.cx - node.r, node.cy - node.r], [node.cx + node.r, node.cy + node.r]] : [];
  if (!points.length || points.some(point => !Number.isFinite(point[0]) || !Number.isFinite(point[1]))) return null;
  return { x0: Math.min(...points.map(point => point[0])), y0: Math.min(...points.map(point => point[1])), x1: Math.max(...points.map(point => point[0])), y1: Math.max(...points.map(point => point[1])) };
};
const transformSame = (a = {}, b = {}) => { const keys = new Set([...Object.keys(a), ...Object.keys(b)]); keys.delete('origin'); return [...keys].every(key => JSON.stringify(a[key]) === JSON.stringify(b[key])); };
function makeup(a, b) {
  if (!a || !b || a.shape !== b.shape || a.op !== b.op || !transformSame(a.transform, b.transform)) return false;
  if (a.shape === 'pen' && (!Array.isArray(a.pts) || a.pts.length !== b.pts?.length || !!a.closed !== !!b.closed)) return false;
  const ac = a.children || [], bc = b.children || []; return ac.length === bc.length && ac.every((child, index) => makeup(child, bc[index]));
}
function shiftedNode(a, b, dx, dy, tolerance) {
  const copy = structuredClone(b);
  const move = node => { if (node.transform?.origin) { node.transform.origin[0] += dx; node.transform.origin[1] += dy; } if (node.children) node.children.forEach(move); else if (node.shape === 'pen') node.pts.forEach(point => { point.x += dx; point.y += dy; }); else if (node.shape === 'rect' || node.shape === 'triangle') { node.x += dx; node.y += dy; } else if (node.shape === 'line') { node.x1 += dx; node.y1 += dy; node.x2 += dx; node.y2 += dy; } else if (node.shape === 'circle' || node.shape === 'ellipse' || node.shape === 'polygon' || node.shape === 'arc') { node.cx += dx; node.cy += dy; } };
  move(copy); return JSON.stringify(a) === JSON.stringify(copy) || compare(a, copy, tolerance);
}
function compare(a, b, tolerance) { if (typeof a === 'number' || typeof b === 'number') return typeof a === 'number' && typeof b === 'number' && close(a, b, tolerance); if (a == null || b == null || typeof a !== 'object' || typeof b !== 'object') return a === b; if (Array.isArray(a) || Array.isArray(b)) return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((value, index) => compare(value, b[index], tolerance)); const keys = new Set([...Object.keys(a), ...Object.keys(b)]); return [...keys].every(key => key === 'name' || compare(a[key], b[key], tolerance)); }

export function linkCopies(nodes) {
  if (!Array.isArray(nodes) || nodes.length < 2 || nodes.length > MOST.count || nodes.some(forbidden) || nodes.some(node => !makeup(nodes[0], node))) return null;
  const boxes = nodes.map(bounds), middles = nodes.map(middleOf); if (boxes.some(box => !box) || middles.some(middle => !middle)) return null;
  const sizes = boxes.map(box => Math.max(box.x1 - box.x0, box.y1 - box.y0)), largest = Math.max(...sizes); if (sizes.some(size => Math.abs(size - largest) > Math.max(largest * .25, .75))) return null;
  let ends = [0, 1], distance = -1; for (let a = 0; a < middles.length; a++) for (let b = a + 1; b < middles.length; b++) { const d = Math.hypot(middles[b][0] - middles[a][0], middles[b][1] - middles[a][1]); if (d > distance) { distance = d; ends = [a, b]; } }
  if (distance < .5) return null;
  let [from, last] = ends; if (from > last) [from, last] = [last, from]; const dx = middles[last][0] - middles[from][0], dy = middles[last][1] - middles[from][1], unit = { x: dx / distance, y: dy / distance };
  const ordered = middles.map((middle, index) => ({ index, at: (middle[0] - middles[from][0]) * unit.x + (middle[1] - middles[from][1]) * unit.y, off: Math.abs((middle[0] - middles[from][0]) * -unit.y + (middle[1] - middles[from][1]) * unit.x) })).sort((a, b) => a.at - b.at);
  const gaps = ordered.slice(1).map((item, index) => item.at - ordered[index].at), step = gaps.reduce((sum, value) => sum + value, 0) / gaps.length;
  if (step < .5 || gaps.some(value => Math.abs(value - step) > step * .25) || ordered.some(item => item.off > step * .25)) return null;
  const origin = nodes[from], places = new Map(ordered.map((item, index) => [item.index, index]));
  let exact = null; // the shift from one place to the next, from two that are the same
  for (let a = 0; a < ordered.length && !exact; a++) for (let b = a + 1; b < ordered.length; b++) { const first = ordered[a].index, second = ordered[b].index, dx = middles[second][0] - middles[first][0], dy = middles[second][1] - middles[first][1]; if (shiftedNode(nodes[second], nodes[first], dx, dy, .01)) { exact = { x: dx / (b - a), y: dy / (b - a) }; break; } }
  const use = exact ? Math.hypot(exact.x, exact.y) : step, angle0 = Math.atan2(exact?.y ?? dy, exact?.x ?? dx) * 180 / Math.PI, snapped = Math.round(angle0 / 15) * 15, angle = exact || Math.abs(((angle0 - snapped + 540) % 360) - 180) > 8 ? angle0 : snapped;
  const turn = Math.round(angle) * Math.PI / 180, same = nodes.every((node, index) => { const place = places.get(index); return shiftedNode(node, origin, Math.cos(turn) * use * place, Math.sin(turn) * use * place, .02); });
  return { from, same, array: { kind: 'row', count: nodes.length, spacing: r4(use), angle: ((Math.round(angle) % 360) + 360) % 360 } };
}
