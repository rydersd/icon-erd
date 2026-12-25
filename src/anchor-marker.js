// A point's marker describes its geometry; selection is a separate visual state.
/** `corner` is how tagged corners of the icon are drawn, when it has a treatment of its own */
export function anchorMarker(node, index, style = {}, corner = null) {
  const point = node.pts?.[index], one = corner?.all && point && !Array.isArray(point) ? point.corner || corner : null;
  if (point && !Array.isArray(point)) {
    if (point.r > 0) return 'circle';
    const incoming = point.in, outgoing = point.out;
    const hasIn = incoming && Math.hypot(...incoming) > 1e-6, hasOut = outgoing && Math.hypot(...outgoing) > 1e-6;
    if (hasIn || hasOut) {
      if (!hasIn || !hasOut) return 'diamond';
      const cross = incoming[0] * outgoing[1] - incoming[1] * outgoing[0];
      const dot = incoming[0] * outgoing[0] + incoming[1] * outgoing[1];
      return Math.abs(cross) > 1e-5 * Math.hypot(...incoming) * Math.hypot(...outgoing) || dot >= 0 ? 'diamond' : 'circle';
    }
  }
  const tagged = !!one || !Array.isArray(node.roundingAnchors) || node.roundingAnchors.includes(index);
  if (!tagged) return 'square';
  const endpoint = !node.closed && (index === 0 || index === (node.pts?.length ?? 2) - 1) && ['pen', 'line', 'polyline', 'arc'].includes(node.shape);
  if (one && !endpoint) return one.style === 'sharp' || !(one.size > 0) ? 'square' : one.style === 'round' ? 'circle' : 'diamond';
  if (corner?.size > 0 && Array.isArray(node.roundingAnchors) && !endpoint) return 'diamond';
  if (endpoint) return (style.endRounding ?? style.rounding ?? 0) > 0 ? 'circle' : 'square';
  return style.rounding > 0 ? 'circle' : 'square';
}
