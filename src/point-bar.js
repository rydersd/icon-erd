/** The info bar of the draw layout: the numbers of the selected point and whether it is corner or smooth. */
import { angleOf, pointReadout } from './point-readout.js';

const shown = value => value == null ? '' : String(+value.toFixed(2));
const FIELDS = {
  x: point => point.x, y: point => point.y,
  'in.angle': point => point.in && angleOf(point.in), 'in.length': point => point.in && Math.hypot(point.in.x, point.in.y),
  'out.angle': point => point.out && angleOf(point.out), 'out.length': point => point.out && Math.hypot(point.out.x, point.out.y),
};

export function createPointBar({ root, listen, api }) {
  const bar = root.querySelector('#drawPoint'), text = bar.querySelector('.point-readout'), numbers = bar.querySelector('.draw-numbers'), kinds = [...root.querySelectorAll('[data-point-kind-of]')], tenth = bar.querySelector('[type="checkbox"]');
  const fields = [...bar.querySelectorAll('[data-point]')];
  let state = {}, key = '';

  function show(next) {
    state = next; const list = next.chosen || [], one = list.length === 1 && !next.note, info = list.length ? api.kind(list) : null, line = one ? [] : pointReadout(next);
    const now = JSON.stringify([line, !!next.edges, next.points, next.side, info, api.tenths()]); if (now === key) return; key = now;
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

  // A press elsewhere applies a number that is being typed before continuing.
  listen(document, 'pointerdown', event => { const typing = document.activeElement; if (fields.includes(typing) && event.target !== typing) typing.blur(); }, { capture: true });

  return {
    show, again,
  };
}
