// Nested intervals keep every fine line aligned with the coarser grid.
export function autoGridBands(pixelsPerUnit) {
  const steps = [0.1, 0.5, 1, 2, 4, 8];
  const step = steps.find(value => value * pixelsPerUnit >= 12) ?? 8;
  const middle = Math.max(1, step * 2), major = Math.max(2, step * 4);
  const multiple = (value, interval) => Math.abs(value / interval - Math.round(value / interval)) < 1e-6;
  return [[step, 'minor'], [middle, 'major'], [major, 'unit2']].map(([spacing, tier], index) => {
    let d = '';
    for (let k = 0; k * spacing <= 24 + 1e-6; k++) {
      const v = Math.round(k * spacing * 1e6) / 1e6;
      if (index < 2 && multiple(v, index === 0 ? middle : major)) continue;
      d += `M${v} 0V24M0 ${v}H24`;
    }
    return { step: spacing, tier, d };
  }).filter(band => band.d);
}
