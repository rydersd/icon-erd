/** The iPad draw layout: when it is on, and what its controls do. The editor supplies the actions; see `api` in editor.js. */
import { ANGLE_STEP, SPACING_STEP, changeArray } from './array.js';
import { createDrawLayers } from './draw-layers.js';
import { createDrawList } from './draw-list.js';
import { createPasteView } from './paste-view.js';

export const PREVIEW_SIZES = [16, 20, 24, 32];
export const SNAP_STEPS = [1, 0.5, 0.25];
export const HOLD = 500;
const STEP_LABEL = { 1: '1', 0.5: '½', 0.25: '¼' };
const TOOLS = { object: 'select', element: 'direct', draw: 'pen', erase: 'erase' };
/** the numbers of the Array strip: which arrangements have it, its step and its unit */
const STEPS = { count: { step: 1 }, rows: { of: ['grid'], step: 1 }, spacing: { of: ['row', 'grid'], step: SPACING_STEP }, angle: { of: ['row'], step: ANGLE_STEP, unit: '°' }, sweep: { of: ['around'], step: ANGLE_STEP, unit: '°' } };

/** on by itself for a touch screen of iPad size, off once the full editor was chosen; `choice` is what was remembered */
export const wantsDrawLayout = ({ fits, coarse, choice }) => fits && (choice ? choice === 'draw' : coarse);
export const nextSnapStep = step => SNAP_STEPS[(SNAP_STEPS.indexOf(step) + 1) % SNAP_STEPS.length];
/** snap marks as one dashed path: zero-length dashes with round caps are dots, so 9,409 dots cost 97 lines */
export function snapDots(step) {
  let d = '';
  for (let k = 0; k <= 24 / step; k++) d += `M0 ${k * step}H24.001`;
  return { d, 'stroke-dasharray': `0 ${step}`, 'stroke-linecap': 'round' };
}

const stored = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const store = (key, value) => { try { localStorage.setItem(key, value); } catch {} };

