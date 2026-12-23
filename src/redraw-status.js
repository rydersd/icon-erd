function nodeHasGeometry(node) {
  if (!node || typeof node !== 'object') return false;
  if (node.shape) return true;
  return Array.isArray(node.children) && node.children.some(nodeHasGeometry);
}

/** has artwork of its own; an icon that only shows its original has not been drawn */
export const isDrawn = glyph => (glyph.layers || []).some(layer => nodeHasGeometry(layer?.node));

export function redrawState(glyph) {
  if (glyph?.source?.project !== 'illdraw') return null;
  // Published is display-only in this slice; no action here changes publication.
  if (glyph.published?.version >= 1) return 'published';
  return isDrawn(glyph) ? 'in-progress' : 'needs-drawing';
}

export function redrawStateLabel(state) {
  return ({ 'needs-drawing': 'Needs drawing', 'in-progress': 'In progress', published: 'Published' })[state] || '';
}
