/** How far, in screen pixels, a press may miss an anchor and still take hold of it. */
export const GRAB_REACH = { mouse: 8, pen: 12, touch: 20 };

/** the nearest candidate {x, y, ...} within reach of pos; the earliest wins a tie */
export function nearestTarget(candidates, pos, reach) {
  let best = null, distance = reach;
  for (const candidate of candidates) {
    const d = Math.hypot(candidate.x - pos.x, candidate.y - pos.y);
    if (d < distance || !best && d === distance) { best = candidate; distance = d; }
  }
  return best;
}

/** turns an open Pen path around, so that it continues from what was its first anchor; the drawn curve is unchanged */
export function reversePath(node) {
  const last = node.pts.length - 1;
  node.pts = node.pts.slice().reverse().map(({ in: before, out: after, ...point }) => ({ ...point, ...(after ? { in: after } : {}), ...(before ? { out: before } : {}) }));
  if (Array.isArray(node.roundingAnchors)) node.roundingAnchors = node.roundingAnchors.map(index => last - index);
}
