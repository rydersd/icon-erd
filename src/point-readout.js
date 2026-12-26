/** The numbers of the point or curve handle being adjusted, in icon units. Angles run counterclockwise: 0° is right, 90° is up. */
const unit = value => (Math.round(value * 100) / 100 || 0).toFixed(2);
/** the direction of a handle that ends at {x, y} from its anchor, 0 to 359.9; null when it has no length */
export function angleOf({ x, y }) {
  if (Math.hypot(x, y) < 1e-6) return null;
  const angle = Math.round(Math.atan2(-y, x) * 1800 / Math.PI) / 10;
  return angle < 0 ? angle + 360 : angle || 0;
}
const degrees = vector => { const angle = angleOf(vector); return angle == null ? '–' : `${angle.toFixed(1)}°`; };

export const rotationText = angle => `${angle < 0 ? '−' : ''}${Math.abs(angle).toFixed(1)}°`;
/**
 * What to show, as [label, value] pairs. `points` are the anchors, each {x, y, in, out} on the canvas; `side` is the curve
 * handle being adjusted; `moved` is how far a drag has gone; `edges` are the lines between points, when those are selected.
 */
export function pointReadout({ points = [], side = null, moved = null, radius = null, rotation = null, note = '', edges = null }) {
  if (note) return [[note, '']];
  if (rotation != null) return [['Rotation', rotationText(rotation)]];
  if (radius != null) return [['Corner radius', unit(radius)]];
  if (!points.length) return [];
  const travel = moved ? [['Moved', `${unit(moved.x)}, ${unit(moved.y)}`]] : [], [point] = points;
  if (edges) return [[edges.count === 1 ? 'Edge' : `${edges.count} edges`, ''], ...(edges.length != null ? [['Length', unit(edges.length)], ['Angle', `${edges.angle.toFixed(1)}°`]] : edges.between != null ? [['Between', `${edges.between.toFixed(1)}°`]] : []), ...(edges.by != null ? [[edges.by < 0 ? 'Shorter' : 'Longer', unit(Math.abs(edges.by))]] : []), ...travel];
  if (points.length > 1) return [[`${points.length} points`, ''], ...travel];
  if (side && point[side]) return [['Angle', degrees(point[side])], ['Length', unit(Math.hypot(point[side].x, point[side].y))], ['Handle', `${unit(point[side].x)}, ${unit(point[side].y)}`]];
  const handles = moved ? travel : ['in', 'out'].filter(end => point[end]).map(end => [end === 'in' ? 'In' : 'Out', degrees(point[end])]);
  return [['X', unit(point.x)], ['Y', unit(point.y)], ...handles];
}
