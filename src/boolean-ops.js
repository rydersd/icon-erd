/**
 * What each shape of a Boolean group does to the shapes below it. The first child is the base. A group marked `boolean`
 * may set `combine` on any other child; without it a child does what the group's own `op` says, as in every older icon.
 */
export const OPERATIONS = ['join', 'cut', 'intersect', 'exclude'];
/** what a shape is to the group it is in, not part of its form: kept when the form is replaced */
export const OPERAND_KEYS = ['combine', 'ownStyle', 'ownLayer', 'beforeMirror', 'unmirrored', 'mirrored', 'keepsOut'];
const OF_GROUP = { union: 'join', subtract: 'cut', intersect: 'intersect', exclude: 'exclude' };

/** a union without operations of its own: it only holds its shapes together */
export const isUnion = node => !!node && (node.op || 'union') === 'union' && !node.boolean;
/** the operation of child `index`, or null for the base and in a compound path */
export function operationOf(group, index) {
  const fallback = OF_GROUP[group?.op || 'union'];
  return !index || !fallback ? null : group.boolean && group.children[index]?.combine || fallback;
}
export const isCutter = (group, index) => operationOf(group, index) === 'cut';
/** true when some child does something else than the group's `op`, so the shapes have to be combined one by one */
export const isMixed = group => !!group.boolean && group.children.some((child, i) => i && operationOf(group, i) !== OF_GROUP[group.op || 'union'] && operationOf(group, i));
export function setOperation(group, index, operation) {
  if (!index || !OPERATIONS.includes(operation) || !OF_GROUP[group.op || 'union']) return false;
  group.boolean = true; group.children[index].combine = operation; return true;
}
/** one operation for the whole group, replacing those of its shapes */
export function setGroupOperation(group, op) {
  group.op = op; delete group.boolean;
  for (const child of group.children) delete child.combine;
}
