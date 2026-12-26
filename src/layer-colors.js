const PAINT = new Set(['stroke', 'fill', 'both']);
const own = (color, token) => color || token ? { ...(token ? { token } : {}), ...(color ? { color } : {}) } : {};
const same = (a, b) => !!a === !!b && (!a || a.color === b.color && a.token === b.token);
const clear = layer => { for (const key of ['color', 'colorToken', 'fillColor', 'fillToken', 'strokeColor', 'strokeToken']) delete layer[key]; };

/** The editable line and area colors of a layer. Empty means Automatic; null means not drawn. */
export function colorParts(layer) {
  const paint = PAINT.has(layer.paint) ? layer.paint : 'stroke';
  const line = paint === 'fill' ? null : own(layer.strokeColor || layer.color, layer.strokeToken || layer.colorToken);
  const fill = paint === 'stroke' ? null : own(layer.fillColor || layer.color, layer.fillToken || layer.colorToken);
  return { line, fill, linked: paint === 'both' && !layer.strokeColor && !layer.strokeToken && !layer.fillColor && !layer.fillToken };
}

/** Store the smallest unambiguous representation after changing a line or fill color. */
export function setColorPart(layer, part, choice) {
  if (!['line', 'fill'].includes(part)) return false;
  const before = colorParts(layer), next = { line: before.line && { ...before.line }, fill: before.fill && { ...before.fill } };
  if (before.linked && part === 'fill') next.line = choice && { ...choice };
  next[part] = choice && { ...choice };
  if (!next.line && !next.fill) return false;
  if (same(before.line, next.line) && same(before.fill, next.fill)) return false;
  const paint = next.line && next.fill ? 'both' : next.line ? 'stroke' : 'fill';
  clear(layer); layer.paint = paint;
  if (paint !== 'both' || same(next.line, next.fill)) {
    const value = paint === 'fill' ? next.fill : next.line;
    if (value?.color) layer.color = value.color;
    if (value?.token) layer.colorToken = value.token;
  } else {
    if (next.line?.color) layer.strokeColor = next.line.color;
    if (next.line?.token) layer.strokeToken = next.line.token;
    if (next.fill?.color) layer.fillColor = next.fill.color;
    if (next.fill?.token) layer.fillToken = next.fill.token;
  }
  if (part === 'fill') delete layer.fillGradient;
  return true;
}
