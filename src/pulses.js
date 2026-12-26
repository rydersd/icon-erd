const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const round = value => Math.round(value * 1e4) / 1e4;
const active = pulses => !!pulses && !pulses.off;

export function pulsePlaces(pulses, progress) {
  if (!active(pulses)) return [];
  const { count, runs, grow, x, y } = pulses;
  return Array.from({ length: count }, (_, i) => {
    const u = ((i / count + progress * runs) % 1 + 1) % 1;
    const opacity = u < .25 ? u / .25 : u > 2 / 3 ? (1 - u) / (1 / 3) : 1;
    return { x: u * x, y: u * y, scale: 1 + grow * u, opacity };
  });
}

const topItems = layer => layer.node?.children || (layer.node ? [layer.node] : []);

export function hasPulses(glyph) {
  return glyph?.layers?.some(layer => topItems(layer).some(node => active(node.pulses))) || false;
}

export const newPulses = () => ({ count: 3, runs: 1, grow: 0, x: 10, y: 0 });

export function changePulses(pulses, change) {
  const next = { ...pulses, ...change };
  next.count = clamp(Math.round(next.count), 1, 8);
  next.runs = clamp(Math.round(next.runs), 1, 4);
  next.grow = clamp(round(next.grow), 0, 2);
  next.x = round(Number.isFinite(next.x) ? next.x : 0);
  next.y = round(Number.isFinite(next.y) ? next.y : 0);
  return next;
}

export function validatePulses(pulses) {
  if (!pulses || typeof pulses !== 'object' || Array.isArray(pulses)
    || !Number.isInteger(pulses.count) || pulses.count < 1 || pulses.count > 8
    || !Number.isInteger(pulses.runs) || pulses.runs < 1 || pulses.runs > 4
    || !Number.isFinite(pulses.grow) || pulses.grow < 0 || pulses.grow > 2
    || !Number.isFinite(pulses.x) || !Number.isFinite(pulses.y)
    || pulses.off != null && typeof pulses.off !== 'boolean') throw Error('invalid pulses');
}

const pulseId = (ids, layer, index) => {
  let id = `${layer.id}-pulse-${index + 1}`, copy = 2;
  while (ids.has(id)) id = `${layer.id}-pulse-${index + 1}-${copy++}`;
  ids.add(id); return id;
};
const pulseNode = (node, place) => {
  const child = structuredClone(node);
  delete child.pulses;
  return { op: 'union', children: [child], pulsePlace: place };
};

/** The transient drawing for one animated moment. `pulsePlace` is interpreted by the geometry core after Arrays. */
export function pulsesAt(glyph, progress) {
  if (!hasPulses(glyph)) return glyph;
  const next = structuredClone(glyph), ids = new Set(next.layers.map(layer => layer.id)), layers = [];
  for (const layer of next.layers) {
    const items = topItems(layer), pulsed = items.filter(node => active(node.pulses));
    if (!pulsed.length) { layers.push(layer); continue; }
    for (const node of pulsed) for (const [index, place] of pulsePlaces(node.pulses, progress).entries()) {
      layers.push({ ...layer, id: pulseId(ids, layer, index), opacity: (layer.opacity ?? 1) * place.opacity, node: pulseNode(node, place) });
    }
    const other = items.filter(node => !pulsed.includes(node));
    if (other.length) layers.push({ ...layer, node: layer.node?.children ? { ...layer.node, children: other } : other[0] });
  }
  return { ...next, layers };
}
