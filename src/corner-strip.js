/** The Corners strip of the draw layout: how corners and line ends look, for the whole icon or for the points that are selected. */
import { createSlider } from './slider-field.js';

export const MOST_ROUND = 6;
const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;

export function createCornerStrip({ root, listen, api, changed }) {
  const strip = root.querySelector('#drawCorners'), all = name => [...strip.querySelectorAll(`[data-corner-${name}]`)], note = root.querySelector('#drawCornerNote'), reset = strip.querySelector('[data-draw="cornersReset"]');
  let open = false; // or 'icon', 'own'
  const slider = createSlider(strip.querySelector('[data-slider="corner"]'), { listen, change: (size, live) => api.change(open, { size }, live), settle: api.settle });
  const press = (list, key, value) => { for (const choice of list) choice.setAttribute('aria-pressed', String(choice.dataset[key] === value)); };
  function sync() {
    strip.hidden = !open; if (!open || slider.sliding) return;
    const { icon, own, exceptions } = api.state(), mine = open === 'own', corner = mine ? own?.corner : icon.corner, end = mine ? own?.end : icon.end;
    press(all('of'), 'cornerOf', open); all('of')[1].textContent = own?.name || 'Selected point';
    press(all('style'), 'cornerStyle', corner?.style); press(all('end'), 'cornerEnd', end?.look);
    for (const [part, there] of [['style', corner || !mine], ['end', end || !mine]]) strip.querySelector(`.corner-${part}s`).hidden = !there;
    const size = strip.querySelector('[data-slider="corner"]'); size.hidden = mine && !corner;
    if (corner) slider.put(corner.size, { from: mine ? icon.corner.size : 0, least: 0, most: MOST_ROUND, off: !corner.style || corner.style === 'sharp' });
    const isOwn = !!(corner?.own || end?.own); reset.hidden = mine ? !isOwn : !exceptions; reset.textContent = mine ? 'Same as icon' : 'Reset all';
    note.textContent = mine ? !own ? 'Tap a point to change it alone.' : !corner && !end ? 'A smooth point has no corner.' : isOwn ? 'Exception' : 'Same as the icon' : exceptions ? some(exceptions, 'exception') : 'No exceptions'; note.toggleAttribute('data-own', mine ? isOwn : exceptions > 0);
  }
  function show(next) { open = next; sync(); changed(); }
  for (const choice of all('of')) listen(choice, 'click', () => show(choice.dataset.cornerOf));
  for (const choice of all('style')) listen(choice, 'click', () => api.change(open, { style: choice.dataset.cornerStyle }));
  for (const choice of all('end')) listen(choice, 'click', () => api.change(open, { end: choice.dataset.cornerEnd }));
  listen(reset, 'click', () => api.reset(open)); listen(strip.querySelector('[data-draw="cornersDone"]'), 'click', () => show(false));
  return { get open() { return open; }, show, sync };
}
