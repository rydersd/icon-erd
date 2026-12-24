/** Reads a pasted or chosen picture: what to show behind the icon, its ink for the pixel view, and for an SVG its shapes.
    An SVG is copied element by element from a short list, so scripts, styles, links and text never reach the page. */
import { validShapes } from './app-icon-paint.js';
import { inkOf, shown } from './pixel-view.js';

const NS = 'http://www.w3.org/2000/svg', LINK = 'http://www.w3.org/1999/xlink', MOST_BYTES = 8 * 1024 * 1024, MOST_ELEMENTS = 2000, SIDE = 768;
export const PICTURE_COLOR = '#9be8f2';
const ELEMENTS = new Set(['g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'defs', 'symbol', 'use']);
const PAINTS = new Set(['fill', 'stroke']), STYLES = new Set([...PAINTS, 'fill-rule', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'opacity', 'fill-opacity', 'stroke-opacity', 'display', 'visibility']);
const PLACES = new Set(['id', 'd', 'points', 'transform', 'x', 'y', 'width', 'height', 'rx', 'ry', 'cx', 'cy', 'r', 'x1', 'y1', 'x2', 'y2']);
const unreadable = () => Error('That file is not a picture ICONERD can read. Use an SVG, PNG, JPEG or WebP.');

/** simple class, id and element rules of the file's own style sheets, weakest first */
function styleRules(root) {
  const rules = [];
  for (const sheet of root.querySelectorAll('style')) for (const [, selectors, body] of sheet.textContent.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    for (const selector of selectors.split(',').map(text => text.trim())) if (/^[.#]?[\w-]+$/.test(selector)) rules.push({ selector, body, weight: selector[0] === '#' ? 2 : selector[0] === '.' ? 1 : 0 });
  }
  return rules.sort((a, b) => a.weight - b.weight);
}
const declarations = text => (text || '').split(';').map(part => part.split(':').map(value => value.trim())).filter(pair => pair.length === 2 && STYLES.has(pair[0]));
/** a clean copy of an SVG, its size and any text in it, such as the credit the Noun Project adds */
export function cleanSVG(text) {
  const root = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement;
  if (root.localName !== 'svg' || root.querySelector('parsererror')) throw unreadable();
  const rules = styleRules(root), out = document.implementation.createDocument(NS, 'svg'), words = [], uses = []; let count = 0;
  const put = (from, to) => {
    const style = {}; for (const { name, value } of from.attributes) { const key = name.toLowerCase(); if (STYLES.has(key)) style[key] = value; else if (PLACES.has(key)) to.setAttribute(key, value); }
    for (const { selector, body } of rules) if (selector[0] === '.' ? from.classList.contains(selector.slice(1)) : selector[0] === '#' ? from.id === selector.slice(1) : from.localName === selector) Object.assign(style, Object.fromEntries(declarations(body)));
    Object.assign(style, Object.fromEntries(declarations(from.getAttribute('style'))));
    for (let [key, value] of Object.entries(style)) { value = value.replace(/\s*!important$/, ''); if (/^inherit$/i.test(value)) continue; to.setAttribute(key, PAINTS.has(key) && /url\(|currentcolor|context-/i.test(value) ? '#000' : value); }
  };
  const copy = (from, to) => {
    for (const child of from.children) {
      const name = child.localName; if (name === 'text') { words.push(child.textContent.replace(/\s+/g, ' ').trim()); continue; }
      if (name !== 'svg' && !ELEMENTS.has(name)) continue;
      if (++count > MOST_ELEMENTS) throw Error('That SVG has too many parts.');
      const next = out.createElementNS(NS, name === 'svg' ? 'g' : name); put(child, next);
      if (name === 'use') { const link = child.getAttribute('href') || child.getAttribute('xlink:href') || ''; if (!/^#[^\s]+$/.test(link)) continue; next.setAttributeNS(LINK, 'xlink:href', link); uses.push(next); }
      to.append(next); copy(child, next);
    }
  };
  const art = out.createElementNS(NS, 'g'); put(root, art); for (const key of ['id', 'x', 'y', 'width', 'height']) art.removeAttribute(key); copy(root, art);
  const named = id => [...art.querySelectorAll('[id]')].find(el => el.id === id); // a copy of something that holds copies could grow without end
  for (const use of uses) { const target = named(use.getAttributeNS(LINK, 'href').slice(1)); if (!target || target.contains(use) || target.localName === 'use' || target.querySelector('use')) use.remove(); }
  const box = (root.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number), size = key => parseFloat(root.getAttribute(key));
  const [x, y, width, height] = box.length === 4 && box.every(Number.isFinite) && box[2] > 0 && box[3] > 0 ? box : [0, 0, size('width') > 0 ? size('width') : 100, size('height') > 0 ? size('height') : 100];
  if (width > 1e6 || height > 1e6 || width / height > 100 || height / width > 100) throw unreadable();
  const holder = out.createElementNS(NS, 'g'); if (x || y) holder.setAttribute('transform', `translate(${-x} ${-y})`); holder.append(art);
  const svg = out.documentElement; svg.setAttribute('width', width); svg.setAttribute('height', height); svg.setAttribute('viewBox', `0 0 ${width} ${height}`); svg.append(holder);
  return { markup: new XMLSerializer().serializeToString(out), width, height, credit: words.filter(Boolean).join(' ').slice(0, 300) };
}
/** the area a line covers, for cutting; null for one too long to be worth it */
function lineArea(paper, line, width, cap) {
  const pieces = [], half = width / 2, disc = at => pieces.push(new paper.Path.Circle({ center: at, radius: half, insert: false }));
  for (const part of line.children || [line]) {
    const flat = part.clone({ insert: false }); flat.flatten(width / 40); const ends = flat.closed ? 0 : 1;
    if (flat.segments.length > 300) return null;
    flat.curves.forEach(curve => { const side = curve.getNormalAtTime(.5).multiply(half), a = curve.point1, b = curve.point2; if (curve.length > 1e-9) pieces.push(new paper.Path({ insert: false, closed: true, segments: [a.add(side), b.add(side), b.subtract(side), a.subtract(side)] })); });
    flat.segments.forEach((segment, i) => { if (cap === 'round' || i >= ends && i < flat.segments.length - ends) disc(segment.point); });
  }
  let level = pieces; while (level.length > 1) level = level.flatMap((piece, i) => i % 2 ? [] : level[i + 1] ? [piece.unite(level[i + 1], { insert: false })] : [piece]);
  return level[0] || null;
}
/** the SVG's outlines and lines in its own units; something white over a solid cuts it */
export function svgShapes(paper, { markup, width, height }) {
  const root = paper.project.importSVG(markup, { insert: false, applyMatrix: false, expandShapes: true }), found = [];
  const light = color => color.convert('gray').gray > .9, seen = color => color && (color.alpha ?? 1) > .05;
  const walk = item => {
    if (!item.visible || item.opacity < .05) return;
    if (item instanceof paper.Group) { item.children.forEach(walk); return; }
    if (item.symbol || item.definition) { const { item: art } = item.symbol || item.definition, copy = art.clone({ insert: false }), group = new paper.Group({ insert: false, applyMatrix: false }); group.addChild(copy); group.matrix.set(item.globalMatrix); walk(group); return; }
    if (!(item instanceof paper.PathItem)) return;
    const matrix = item.globalMatrix.clone(), scale = Math.sqrt(Math.abs(matrix.a * matrix.d - matrix.b * matrix.c)), path = item.clone({ insert: false }); path.matrix.set(matrix); path.applyMatrix = true;
    const fill = seen(item.fillColor), stroke = seen(item.strokeColor) && item.strokeWidth > 0 && scale > 0, parts = path.children || [path];
    if (!path.length || !fill && !stroke) return;
    if (fill) { const solid = stroke ? path.clone({ insert: false }) : path; (solid.children || [solid]).forEach(part => { part.closed = true; }); found.push({ path: solid, fill: true, light: light(item.fillColor), rule: item.fillRule }); }
    if (stroke) found.push({ path: stroke && fill ? path.clone({ insert: false }) : path, light: light(item.strokeColor), strokeWidth: item.strokeWidth * scale, cap: item.strokeCap });
  };
  walk(root);
  const inked = found.some(item => !item.light), kept = [];
  for (const item of found) {
    if (inked && item.light) {
      const cut = item.fill ? item.path : lineArea(paper, item.path, item.strokeWidth, item.cap); if (!cut) continue;
      for (const under of kept) if (under.fill && under.path.bounds.intersects(cut.bounds)) { under.path = under.path.subtract(cut, { insert: false }); under.rule = 'nonzero'; }
      continue;
    }
    kept.push(item);
  }
  const paths = kept.filter(item => item.path.length > 0).map(({ path, fill, strokeWidth, rule }) => ({ d: path.getPathData(null, 4), paint: fill ? 'fill' : 'stroke', ...(fill ? rule === 'evenodd' ? { rule } : {} : { strokeWidth: +strokeWidth.toFixed(4) }) }));
  root.remove(); const shapes = { width, height, paths }; return validShapes(shapes) ? shapes : null;
}
/** the shapes of a placed SVG as layers; what the crop hides is left out */
export function shapeLayers(paper, core, reference, taken) {
  const { shapes, x, y, width, height, crop } = reference, across = width / shapes.width, down = height / shapes.height, ids = new Set(taken), CLOSE = .05, window = shown({ x, y, width, height, crop: crop || { l: 0, t: 0, r: 0, b: 0 } }), out = [];
  const pane = new paper.Path.Rectangle({ rectangle: [window.x, window.y, window.width, window.height], insert: false });
  for (const { d, paint, strokeWidth, rule } of shapes.paths) {
    let path = new paper.CompoundPath({ pathData: d, insert: false }); path.transform(new paper.Matrix(across, 0, 0, down, x, y));
    if (!path.bounds.expand(1e-6).intersects(pane.bounds)) continue;
    if (!pane.bounds.expand(2 * CLOSE).contains(path.bounds)) {
      if (rule) path.fillRule = rule;
      if (paint === 'fill') path = path.intersect(pane, { insert: false });
      else { const lines = path.removeChildren().flatMap(line => { const part = line.intersect(pane, { insert: false, trace: false }); return part.children ? part.removeChildren() : [part]; }); path = new paper.CompoundPath({ children: lines.filter(line => line.length > 1e-4), insert: false }); }
      if (!path.length) continue;
    }
    const node = core.toPen({ shape: 'path', d: path.getPathData(null, 4), ...(rule ? { fillRule: rule } : {}) }); if (!node) continue;
    delete node.from; let n = out.length + 1, id = `picture-${n}`; while (ids.has(id)) id = `picture-${++n}`; ids.add(id);
    // The whole picture was traced, so Mirror must not add a second copy of it.
    out.push({ id, name: `Shape ${out.length + 1}`, paint, ...(paint === 'stroke' ? { strokeWidth: Math.max(.05, +(strokeWidth * Math.sqrt(across * down)).toFixed(3)) } : {}), symmetry: false, node: { op: 'union', children: [node] } });
  }
  return out;
}
async function decode(blob) {
  const url = URL.createObjectURL(blob), image = new Image();
  try { image.src = url; await image.decode(); return image; } catch { throw unreadable(); } finally { URL.revokeObjectURL(url); }
}
/** the pixels of an image, no side longer than SIDE unless it is a drawing without pixels of its own */
function pixelsOf(image, width, height, grow) {
  const scale = SIDE / Math.max(width, height), by = grow ? scale : Math.min(1, scale), canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(width * by)); canvas.height = Math.max(1, Math.round(height * by));
  const g = canvas.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(image, 0, 0, canvas.width, canvas.height); return g.getImageData(0, 0, canvas.width, canvas.height);
}
const channels = color => [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
/** the ink in one color on nothing, as a PNG */
export function inkPNG({ width, height, ink }, color = PICTURE_COLOR) {
  const canvas = document.createElement('canvas'), data = new ImageData(width, height), rgb = channels(color); canvas.width = width; canvas.height = height;
  for (let i = 0; i < ink.length; i++) { data.data[4 * i] = rgb[0]; data.data[4 * i + 1] = rgb[1]; data.data[4 * i + 2] = rgb[2]; data.data[4 * i + 3] = Math.round(ink[i] * 255); }
  canvas.getContext('2d').putImageData(data, 0, 0); return canvas.toDataURL('image/png');
}
const looksSVG = text => /^\s*(<\?xml|<!doctype svg|<!--|<svg)/i.test(text) && /<svg[\s>]/i.test(text);
/** source: a File, a Blob or SVG text */
export async function readPicture(source, paper) {
  const name = typeof source === 'string' ? 'Pasted SVG' : (source.name || 'Pasted picture').slice(0, 256);
  if ((source.size ?? source.length) > MOST_BYTES) throw Error('Choose a picture up to 8 MB.');
  const text = typeof source === 'string' ? source : /svg|^text\//.test(source.type) || /\.svg$/i.test(source.name || '') ? await source.text() : null;
  let art = null, image;
  if (text != null) { if (!looksSVG(text)) throw unreadable(); art = cleanSVG(text); image = await decode(new Blob([art.markup], { type: 'image/svg+xml' })); } else image = await decode(source);
  const data = pixelsOf(image, art?.width ?? image.naturalWidth, art?.height ?? image.naturalHeight, !!art), picture = { name, width: data.width, height: data.height, ink: inkOf(data, !!art) };
  if (!picture.ink.some(value => value > .1)) throw Error('That picture is empty.');
  return { ...picture, src: inkPNG(picture), shapes: art && svgShapes(paper, art), credit: art?.credit || '' };
}
/** the picture an icon already has */
export async function openPicture({ name, src, shapes, credit }) {
  const image = new Image(); image.src = src; await image.decode(); const data = pixelsOf(image, image.naturalWidth, image.naturalHeight, false), { width, height, data: rgba } = data, rgb = channels(PICTURE_COLOR);
  // A picture placed here is ink already: one color, with the amount of ink as its opacity.
  let own = true; for (let i = 0; own && i < rgba.length; i += 4) own = rgba[i + 3] < 128 || rgb.every((value, k) => Math.abs(rgba[i + k] - value) < 5);
  return { name, src, shapes: shapes || null, credit: credit || '', width, height, ink: own ? Float32Array.from({ length: width * height }, (_, i) => rgba[4 * i + 3] / 255) : inkOf(data) };
}
export const isSVGText = looksSVG;
