export const REDRAW_REFERENCE_RUNTIME = Object.freeze({ weight: 1.2, cap: 'round', join: 'round', hint: false, rtl: false });

export function redrawReferenceGlyph(reference) {
  return {
    name: 'redraw-reference',
    layers: reference.layers,
    grid: 0.1,
    weight: REDRAW_REFERENCE_RUNTIME.weight,
    symmetry: { mirror: null, rotate: 1 },
    provenance: 'hand-built',
  };
}

export function createRedrawReferenceResolver(resolve) {
  const cache = new WeakMap();
  return reference => {
    let resolved = cache.get(reference);
    if (!resolved) {
      const glyph = redrawReferenceGlyph(reference);
      resolved = { glyph, layers: resolve(glyph, REDRAW_REFERENCE_RUNTIME) };
      cache.set(reference, resolved);
    }
    return resolved;
  };
}