export function createDrawLayout({ root, S, listen, api }) {
  const $ = id => root.querySelector(`#${id}`), button = action => root.querySelector(`[data-draw="${action}"]`);
  const fits = matchMedia('(min-width: 700px) and (min-height: 600px)'), coarse = matchMedia('(pointer: coarse)'), touch = matchMedia('(any-pointer: coarse)');
  const saved = stored('gw-draw-snap', {}), snap = { step: SNAP_STEPS.includes(saved?.step) ? saved.step : 1, on: saved?.on !== false };
  let on = false, fullSnap = 0;
  let choice = null; try { choice = localStorage.getItem('gw-layout'); } catch {}
  const useSnap = () => { S.snap = snap.on ? snap.step : 0; store('gw-draw-snap', JSON.stringify(snap)); };

  /** follows the screen and the remembered choice; the editor calls it once before the first icon loads */
  function update() {
    const next = wantsDrawLayout({ fits: fits.matches, coarse: coarse.matches, choice }) && !api.busy();
    $('drawLayoutBtn').hidden = next || !touch.matches || !fits.matches;
    if (next === on) return;
    on = next;
    if (on) { root.dataset.layout = 'draw'; fullSnap = S.snap; useSnap(); } else { list.close(false); paste.close(); arrayOpen = mirrorOpen = false; strip.hidden = options.hidden = true; chip.hidden = true; root.removeAttribute('data-array'); delete root.dataset.layout; S.snap = fullSnap; }
    api.changed(on);
  }
  function choose(value) { choice = value; store('gw-layout', value); update(); }

  // Previous goes back the way you came, then through the list.
  const visited = [];
  const back = names => { while (visited.length && (!names.has(visited.at(-1)) || visited.at(-1) === S.glyph.name)) visited.pop(); return visited.at(-1) ?? null; };
  const goTo = name => { if (name !== S.glyph.name) visited.push(S.glyph.name); api.open(name); };
  const list = createDrawList({ root, listen, api: { ...api, current: () => S.glyph.name }, open: goTo, hold: api.holdIcon });
  const layers = createDrawLayers({ root, listen, api });
  const paste = createPasteView({ root, listen, api: { ...api.pasted, on: () => on, ready() { list.close(false); openMirror(false); closeArray(); if (layers.open) actions.layers(); api.pasted.ready(); } } });
  let layersOf = null, arrayOpen = false, mirrorOpen = false;
  const strip = $('drawArray'), options = $('drawMirror');
  const previousIcon = icons => back(new Set(icons.map(icon => icon.name))) ?? list.neighbour(icons, -1);

  /** Join, Cut or Apart beside a shape that was just drawn on a solid */
  const chip = $('drawChip');
  function syncChip() {
    if (!on) { chip.hidden = true; return; }
    chip.hidden = false; const state = api.chip(); chip.hidden = !state; if (!state) return;
    for (const choice of chip.querySelectorAll('[data-chip]')) choice.setAttribute('aria-pressed', String(choice.dataset.chip === state.operation));
    const room = chip.offsetParent, put = (at, size, whole, low) => Math.max(low + 8, Math.min(whole - size - 8, at + 12));
    chip.style.left = `${put(state.x, chip.offsetWidth, $('canvas').getBoundingClientRect().right - room.getBoundingClientRect().left, 72)}px`; chip.style.top = `${put(state.y, chip.offsetHeight, room.clientHeight - (strip.hidden && options.hidden ? 0 : 64), 52)}px`;
  }
  for (const choice of chip.querySelectorAll('[data-chip]')) listen(choice, 'click', () => { list.close(false); api.setChip(choice.dataset.chip); });
  function closeArray() { arrayOpen = false; syncArray(); api.arrayView(); }

  /** Mirror options, from a hold on Mirror: the whole icon, or a linked copy of the selected shape that can be detached */
  function openMirror(open) { if (open) arrayOpen = false; mirrorOpen = open; syncArray(); api.arrayView(); }
  function syncMirror() {
    options.hidden = !mirrorOpen; if (!mirrorOpen) return;
    const copy = api.mirrorCopy(), way = copy?.way, set = (name, value, state) => { const choice = options.querySelector(`[data-mirror-${name}="${value}"]`); choice.setAttribute('aria-pressed', String(!!state)); return choice; };
    set('of', 'icon', S.glyph.symmetry?.mirror); set('of', 'copy', way).disabled = !copy || copy.other; set('way', 'x', way === 'x'); set('way', 'y', way === 'y');
    $('drawMirrorWay').hidden = !way; button('mirrorDetach').hidden = !way; $('drawMirrorHint').textContent = !copy ? 'Select a shape to copy it.' : copy.other ? 'This shape has an array. Turn that off first.' : '';
  }
  for (const choice of options.querySelectorAll('[data-mirror-of]')) listen(choice, 'click', () => { list.close(false); if (choice.dataset.mirrorOf === 'icon') api.mirror(); else api.setMirrorCopy(api.mirrorCopy()?.way ? null : 'x'); });
  for (const choice of options.querySelectorAll('[data-mirror-way]')) listen(choice, 'click', () => { list.close(false); api.setMirrorCopy(choice.dataset.mirrorWay); });
  /** the strip is there while it is open and something with an array is selected */
  function syncArray() {
    syncMirror(); const own = api.array()?.array, mirrored = own?.kind === 'mirror';
    const array = arrayOpen && !mirrored ? own : null; arrayOpen = !!array; button('array').disabled = mirrored;
    strip.hidden = !array; root.toggleAttribute('data-array', !!array || mirrorOpen); button('array').setAttribute('aria-expanded', String(!!array)); button('array').setAttribute('aria-pressed', String(!!own && !mirrored));
    if (!array) return;
    for (const kind of strip.querySelectorAll('[data-kind]')) kind.setAttribute('aria-pressed', String(kind.dataset.kind === array.kind));
    for (const [key, { of, step, unit = '' }] of Object.entries(STEPS)) {
      const el = strip.querySelector(`[data-step="${key}"]`), value = array[key] ?? { rows: 1, spacing: 0, angle: 0, sweep: 360 }[key]; el.hidden = !!of && !of.includes(array.kind);
      el.querySelector('output').textContent = `${+value.toFixed(2)}${unit}`;
      const stays = by => changeArray(array, { [key]: value + by })[key] === value; button(`${key}Less`).disabled = stays(-step); button(`${key}More`).disabled = stays(step);
    }
  }
  for (const [key, { step }] of Object.entries(STEPS)) for (const [end, by] of [['Less', -step], ['More', step]]) listen(button(key + end), 'click', () => { list.close(false); api.setArray(array => ({ [key]: (array[key] ?? 0) + by })); });
  for (const kind of strip.querySelectorAll('[data-kind]')) listen(kind, 'click', () => { list.close(false); api.setArray({ kind: kind.dataset.kind }); });

  const actions = {
    icons: () => list.toggle(button('icons')), title: () => list.toggle(button('title')),
    previous: () => { const name = previousIcon(api.icons()); if (name != null) { visited.pop(); api.open(name); } }, next: () => { const name = list.neighbour(api.icons(), 1); if (name != null) goTo(name); }, undo: api.undo, redo: api.redo, layers: () => { layers.toggle(); button('layers').setAttribute('aria-expanded', String(layers.open)); }, group: api.group, corner: api.corner, cornerStyle: api.cornerStyle, cornerSmaller: () => api.cornerSize(-0.25), cornerLarger: () => api.cornerSize(0.25), full: () => choose('full'),
    object: () => api.tool('select'), element: () => api.tool('direct'), draw: () => api.drafting() ? api.finish() : api.tool('pen'), erase: () => api.tool('erase'),
    mirrorDetach: () => api.detach(), mirrorDone: () => openMirror(false), paint: api.paint, original: api.original, paste: paste.toggle, guides: api.guides, fit: api.fit,
    array: () => { if (arrayOpen) { closeArray(); return; } arrayOpen = true; mirrorOpen = false; if (!api.array()?.array) api.setArray({}); else api.arrayView(); syncArray(); }, arrayOff: () => { closeArray(); api.setArray(null); }, arrayDone: () => closeArray(),
    delete: api.remove, thinner: () => api.thickness(-0.2), thicker: () => api.thickness(0.2),
    previews: () => { const hide = !$('drawPreviews').hasAttribute('data-closed'); $('drawPreviews').toggleAttribute('data-closed', hide); button('previews').setAttribute('aria-expanded', String(!hide)); button('previews').setAttribute('aria-label', hide ? 'Show previews' : 'Hide previews'); },
  };
  for (const [action, run] of Object.entries(actions)) listen(button(action), 'click', () => { if (action !== 'icons' && action !== 'title') list.close(false); run(); });

  function tapOrHold(action, tap, hold) {
    let timer = null, done = false; const target = button(action);
    listen(target, 'pointerdown', () => { done = false; clearTimeout(timer); timer = setTimeout(() => { done = true; list.close(false); hold(); }, HOLD); });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) listen(target, type, () => clearTimeout(timer));
    listen(target, 'click', () => { if (done) { done = false; return; } list.close(false); tap(); });
    listen(target, 'contextmenu', event => event.preventDefault());
  }
  // Snap: a tap switches it, holding changes the step. Mirror: a tap mirrors the icon, holding opens its options.
  const changeSnap = change => { Object.assign(snap, change); useSnap(); api.grid(); };
  tapOrHold('snap', () => changeSnap({ on: !snap.on }), () => changeSnap({ on: true, step: nextSnapStep(snap.step) }));
  tapOrHold('mirror', api.mirror, () => openMirror(true));

  listen($('drawLayoutBtn'), 'click', () => choose('draw'));
  for (const query of [fits, coarse, touch]) listen(query, 'change', update);

  return {
    get on() { return on; }, get arrayOpen() { return on && arrayOpen; }, get mirrorOpen() { return on && mirrorOpen; }, array: syncArray, get pasting() { return paste.on; }, key: paste.key,
    update, closeList: () => list.close(false), listChanged: list.changed,
    /** the state of every control, from the editor's */
    sync() {
      if (!on || !S.glyph) return;
      const icons = api.icons(), at = icons.findIndex(icon => icon.name === S.glyph.name), press = (action, value) => button(action).setAttribute('aria-pressed', String(!!value));
      $('drawName').textContent = S.glyph.name; $('drawCount').textContent = at < 0 ? '' : `${at + 1} / ${icons.length}`;
      button('previous').disabled = previousIcon(icons) == null; button('next').disabled = list.neighbour(icons, 1) == null;
      button('undo').disabled = !api.canUndo(); button('redo').disabled = !api.canRedo();
      for (const [action, tool] of Object.entries(TOOLS)) press(action, S.tool === tool);
      button('draw').querySelector('span').textContent = api.drafting() ? 'Finish' : 'Draw';
      press('snap', S.snap); $('drawSnapStep').textContent = STEP_LABEL[snap.step];
      press('mirror', S.glyph.symmetry?.mirror); press('guides', S.show.keylines);
      const behind = api.behind(); button('original').disabled = !behind; press('original', behind?.shown); button('original').querySelector('span').textContent = behind?.name || 'Original';
      const picked = api.selection(); $('drawPaint').textContent = api.solid() ? 'Solid' : 'Outline'; button('paint').toggleAttribute('data-scoped', !!picked);
      $('drawSelection').hidden = !picked;
      if (picked) { $('drawWeight').textContent = picked.weight == null ? '–' : picked.weight.toFixed(1); button('thinner').disabled = button('thicker').disabled = picked.weight == null; }
    },
    previews() { const tiles = PREVIEW_SIZES.map(size => `<span>${api.preview(size)}</span>`).join(''); $('drawLight').innerHTML = tiles; $('drawDark').innerHTML = tiles; },
    /** the selection or the shapes changed */
    layers() { if (!on || !S.glyph) return; if (layersOf !== S.glyph.name) { layersOf = S.glyph.name; layers.reset(); paste.close(); } this.sync(); syncArray(); syncChip(); layers.render(); button('group').hidden = !api.canGroup(); button('array').hidden = !api.array();
      const corner = api.corners(), tagged = !!corner?.some; button('corner').hidden = !corner; button('corner').setAttribute('aria-pressed', String(!!corner?.on));
      for (const part of [button('cornerStyle'), button('cornerSmaller'), $('drawCornerSize'), button('cornerLarger')]) part.hidden = !tagged;
      if (!tagged) return;
      const style = corner.style === 'chamfer' ? 'Chamfer' : 'Round'; button('cornerStyle').textContent = style; button('cornerStyle').setAttribute('aria-label', `Corner style: ${style}`);
      $('drawCornerSize').textContent = String(+corner.size.toFixed(2)); button('cornerSmaller').disabled = corner.size <= .25; button('cornerLarger').disabled = corner.size >= 6;
    },
    view() { syncChip(); paste.draw(); button('fit').hidden = S.view.s === 26 && S.view.x === -1 && S.view.y === -1 && !S.view.r; },
    save(message) { $('drawSave').hidden = !message; $('drawSave').textContent = message || ''; },
  };
}
