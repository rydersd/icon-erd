import { ap, apv, inv } from './affine.js';
import { lineDirection } from './mirror-line.js';

const r4 = value => Math.round(value * 1e4) / 1e4;

/** A simple mirror owned by one item. Rotation symmetries remain full-editor group symmetry. */
export const itemMirror = (node, includeOff = false) => {
  const sym = node?.symmetry;
  if (sym && ['x', 'y'].includes(sym.mirror) && (sym.rotate || 1) <= 1 && node.symmetryStage !== 'layer') return !sym.off || includeOff ? { sym, legacy: false } : null;
  const array = node?.array;
  if (array?.kind !== 'mirror') return null;
  if (array.off && !includeOff) return null;
  return { sym: { mirror: array.axis, rotate: 1, axis: { x: array.x ?? 12, y: array.y ?? 12, angle: array.angle || 0 }, ...(array.off ? { off: true } : {}) }, legacy: true };
};

/** True when a node's own transform would turn a shape-space reflection into a skewed canvas reflection. */
export const unevenScale = node => {
  const transform = node?.transform;
  if (!transform) return false;
  return Math.abs(Math.abs(transform.scaleX ?? 1) - Math.abs(transform.scaleY ?? 1)) > 1e-6;
};

/** Describe a canvas line in the local space in which an item mirror is evaluated. */
export function localAxis(mirror, matrix, point = { x: 12, y: 12 }, canvasAngle = 0) {
  const back = inv(matrix), at = ap(back, point), vector = apv(back, lineDirection(mirror, canvasAngle));
  let angle = mirror === 'y' ? Math.atan2(vector.y, vector.x) * 180 / Math.PI : Math.atan2(vector.x, -vector.y) * 180 / Math.PI;
  angle = ((angle + 90) % 180 + 180) % 180 - 90;
  if (Math.abs(angle) < 1e-7) angle = 0;
  return { x: r4(at.x), y: r4(at.y), angle: r4(angle === -90 ? 90 : angle) };
}

/** The old mirror Array, expressed as an uncut item mirror in the same parent space. */
export const legacySymmetry = array => ({
  mirror: array.axis,
  rotate: 1,
  axis: { x: r4(array.x ?? 12), y: r4(array.y ?? 12), angle: r4(array.angle || 0) },
});
