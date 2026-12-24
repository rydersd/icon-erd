/** Parts of a Pen path, cut exactly where asked. A place on a path is `curve index + time on that curve`. */
const round = v => Math.round(v * 1e4) / 1e4;
export const penPath = (paper, node) => new paper.Path({ insert: false, closed: !!node.closed, segments: node.pts.map(p => new paper.Segment([p.x, p.y], p.in, p.out)) });
export const toPts = segments => segments.map(({ point, handleIn, handleOut }) => ({ x: round(point.x), y: round(point.y), ...(handleIn.isZero() ? {} : { in: [round(handleIn.x), round(handleIn.y)] }), ...(handleOut.isZero() ? {} : { out: [round(handleOut.x), round(handleOut.y)] }) }));

/** the part between two places; on a closed path `to` may run past the start. `tags` are the corner tags that are still inside it */
export function slicePen(paper, path, roundingAnchors, from, to) {
  const count = path.curves.length, segments = [], tags = [], tagged = i => roundingAnchors?.includes(i % path.segments.length);
  for (let i = Math.floor(from); i < to - 1e-6; i++) {
    const t0 = Math.max(0, from - i), t1 = Math.min(1, to - i); if (t1 - t0 < 1e-6) continue;
    const whole = path.curves[i % count], curve = whole.getPart(t0, t1), straight = !whole.hasHandles();
    if (segments.length) { segments.at(-1).handleOut = straight ? new paper.Point(0, 0) : curve.handle1; if (t0 === 0 && tagged(i)) tags.push(segments.length - 1); }
    else segments.push(new paper.Segment(curve.point1, null, straight ? null : curve.handle1));
    segments.push(new paper.Segment(curve.point2, straight ? null : curve.handle2, null));
  }
  return { pts: toPts(segments), tags, length: segments.length > 1 ? new paper.Path({ insert: false, segments: segments.map(s => s.clone()) }).length : 0 };
}
