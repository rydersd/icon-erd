// Colors that come from an app's design tokens. Artwork keeps the token's name beside its last hex color, so an icon
// still draws, exports and travels without the tokens file.

const REFERENCE = /^\{([^{}]+)\}$/;
const HEX = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
export const COLOR_FIELDS = { fillColor: 'Fill', strokeColor: 'Stroke', accentColor: 'Accent' };

/** an opaque six-digit color, or null when the value has none */
function opaqueHex(value) {
  if (typeof value === 'string') {
    if (!HEX.test(value)) return null;
    const digits = value.length < 6 ? [...value.slice(1)].map(digit => digit + digit).join('') : value.slice(1);
    return digits.length === 8 && !/ff$/i.test(digits) ? null : `#${digits.slice(0, 6).toLowerCase()}`;
  }
  if (!value || typeof value !== 'object' || value.alpha != null && value.alpha !== 1) return null;
  const { colorSpace, components } = value;
  if (colorSpace === 'srgb' && Array.isArray(components) && components.length === 3 && components.every(part => Number.isFinite(part) && part >= 0 && part <= 1))
    return `#${components.map(part => Math.round(part * 255).toString(16).padStart(2, '0')).join('')}`;
  return typeof value.hex === 'string' ? opaqueHex(value.hex) : null;
}

const MOST_STEPS = 64; // references followed from one token to the next; a longer chain is treated as broken
const read = new WeakMap();
/**
 * The colors in a DTCG tokens document, by token name, and how many could not be used: transparent, outside sRGB, or a
 * broken reference. It never throws, because a file that links today must keep linking.
 */
export function colorTokens(document) {
  if (!document || typeof document !== 'object' || Array.isArray(document)) return { colors: {}, skipped: 0 };
  if (read.has(document)) return read.get(document);
  const entries = new Map(), colors = {}; let skipped = 0;
  const walk = (group, path, type) => {
    if (!group || typeof group !== 'object' || Array.isArray(group)) return;
    if (Object.hasOwn(group, '$value')) { entries.set(path.join('.'), { value: group.$value, type: group.$type || type }); return; }
    for (const [name, value] of Object.entries(group)) if (!name.startsWith('$')) walk(value, [...path, name], group.$type || type);
  };
  walk(document, []);
  for (const [name, { type }] of entries) {
    let entry = entries.get(name), color = type === 'color';
    const seen = new Set([name]);
    for (let to; entry && typeof entry.value === 'string' && (to = entry.value.match(REFERENCE)?.[1]);) { entry = seen.has(to) || seen.size > MOST_STEPS ? null : entries.get(to); seen.add(to); color ||= !type && entry?.type === 'color'; }
    if (type && !color) continue;
    const hex = entry && (!entry.type || entry.type === 'color') ? opaqueHex(entry.value) : null;
    if (hex) colors[name] = hex; else if (color) skipped++;
  }
  const result = { colors, skipped }; read.set(document, result); return result;
}

/** readable names for tokens: the last word, or the whole name where two would read the same */
export function colorTokenNames(names) {
  const words = name => name.replace(/\./g, ' ').replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().replace(/^./, letter => letter.toUpperCase());
  const last = name => words(name.split('.').at(-1)), all = [...new Set(names)], shared = name => all.filter(other => last(other) === last(name)).length > 1;
  return Object.fromEntries(all.map(name => [name, shared(name) ? words(name) : last(name)]));
}

/** `color.icon.primaryHover` is `--color-icon-primary-hover` in the exported SVG */
export function cssTokenName(name) {
  const words = name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase().replace(/[^a-z0-9_]+/g, '-').replace(/^-+|-+$/g, '');
  return `--${(/^[a-z_]/.test(words) ? words : `token-${words}`).slice(0, 128).replace(/-+$/, '')}`;
}
export const tokenPaint = (token, hex) => `var(${cssTokenName(token)}, ${hex})`;

/** every place an icon keeps a color: [owner, color key, token key] */
function* paints(glyph) {
  function* styled(style) {
    yield [style, 'color', 'colorToken']; yield [style, 'fillColor', 'fillToken']; yield [style, 'strokeColor', 'strokeToken'];
    for (const stop of style.fillGradient?.stops || []) yield [stop, 'color', 'token'];
  }
  function* nodes(node) { if (node?.ownStyle) yield* styled(node.ownStyle); for (const child of node?.children || []) yield* nodes(child); }
  for (const layer of glyph.layers || []) { yield* styled(layer); yield* nodes(layer.node); }
}

/** the icon with each token color brought up to date; the same object when nothing changes */
export function applyTokenColors(glyph, colors) {
  const stale = icon => [...paints(icon)].filter(([owner, key, token]) => owner[token] && Object.hasOwn(colors, owner[token]) && owner[key] !== colors[owner[token]]);
  if (!stale(glyph).length) return glyph;
  const next = structuredClone(glyph);
  for (const [owner, key, token] of stale(next)) owner[key] = colors[owner[token]];
  return next;
}

/** the color a layer is seen in, with its token, for a shape that is made from it: a fill can have a color of its own */
export function shownColor(layer) {
  const [color, token] = layer.paint === 'fill' && layer.fillColor ? [layer.fillColor, layer.fillToken] : [layer.paint === 'stroke' && layer.strokeColor ? layer.strokeColor : layer.color, layer.paint === 'stroke' && layer.strokeToken ? layer.strokeToken : layer.colorToken];
  return { ...(color ? { color } : {}), ...(token ? { colorToken: token } : {}) };
}

/** names the icons use that the tokens do not have */
export function missingColorTokens(glyphs, colors) {
  const names = new Set();
  for (const glyph of glyphs) for (const [owner, , token] of paints(glyph)) if (owner[token] && !Object.hasOwn(colors, owner[token])) names.add(owner[token]);
  return [...names];
}

export function validateTokenNames(owner, keys, name) {
  for (const key of keys) if (owner[key] != null && (typeof owner[key] !== 'string' || !owner[key] || owner[key].length > 256)) throw new Error(`${name}: invalid color token`);
}
