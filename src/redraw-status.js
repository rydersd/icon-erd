function nodeHasGeometry(node) {
  if (!node || typeof node !== 'object') return false;
  if (node.shape) return true;
  return Array.isArray(node.children) && node.children.some(nodeHasGeometry);
}

export function redrawState(glyph) {
  if (glyph?.source?.project !== 'illdraw') return null;
  // Published is display-only in this slice; no action here changes publication.
  if (Object.hasOwn(glyph, 'published')) return 'published';
  return (glyph.layers || []).some(layer => nodeHasGeometry(layer?.node)) ? 'in-progress' : 'needs-drawing';
}

export function redrawStateLabel(state) {
  return ({ 'needs-drawing': 'Needs drawing', 'in-progress': 'In progress', published: 'Published' })[state] || '';
}
