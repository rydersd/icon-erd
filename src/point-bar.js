/** The info bar of the draw layout: the numbers of the selected point as fields, corner or smooth, and the options of a point. */
import { MOST_ROUND } from './corner-strip.js';
import { angleOf, pointReadout } from './point-readout.js';
import { createSlider } from './slider-field.js';

const shown = value => value == null ? '' : String(+value.toFixed(2));
const FIELDS = {
  x: point => point.x, y: point => point.y,
  'in.angle': point => point.in && angleOf(point.in), 'in.length': point => point.in && Math.hypot(point.in.x, point.in.y),
  'out.angle': point => point.out && angleOf(point.out), 'out.length': point => point.out && Math.hypot(point.out.x, point.out.y),
};

export function createPointBar({ root, listen, api }) {
  const bar = root.querySelector('#drawPoint'), sheet = root.querySelector('#pointOptions'), text = bar.querySelector('.point-readout'), numbers = bar.querySelector('.draw-numbers'), kinds = [...root.querySelectorAll('[data-point-kind-of]')], tenth = bar.querySelector('[type="checkbox"]');
  const fields = [...bar.querySelectorAll('[data-point]')], option = name => sheet.querySelector(`[data-option="${name}"]`);
  const size = createSlider(sheet.querySelector('[data-slider="point"]'), { listen, change: (value, live) => api.look({ size: value }, live), settle: api.settle });
  let state = {}, key = '', about = null; // about: the point whose options are open

  function show(next) {
    state = next; const list = next.chosen || [], one = list.length === 1 && !next.note, info = list.length ? api.kind(list) : null, line = one ? [] : pointReadout(next);
    const now = JSON.stringify([line, !!next.edges, next.points, next.side, info, api.tenths()]); if (sheet.hidden === false) syncOptions(list, info); if (now === key) return; key = now;
    text.hidden = !line.length; text.replaceChildren(...line.map(([name, value]) => { const part = document.createElement('span'), label = document.createElement('small'); label.textContent = name; part.append(label, value && ` ${value}`); return part; }));
    const picked = list.length > 0 && !next.note && !next.edges; bar.toggleAttribute('data-empty', !picked && !line.length); numbers.hidden = !one; for (const part of bar.querySelectorAll('.draw-corner-kind, .draw-tenth')) part.hidden = !picked;
    if (one) for (const field of fields) { const side = field.dataset.point.split('.')[1] && field.dataset.point.split('.')[0]; field.disabled = !!side && !info.sides.includes(side); if (field !== document.activeElement) field.value = shown(FIELDS[field.dataset.point](next.points[0])); }
    for (const arm of bar.querySelectorAll('[data-side]')) arm.toggleAttribute('data-active', one && arm.dataset.side === next.side);
    for (const choice of kinds) choice.setAttribute('aria-pressed', String(!!info && (choice.dataset.pointKindOf === 'smooth' ? info.smooth : info.corner)));
    tenth.checked = api.tenths();
  }
  const again = () => { key = ''; show(state); };

  for (const field of fields) {
    let before = '';
    listen(field, 'focus', () => { before = field.value; field.select(); });
    listen(field, 'keydown', event => { event.stopPropagation(); if (event.key === 'Escape') field.value = before; if (event.key === 'Enter' || event.key === 'Escape') { event.preventDefault(); field.blur(); } });
    listen(field, 'blur', () => {
      const typed = field.value.trim().replace(',', '.').replace('−', '-'), value = Number(typed);
      if (field.value !== before && typed && Number.isFinite(value) && Math.abs(value) < 1000) api.set(field.dataset.point, value);
      again();
    });
  }
  for (const choice of kinds) listen(choice, 'click', () => api.setKind(choice.dataset.pointKindOf === 'smooth'));
  listen(tenth, 'change', () => { api.setTenths(tenth.checked); again(); });

  // ---------- the options of one point ----------
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function close() { sheet.hidden = true; about = null; }
  function syncOptions(list, info) {
    if (list.length !== 1 || !same(list[0], about)) { close(); return; }
    option('handles').hidden = info.smooth || !info.handles; if (size.sliding) return;
    const { icon, own } = api.looks(), corner = own?.corner, end = own?.end; sheet.querySelector('.point-shape').hidden = sheet.querySelector('[data-slider]').hidden = !corner; sheet.querySelector('.point-ends').hidden = !end; option('same').hidden = !corner?.own && !end?.own;
    if (corner) { for (const style of ['sharp', 'round', 'chamfer']) option(style).setAttribute('aria-pressed', String(style === corner.style)); size.put(corner.size, { from: icon.corner.size, least: 0, most: MOST_ROUND, off: corner.style === 'sharp' }); }
    if (end) for (const look of ['butt', 'square', 'round']) option(`end-${look}`).setAttribute('aria-pressed', String(look === end.look));
  }
  const run = { ...Object.fromEntries(['sharp', 'round', 'chamfer'].map(style => [style, () => api.look({ style })])), ...Object.fromEntries(['butt', 'square', 'round'].map(end => [`end-${end}`, () => api.look({ end })])), same: api.same, handles: api.dropHandles, delete: () => { close(); api.remove(); } };
  for (const [name, action] of Object.entries(run)) listen(option(name), 'click', action);
  // A press elsewhere applies a number that is being typed, closes the options, and still does what it is for.
  listen(document, 'pointerdown', event => { const typing = document.activeElement; if (fields.includes(typing) && event.target !== typing) typing.blur(); if (!sheet.hidden && !sheet.contains(event.target) && !bar.contains(event.target)) close(); }, { capture: true });
  listen(window, 'keydown', event => { if (sheet.hidden || event.key !== 'Escape') return; event.preventDefault(); event.stopPropagation(); close(); }, { capture: true });

  return {
    show, again, close,
    /** opens the options of a point beside where it is on the screen */
    open(point, x, y) {
      about = JSON.parse(JSON.stringify(point)); sheet.hidden = false; again(); if (sheet.hidden) return;
      const { width, height } = sheet.getBoundingClientRect(), box = root.getBoundingClientRect(), left = x + 32 + width > innerWidth - 8 ? x - 32 - width : x + 32;
      sheet.style.left = `${Math.max(8, left) - box.left}px`; sheet.style.top = `${Math.max(60, Math.min(innerHeight - height - 8, y - height / 2)) - box.top}px`;
    },
  };
}
