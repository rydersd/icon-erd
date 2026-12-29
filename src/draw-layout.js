/** The iPad draw layout: when it is on, and what its controls do. The editor supplies the actions; see `api` in editor.js. */
import { ANGLE_STEP, SPACING_STEP, changeArray } from './array.js';
import { changePulses } from './pulses.js';
import { createCornerStrip } from './corner-strip.js';
import { createDrawLayers } from './draw-layers.js';
import { createDrawList } from './draw-list.js';
import { createPasteView } from './paste-view.js';
import { createPointBar } from './point-bar.js';
import { createSlider } from './slider-field.js';
import { inText, isSmall } from './small-icon.js';

export const PREVIEW_SIZES = [16, 20, 24, 32];
export const SNAP_STEPS = [1, 0.5, 0.25];
/** the step of the info bar's checkbox; it is not one of the steps that holding Snap goes through */
export const TENTH = 0.1;
export const HOLD = 500;
/** what an arrow key moves by; Shift is ten times that */
export const NUDGES = [0.1, 0.25, 0.5, 1];
const STEP_LABEL = { 1: '1', 0.5: '½', 0.25: '¼', 0.1: '.1' };
const TOOLS = { object: 'select', edge: 'edge', anchor: 'direct', draw: 'pen', erase: 'erase' };
/** the numbers of the Array strip: which arrangements have it, its step and its unit */
const STEPS = { count: { step: 1 }, rows: { of: ['grid'], step: 1 }, spacing: { of: ['row', 'grid'], step: SPACING_STEP }, sweep: { of: ['around'], step: ANGLE_STEP, unit: '°' } };
const PULSE_STEPS = { pulseCount: { key: 'count', step: 1, unit: '' }, pulseRuns: { key: 'runs', step: 1, unit: '×' }, pulseGrow: { key: 'grow', step: .25, unit: '%' }, pulseLength: { key: 'length', step: .1, unit: '%' } };

/** on by itself for a touch screen of iPad size and in the app, off once the full editor was chosen; `choice` is what was remembered */
export const wantsDrawLayout = ({ fits, coarse, choice }) => fits && (choice ? choice === 'draw' : coarse);
export const nextSnapStep = step => SNAP_STEPS[(SNAP_STEPS.indexOf(step) + 1) % SNAP_STEPS.length];
/** snap marks as one dashed path: zero-length dashes with round caps are dots, so 9,409 dots cost 97 lines */
export function snapDots(step) {
  let d = ''; if (step < 0.25) step = 1; // dots closer than that would be a gray field
  for (let k = 0; k <= 24 / step; k++) d += `M0 ${k * step}H24.001`;
  return { d, 'stroke-dasharray': `0 ${step}`, 'stroke-linecap': 'round' };
}

const stored = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const store = (key, value) => { try { localStorage.setItem(key, value); } catch {} };

export function createDrawLayout({ root, S, listen, api }) {
  const $ = id => root.querySelector(`#${id}`), button = action => root.querySelector(`[data-draw="${action}"]`);
  const fits = matchMedia('(min-width: 700px) and (min-height: 600px)'), coarse = matchMedia('(pointer: coarse)');
  const saved = stored('gw-draw-snap', {}), known = kept => ({ step: [...SNAP_STEPS, TENTH].includes(kept?.step) ? kept.step : 1, on: kept?.on !== false }), snap = { ...known(saved), before: known(saved?.before) };
  const lines = { on: stored('gw-draw-lines', true) !== false };
  let nudge = NUDGES.includes(stored('gw-draw-nudge')) ? stored('gw-draw-nudge') : NUDGES[0]; // how far an arrow key moves the selection
  const SHAPES = ['pen', 'rect', 'triangle', 'ellipse'], shapeName = shape => ({ pen: 'Pencil', rect: 'Rectangle', triangle: 'Triangle', ellipse: 'Oval' })[shape];
  let pins = stored('gw-draw-pins', false) === true;
  let on = false, fullSnap = 0;
  let choice = null; try { choice = localStorage.getItem('gw-layout'); } catch {}
  const useSnap = () => { S.snap = snap.on ? snap.step : 0; store('gw-draw-snap', JSON.stringify(snap)); }, useLines = () => { S.lines = lines.on; store('gw-draw-lines', JSON.stringify(lines.on)); };

  /** follows the screen and the remembered choice; the editor calls it once before the first icon loads */
  function update() {
    const next = wantsDrawLayout({ fits: fits.matches, coarse: coarse.matches || !!globalThis.iconApp?.name, choice }) && !api.busy();
    $('drawLayoutBtn').hidden = next || !fits.matches;
    if (next === on) return;
    on = next;
    if (on) { root.dataset.layout = 'draw'; fullSnap = S.snap; useSnap(); useLines(); } else { list.close(false); closeShapes(false); paste.close(); arrayOpen = mirrorOpen = colorOpen = pulsesOpen = false; strip.hidden = options.hidden = colorStrip.hidden = pulseStrip.hidden = true; corners.show(false); chip.hidden = true; root.removeAttribute('data-array'); root.removeAttribute('data-mirror-strip'); root.removeAttribute('data-corner-strip'); root.removeAttribute('data-color-strip'); delete root.dataset.layout; S.snap = fullSnap; }
    api.changed(on);
  }
  function choose(value) { choice = value; store('gw-layout', value); update(); }

  // Previous goes back the way you came, then through the list.
  const visited = [];
  const back = names => { while (visited.length && (!names.has(visited.at(-1)) || visited.at(-1) === S.glyph.name)) visited.pop(); return visited.at(-1) ?? null; };
  const goTo = name => { if (name !== S.glyph.name) visited.push(S.glyph.name); api.open(name); };
  const list = createDrawList({ root, listen, api: { ...api, current: () => S.glyph.name }, open: goTo, hold: api.holdIcon });
  const layers = createDrawLayers({ root, listen, api });
  const paste = createPasteView({ root, listen, api: { ...api.pasted, on: () => on, ready() { list.close(false); openMirror(false); corners.show(false); closeArray(); closePulses(); if (layers.open) actions.layers(); api.pasted.ready(); } } });
  let viewOpen = stored('gw-draw-view', false) === true, layersOf = null, arrayOpen = false, mirrorOpen = false, colorOpen = false, pulsesOpen = false; // mirrorOpen: 'icon' or 'own'
  const strip = $('drawArray'), pulseStrip = $('drawPulses'), options = $('drawMirror');
  const modifierChips = $('drawModifierChips');
  const start = $('drawStart');
  const shapes = $('drawShapes'), shapePin = shapes.querySelector('[type="checkbox"]'), shapeChoices = [...shapes.querySelectorAll('[data-draw-shape]')], shapeLevel = $('drawShapeLevel');
  let shapeSwallow = false;
  const startName = name => name.length > 22 ? `${name.slice(0, 21)}…` : name;
  function syncStart() {
    const state = api.start?.(), blocked = !on || !state || state.busy || list.open || layers.open || paste.on || viewOpen || arrayOpen || mirrorOpen || colorOpen || pulsesOpen || alignOpen || corners.open;
    start.hidden = blocked || (!state.paste && !state.original);
    button('startPaste').hidden = !state?.paste; button('startOriginal').hidden = !state?.original; button('startLater').hidden = !state?.paste;
    if (state?.paste) button('startPaste').textContent = `Paste ${state.layers} ${state.layers === 1 ? 'layer' : 'layers'} from ${startName(state.name)}`;
  }
  const currentShape = () => SHAPES.includes(api.drawShape()) ? api.drawShape() : 'pen';
  function closeShapes(refocus = true) { if (shapes.hidden) return; shapes.hidden = true; if (refocus) button('draw').focus({ preventScroll: true }); }
  function syncShapes() {
    const shape = currentShape(), drawing = S.tool === 'pen'; shapePin.checked = pins; shapeLevel.dataset.shape = pins ? 'pen' : shape;
    for (const choice of shapeChoices) choice.setAttribute('aria-checked', String(choice.dataset.drawShape === shape));
    for (const kind of SHAPES.slice(1)) { const choice = button(`shape-${kind}`); choice.hidden = !pins; choice.setAttribute('aria-pressed', String(drawing && shape === kind)); }
    const draw = button('draw'); draw.setAttribute('aria-pressed', String(drawing && (!pins || shape === 'pen'))); draw.setAttribute('aria-label', api.drafting() ? 'Finish' : !pins && shape !== 'pen' ? `Draw: ${shapeName(shape)}` : 'Draw');
  }
  function setShape(shape) { api.setDrawShape(shape); syncShapes(); }
  function chooseShape(shape, close = true) { setShape(shape); if (close) closeShapes(false); }
  function openShapes() {
    shapes.hidden = false; shapeSwallow = true; syncShapes(); const box = button('draw').getBoundingClientRect(), { width, height } = shapes.getBoundingClientRect();
    shapes.style.left = `${Math.max(8, Math.min(innerWidth - width - 8, box.right + 8))}px`; shapes.style.top = `${Math.max(8, Math.min(innerHeight - height - 8, box.top))}px`;
    shapeChoices.find(choice => choice.dataset.drawShape === currentShape())?.focus({ preventScroll: true });
  }
  for (const choice of shapeChoices) listen(choice, 'click', () => chooseShape(choice.dataset.drawShape));
  listen(shapePin, 'change', () => { pins = shapePin.checked; store('gw-draw-pins', JSON.stringify(pins)); syncShapes(); });
  listen(document, 'pointerdown', event => { shapeSwallow = false; if (shapes.hidden || shapes.contains(event.target) || event.target.closest?.('[data-draw="draw"]')) return; shapeSwallow = !event.target.closest?.('#canvas'); closeShapes(false); }, { capture: true });
  listen(document, 'click', event => { if (!shapeSwallow) return; shapeSwallow = false; if (event.detail) { event.preventDefault(); event.stopPropagation(); } }, { capture: true });
  listen(shapes, 'keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeShapes(); return; }
    if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault(); const at = shapeChoices.indexOf(document.activeElement), by = ['ArrowDown', 'ArrowRight'].includes(event.key) ? 1 : -1, next = shapeChoices[(at + by + shapeChoices.length) % shapeChoices.length]; chooseShape(next.dataset.drawShape, false); next.focus({ preventScroll: true });
  });
  const corners = createCornerStrip({ root, listen, api: api.rounding, changed() { if (corners.open) arrayOpen = mirrorOpen = colorOpen = pulsesOpen = false; if (on) { syncArray(); api.arrayView(); } } });
  const previousIcon = icons => back(new Set(icons.map(icon => icon.name))) ?? list.neighbour(icons, -1);

  /** Join, Cut or Apart beside a shape that was just drawn on a solid */
  const chip = $('drawChip');
  function syncChip() {
    if (!on) { chip.hidden = true; return; }
    chip.hidden = false; const state = api.chip(); chip.hidden = !state; if (!state) return;
    for (const choice of chip.querySelectorAll('[data-chip]')) choice.setAttribute('aria-pressed', String(choice.dataset.chip === state.operation));
    const room = chip.offsetParent, put = (at, size, whole, low) => Math.max(low + 8, Math.min(whole - size - 8, at + 12));
    chip.style.left = `${put(state.x, chip.offsetWidth, $('canvas').getBoundingClientRect().right - room.getBoundingClientRect().left, 72)}px`; chip.style.top = `${put(state.y, chip.offsetHeight, room.clientHeight - (strip.hidden && options.hidden && !corners.open ? 0 : 64), root.querySelector('.draw-top').offsetHeight)}px`;
  }
  for (const choice of chip.querySelectorAll('[data-chip]')) listen(choice, 'click', () => { list.close(false); api.setChip(choice.dataset.chip); });
  const closeCorners = () => { if (corners.open) corners.show(false); };
  function closeArray() { arrayOpen = false; syncArray(); api.arrayView(); }
  function closePulses() { pulsesOpen = false; syncArray(); api.arrayView(); }
  /** The Align strip: six directions for what is selected; Distribute makes the same buttons spread three or more evenly */
  const alignStrip = $('drawAlign'), aligning = { pixel: false, distribute: false, together: false, ...stored('gw-draw-align', {}) }; if (aligning.together) aligning.distribute = false; let alignOpen = false;
  function syncAlign() {
    const count = api.align.count(); if (!count) alignOpen = false; alignStrip.hidden = !alignOpen; button('align').setAttribute('aria-expanded', String(alignOpen)); if (!alignOpen) return false;
    button('evenOut').hidden = !api.wave.count();
    const few = aligning.distribute && count < 3; for (const way of alignStrip.querySelectorAll('[data-align]')) way.disabled = few; for (const option of alignStrip.querySelectorAll('[data-align-option]')) option.checked = !!aligning[option.dataset.alignOption];
    $('drawAlignNote').textContent = few ? 'Select three or more to distribute.' : aligning.together && count > 1 ? 'Moves as one, to the icon.' : count === 1 ? 'One alone aligns to the icon.' : ''; return true;
  }
  for (const way of alignStrip.querySelectorAll('[data-align]')) listen(way, 'click', () => { list.close(false); api.align.run(way.dataset.align, aligning); });
  listen(button('evenOut'), 'click', () => { list.close(false); api.wave.run(); syncAlign(); });
  for (const option of alignStrip.querySelectorAll('[data-align-option]')) listen(option, 'change', () => { const key = option.dataset.alignOption; aligning[key] = option.checked; if (option.checked && key === 'together') aligning.distribute = false; if (option.checked && key === 'distribute') aligning.together = false; store('gw-draw-align', JSON.stringify(aligning)); syncAlign(); });

  /** The Mirror strip follows the selection; without one it belongs to the whole icon. */
  function openMirror(open) { if (open) { arrayOpen = colorOpen = pulsesOpen = false; closeCorners(); } mirrorOpen = open; syncArray(); api.arrayView(); }
  const ownMirror = () => api.mirrorSelection() ? 'own' : 'icon'; let mirrorSel = null; // the selection the strip was last shown for
  function tapMirror() {
    if (arrayOpen || corners.open) { openMirror(ownMirror()); return; }
    mirrorOpen = api.tapMirror(); if (mirrorOpen) { arrayOpen = colorOpen = pulsesOpen = false; closeCorners(); } syncArray(); api.arrayView();
  }
  const iconWay = way => { const now = S.glyph.symmetry?.mirror || ''; return now === 'xy' ? way === 'x' ? 'y' : 'x' : now === way ? null : way; };
  const reach = createSlider(options.querySelector('[data-slider="mirrorSnap"]'), { listen, step: .05, change: value => { api.setMirrorReach(value); syncMirror(); } });
  const weight = createSlider($('drawSelection').querySelector('[data-slider="weight"]'), { listen, step: .25, change: api.thickness, settle: api.thicknessSet });
  const colorStrip = $('drawColors'), colorChoices = colorStrip.querySelector('[data-colors]'), colorInput = colorStrip.querySelector('input[type="color"]'); let colorPart = 'line', colorSelection = '';
  const colorInputValue = value => /^#[0-9a-f]{6}$/i.test(value) ? value : /^#[0-9a-f]{3}$/i.test(value) ? `#${[...value.slice(1)].map(part => part + part).join('')}` : '#000000';
  const sameChoice = (a, b) => !!a === !!b && (!a || a.token === b.token && a.color === b.color);
  const colorLabel = (choice, state, names) => state.mixed ? 'Mixed' : state.none ? 'None' : choice?.token ? names[choice.token] || choice.token : choice?.color ? 'Custom' : 'Automatic';
  function syncColors() {
    const state = api.color(); if (!state) colorOpen = false;
    colorStrip.hidden = !colorOpen; button('color').setAttribute('aria-expanded', String(colorOpen));
    if (!state) return;
    const { colors, names, accent } = api.colors(), line = state.line, fill = state.fill, key = api.selectionKey();
    if (colorSelection !== key) { colorSelection = key; colorPart = !fill.none && !fill.mixed ? 'fill' : 'line'; }
    if (colorPart === 'fill' && !state.fillPossible) colorPart = 'line';
    const chosen = state[colorPart], label = line.mixed || fill.mixed ? 'Mixed' : !fill.none && !sameChoice(line, fill) ? '2 colors' : colorLabel(fill.none ? line : fill, fill.none ? line : fill, names), swatch = button('color').querySelector('i');
    $('drawColorName').textContent = label; swatch.style.background = 'currentColor';
    const [lineChip, fillChip] = swatch.querySelectorAll('b'), lineColor = line.color || 'currentColor', fillColor = fill.color || 'currentColor';
    lineChip.style.background = lineColor; fillChip.style.background = fillColor; swatch.style.setProperty('--line-color', lineColor); swatch.toggleAttribute('data-two', label === '2 colors');
    if (!colorOpen) return;
    for (const part of colorStrip.querySelectorAll('[data-color-part]')) {
      const value = part.dataset.colorPart, chosenState = state[value], label = colorLabel(chosenState, chosenState, names);
      part.setAttribute('aria-checked', String(value === colorPart)); part.setAttribute('aria-label', `${value === 'line' ? 'Line' : 'Fill'}, ${label}`); part.disabled = value === 'fill' && !state.fillPossible;
      part.querySelector('i').style.background = chosenState?.color || 'currentColor';
    }
    const entries = [[accent.token, accent.color], ...Object.entries(colors).filter(([token]) => token !== accent.token)], of = JSON.stringify([entries, names]);
    // The buttons are made again only for other tokens, so that a choice keeps the focus and the place in the list.
    if (colorChoices.dataset.of !== of) {
      colorChoices.dataset.of = of;
      colorChoices.replaceChildren(...entries.map(([token, color]) => {
        const name = token === accent.token ? 'Accent' : names[token] || token, choice = document.createElement('button'); choice.type = 'button'; choice.dataset.colorToken = token; choice.textContent = choice.title = name; choice.setAttribute('aria-label', name); choice.style.background = color; return choice;
      }));
    }
    for (const choice of colorChoices.children) choice.setAttribute('aria-pressed', String(!chosen.mixed && !chosen.none && chosen.token === choice.dataset.colorToken));
    const automatic = colorStrip.querySelector('[data-color="automatic"]');
    automatic.setAttribute('aria-pressed', String(!chosen.mixed && !chosen.none && !chosen.token && !chosen.color));
    colorInput.value = colorInputValue(chosen.color);
    const none = colorStrip.querySelector('[data-color="none"]'); none.hidden = colorPart === 'line' ? fill.none : line.none; none.setAttribute('aria-pressed', String(chosen.none));
    const note = $('drawColorNote');
    if (Object.keys(colors).length) note.replaceChildren();
    else { const link = document.createElement('button'); link.type = 'button'; link.dataset.draw = 'linkColors'; link.textContent = 'Link tokens file'; note.replaceChildren('No color tokens. ', link); }
  }
  listen(colorChoices, 'click', event => { const choice = event.target.closest('[data-color-token]'); if (!choice) return; const { colors, accent } = api.colors(), token = choice.dataset.colorToken; api.setColor({ color: colors[token] || accent.color, token }, colorPart); });
  listen(colorStrip.querySelector('[data-color="automatic"]'), 'click', () => api.setColor({}, colorPart));
  listen(colorStrip.querySelector('[data-color="none"]'), 'click', () => api.setColor(null, colorPart));
  listen(colorInput, 'input', () => api.setColor({ color: colorInput.value }, colorPart, true));
  listen(colorInput, 'change', () => api.colorSet());
  for (const part of colorStrip.querySelectorAll('[data-color-part]')) listen(part, 'click', () => { if (!part.disabled) { colorPart = part.dataset.colorPart; syncColors(); } });
  listen(colorStrip.querySelector('[role="radiogroup"]'), 'keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault(); const parts = [...colorStrip.querySelectorAll('[data-color-part]:not(:disabled)')], at = parts.findIndex(part => part.dataset.colorPart === colorPart), next = parts[(at + (['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : -1) + parts.length) % parts.length]; colorPart = next.dataset.colorPart; next.focus(); syncColors();
  });
  listen($('drawColorNote'), 'click', event => { if (event.target.closest('[data-draw="linkColors"]')) $('tokensFile').click(); });
  const some = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
  function syncMirror() {
    const key = api.selectionKey(); if (mirrorOpen && key !== mirrorSel) mirrorOpen = ownMirror(); mirrorSel = key; // another shape was selected: the strip is about that one
    if (mirrorOpen && api.mirrorState(mirrorOpen)?.sym.off) mirrorOpen = false;
    options.hidden = !mirrorOpen; if (!mirrorOpen) return;
    syncModifierChips(mirrorOpen === 'own' ? 'mirror' : null);
    const icon = mirrorOpen === 'icon', state = api.mirrorState(mirrorOpen), way = state?.way, set = (value, on) => { const choice = options.querySelector(`[data-mirror-way="${value}"]`); choice.setAttribute('aria-pressed', String(!!on)); return choice; };
    $('drawMirrorOf').textContent = api.mirrorLabel(); for (const each of ['x', 'y']) set(each, way === each).disabled = false;
    const full = icon ? null : api.modifierFull('mirror'); button('mirrorAdd').hidden = icon; button('mirrorAdd').disabled = !!full; button('mirrorAdd').title = full || 'Another mirror on top of this one'; button('mirrorRemove').hidden = icon || stackShown < 2;
    button('mirrorCut').parentElement.hidden = icon; button('mirrorCut').setAttribute('aria-pressed', String(!!state?.cut));
    const merges = !!way && (icon || !!state?.cut);
    button('mirrorMerge').parentElement.hidden = !merges; options.querySelector('[data-slider="mirrorSnap"]').hidden = !merges; button('mirrorStraight').hidden = !way || !api.mirrorOff(mirrorOpen); button('mirrorFlatten').hidden = !way; button('mirrorDetach').hidden = icon || !way || !!state?.cut;
    if (!merges) return;
    const { merged, apart, near } = api.mirrorJoints(mirrorOpen), joins = state.sym.join !== false; button('mirrorMerge').setAttribute('aria-pressed', String(joins && !near.length));
    $('drawMirrorCount').textContent = !joins ? apart.length + near.length ? `${some(apart.length + near.length, 'point')} not merged` : 'off' : near.length ? `${merged.length} merged, ${near.length} close to the line` : merged.length ? `${some(merged.length, 'point')} merged` : 'none on the line';
    if (!reach.sliding) reach.put(api.mirrorReach(), { from: api.mirrorReachFirst(), least: 0, most: 3, off: !joins });
  }
  for (const choice of options.querySelectorAll('[data-mirror-way]')) listen(choice, 'click', () => { list.close(false); const way = choice.dataset.mirrorWay; if (mirrorOpen === 'icon') api.setIconMirror(iconWay(way)); else api.setOwnMirrorWay(way); api.arrayView(); });
  /** the strip is there while it is open and something with an array is selected */
  function syncArray() {
    if (pulsesOpen) { arrayOpen = mirrorOpen = colorOpen = alignOpen = false; closeCorners(); }
    syncMirror(); corners.sync(); button('corners').setAttribute('aria-expanded', String(!!corners.open)); const own = api.array()?.array, mirrored = own?.kind === 'mirror';
    const array = arrayOpen && !mirrored && !own?.off ? own : null; arrayOpen = !!array; button('array').disabled = !api.array();
    if (array || mirrorOpen || corners.open) colorOpen = alignOpen = pulsesOpen = false; const align = syncAlign(); syncColors();
    strip.hidden = !array; button('array').setAttribute('aria-expanded', String(!!array)); button('array').setAttribute('aria-pressed', String(!!own && !own.off && !mirrored));
    if (array) syncModifierChips('array');
    syncPulses(); root.toggleAttribute('data-array', !!array || !!mirrorOpen || !!corners.open || align || colorOpen || pulsesOpen); root.toggleAttribute('data-align-strip', align); root.toggleAttribute('data-corner-strip', !!corners.open); root.toggleAttribute('data-mirror-strip', !!mirrorOpen); root.toggleAttribute('data-stack-strip', stackShown > 1 && (!!array || !!mirrorOpen)); root.toggleAttribute('data-color-strip', colorOpen);
    if (!array) return;
    const full = api.modifierFull('array'); button('arrayAdd').disabled = !!full; button('arrayAdd').title = full || 'Another array on top of this one';
    for (const kind of strip.querySelectorAll('[data-kind]')) kind.setAttribute('aria-pressed', String(kind.dataset.kind === array.kind));
    const countName = array.kind === 'grid' ? 'Columns' : 'Count', count = strip.querySelector('[data-step="count"]'); count.querySelector('small').textContent = countName; count.querySelector('output').setAttribute('aria-label', countName); for (const control of count.querySelectorAll('button')) control.setAttribute('aria-label', `${control.dataset.draw.endsWith('Less') ? 'Less' : 'More'}: ${countName}`);
    const angle = ((array.angle || 0) % 360 + 360) % 360, straight = angle === 0 || angle === 180 ? 0 : angle === 90 || angle === 270 ? 90 : null;
    $('drawArrayDirection').hidden = array.kind !== 'row'; $('drawArrayAngle').hidden = array.kind !== 'row' || straight != null; $('drawArrayAngle').textContent = `Angled ${angle}°`;
    for (const choice of strip.querySelectorAll('[data-array-angle]')) choice.setAttribute('aria-pressed', String(+choice.dataset.arrayAngle === straight));
    for (const [key, { of, step, unit = '' }] of Object.entries(STEPS)) {
      const el = strip.querySelector(`[data-step="${key}"]`), value = array[key] ?? { rows: 1, spacing: 0, angle: 0, sweep: 360 }[key]; el.hidden = !!of && !of.includes(array.kind);
      el.querySelector('output').textContent = `${+value.toFixed(2)}${unit}`;
      const stays = by => changeArray(array, { [key]: value + by })[key] === value; button(`${key}Less`).disabled = stays(-step); button(`${key}More`).disabled = stays(step);
    }
  }
  function syncPulses() {
    const state = api.pulses(), pulses = pulsesOpen && state?.pulses && !state.pulses.off ? state.pulses : null;
    pulsesOpen = !!pulses; pulseStrip.hidden = !pulses; button('pulses').hidden = !state; button('pulses').disabled = !state; button('pulses').setAttribute('aria-expanded', String(pulsesOpen)); button('pulses').setAttribute('aria-pressed', String(!!state?.pulses && !state.pulses.off));
    if (!pulses) return;
    for (const [name, { key, step, unit }] of Object.entries(PULSE_STEPS)) {
      const el = pulseStrip.querySelector(`[data-step="${name}"]`), hidden = pulses.along ? key === 'grow' : key === 'length';
      el.hidden = hidden;
      if (hidden) continue;
      const value = pulses[key], shown = key === 'grow' || key === 'length' ? Math.round(value * 100) : value;
      el.querySelector('output').textContent = `${shown}${unit}`;
      const stays = by => changePulses(pulses, { [key]: value + by })[key] === value; button(`${name}Less`).disabled = stays(-step); button(`${name}More`).disabled = stays(step);
    }
    $('drawPulsesPlay').textContent = api.pulsePlaying() ? 'Stop' : 'Play';
  }
  for (const [key, { step }] of Object.entries(STEPS)) for (const [end, by] of [['Less', -step], ['More', step]]) listen(button(key + end), 'click', () => { list.close(false); api.setArray(array => ({ [key]: (array[key] ?? 0) + by })); });
  for (const [name, { key, step }] of Object.entries(PULSE_STEPS)) for (const [end, by] of [['Less', -step], ['More', step]]) listen(button(name + end), 'click', () => { list.close(false); api.setPulses(pulses => ({ [key]: pulses[key] + by })); });
  for (const kind of strip.querySelectorAll('[data-kind]')) listen(kind, 'click', () => { list.close(false); api.setArray({ kind: kind.dataset.kind }); });
  for (const choice of strip.querySelectorAll('[data-array-angle]')) listen(choice, 'click', () => { list.close(false); api.setArray({ angle: +choice.dataset.arrayAngle }); });
  /** one chip for each mirror and array of the shape, in their order, when there are several */
  let stackShown = 0;
  function syncModifierChips(kind) {
    const all = kind ? api.modifierStack(kind) : [], place = kind === 'array' ? strip : options, of = JSON.stringify(all); stackShown = all.length; modifierChips.hidden = all.length < 2;
    if (modifierChips.parentElement !== place) place.prepend(modifierChips); if (modifierChips.dataset.of === of) return; modifierChips.dataset.of = of;
    const focused = modifierChips.contains(document.activeElement);
    modifierChips.replaceChildren(...all.map(({ text, index, off, current }) => { const chip = document.createElement('button'); chip.type = 'button'; chip.dataset.modifier = index; chip.dataset.modifierKind = all[index].kind; chip.setAttribute('aria-pressed', String(current)); chip.textContent = text; if (off) { chip.disabled = true; chip.title = 'Hidden. Show it in Layers.'; } return chip; }));
    const chosen = modifierChips.querySelector('[aria-pressed="true"]'); if (focused) chosen?.focus({ preventScroll: true }); if (chosen) modifierChips.scrollLeft = Math.max(0, chosen.offsetLeft + chosen.offsetWidth - modifierChips.clientWidth);
  }
  listen(modifierChips, 'click', event => { const chip = event.target.closest('[data-modifier]'); if (!chip) return; list.close(false); const { modifierKind: kind } = chip.dataset; api.chooseModifier(kind, +chip.dataset.modifier); if (kind === 'mirror') openMirror('own'); else { mirrorOpen = false; arrayOpen = true; syncArray(); api.arrayView(); } });

  const actions = {
    icons: () => list.toggle(button('icons')), title: () => list.toggle(button('title')),
    previous: () => { const name = previousIcon(api.icons()); if (name != null) { visited.pop(); api.open(name); } }, next: () => { const name = list.neighbour(api.icons(), 1); if (name != null) goTo(name); }, undo: api.undo, redo: api.redo, layers: () => { layers.toggle(); button('layers').setAttribute('aria-expanded', String(layers.open)); }, group: api.group, corner: () => corners.show(corners.open === 'own' ? false : 'own'), corners: () => corners.show(corners.open ? false : 'icon'), full: () => choose('full'),
    object: () => api.tool('select'), edge: () => api.tool('edge'), anchor: () => api.tool('direct'), lines: () => { lines.on = !lines.on; useLines(); api.grid(); }, parallel: api.edges.parallel, square: api.edges.square, erase: () => api.tool('erase'),
    mirrorCut: () => api.setMirrorCut(button('mirrorCut').getAttribute('aria-pressed') !== 'true'), mirrorDetach: () => api.detach(), mirrorDone: () => openMirror(false), mirrorAdd: () => { api.addModifier('mirror'); openMirror('own'); }, mirrorRemove: () => { api.removeMirror(); openMirror(api.modifierStack('mirror').some(({ kind }) => kind === 'mirror') && 'own'); }, mirrorMerge: () => api.mergeAtMirror(button('mirrorMerge').getAttribute('aria-pressed') !== 'true', mirrorOpen), mirrorStraight: () => { api.straightenMirror(mirrorOpen); api.arrayView(); }, mirrorFlatten: () => { if (mirrorOpen === 'icon') api.flattenMirror(); else api.flatten(); openMirror(false); }, flatten: api.flatten,
    newGroup: api.newGroup, area: () => api.area(), view: () => { viewOpen = !viewOpen; store('gw-draw-view', viewOpen); layout.sync(); }, startPaste: api.startPaste, startOriginal: api.startOriginal, startLater: api.startLater,
    paint: api.paint, original: api.original, paste: paste.toggle, guides: api.guides, fit: api.fit,
    array: () => { if (arrayOpen) { closeArray(); return; } closeCorners(); arrayOpen = true; mirrorOpen = colorOpen = pulsesOpen = false; if (!api.array()?.array || api.array()?.array?.kind === 'mirror') api.startArray(); else if (api.array().array.off) api.setArray({}); else api.arrayView(); syncArray(); }, arrayAdd: () => { api.addModifier('array'); arrayOpen = true; syncArray(); api.arrayView(); }, arrayOff: () => { closeArray(); api.setArray(null); }, arrayDone: () => closeArray(),
    pulses: () => { if (pulsesOpen) { closePulses(); return; } closeCorners(); pulsesOpen = true; arrayOpen = mirrorOpen = colorOpen = alignOpen = false; const state = api.pulses(); if (!state?.pulses || state.pulses.off || !state.animated || state.line && !state.pulses.along) api.setPulses({}); else api.arrayView(); syncArray(); }, pulsesOff: () => { closePulses(); api.setPulses(null); }, pulsesDone: () => closePulses(), pulsesPlay: () => { api.pulsePlay(); syncPulses(); },
    color: () => { colorOpen = !colorOpen; if (colorOpen) { colorSelection = ''; arrayOpen = mirrorOpen = alignOpen = pulsesOpen = false; closeCorners(); } syncArray(); api.arrayView(); }, colorDone: () => { colorOpen = false; syncArray(); api.arrayView(); },
    delete: api.remove, align: () => { alignOpen = !alignOpen; if (alignOpen) { arrayOpen = mirrorOpen = colorOpen = pulsesOpen = false; closeCorners(); } syncArray(); api.arrayView(); }, alignDone: () => { alignOpen = false; syncArray(); api.arrayView(); },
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
  // Snap: a tap switches it, holding changes the step. Mirror: a tap mirrors the icon and opens its strip, holding only opens it.
  const changeSnap = change => { Object.assign(snap, change); useSnap(); api.grid(); };
  tapOrHold('snap', () => changeSnap({ on: !snap.on }), () => changeSnap({ on: true, step: nextSnapStep(snap.step) }));
  tapOrHold('mirror', tapMirror, () => openMirror(ownMirror()));
  tapOrHold('draw', () => { closeShapes(false); if (api.drafting()) api.finish(); else setShape('pen'); }, openShapes);
  for (const kind of SHAPES.slice(1)) listen(button(`shape-${kind}`), 'click', () => setShape(currentShape() === kind ? 'pen' : kind));

  listen(button('nudge'), 'click', () => { nudge = NUDGES[(NUDGES.indexOf(nudge) + 1) % NUDGES.length]; store('gw-draw-nudge', nudge); layout.sync(); });

  const tenths = () => snap.on && snap.step === TENTH;
  const pointBar = createPointBar({ root, listen, api: { ...api.points, tenths, setTenths(on) { if (on === tenths()) return; if (on) { changeSnap({ before: { step: snap.step, on: snap.on }, step: TENTH, on: true }); api.points.round(); } else changeSnap(snap.before); } } });
  /** shows which button a tap with two or three fingers stood for */
  function flash(action) { const el = button(action); el.removeAttribute('data-flash'); void el.offsetWidth; el.setAttribute('data-flash', ''); }
  for (const action of ['undo', 'redo']) listen(button(action), 'animationend', () => button(action).removeAttribute('data-flash'));

  listen($('drawLayoutBtn'), 'click', () => choose('draw'));
  for (const query of [fits, coarse]) listen(query, 'change', update);

  const layout = {
    get on() { return on; }, get nudge() { return nudge; }, /** a list or menu is over the canvas */ get covered() { return list.open || !shapes.hidden; }, get shape() { return currentShape(); }, get arrayOpen() { return on && arrayOpen; }, get pulsesOpen() { return on && pulsesOpen; }, get mirrorOpen() { return on && mirrorOpen; }, get cornersOpen() { return on && corners.open; }, array: syncArray, pulses: syncPulses, get pasting() { return paste.on; }, key: paste.key,
    update, closeList: () => list.close(false), listChanged: list.changed, point: pointBar.show, flash,
    openModifier(kind, scope) {
      if (kind === 'mirror') openMirror(scope);
      else if (kind === 'pulses') { closeCorners(); pulsesOpen = true; arrayOpen = mirrorOpen = colorOpen = false; const state = api.pulses(); if (state?.line && state.pulses && !state.pulses.along && !state.pulses.off) api.setPulses({}); }
      else { closeCorners(); arrayOpen = true; mirrorOpen = colorOpen = pulsesOpen = false; }
      syncArray(); api.arrayView();
    },
    /** the state of every control, from the editor's */
    sync() {
      if (!on || !S.glyph) return;
      const icons = api.icons(), at = icons.findIndex(icon => icon.name === S.glyph.name), press = (action, value) => button(action).setAttribute('aria-pressed', String(!!value));
      syncShapes(); syncStart();
      const done = icons.filter(icon => icon.drawn).length, togo = icons.length - done;
      $('drawName').textContent = S.glyph.name; $('drawCount').textContent = !icons.length ? '' : togo ? `${done} done · ${togo} to go` : `All ${done} done`; $('drawQuarters').style.setProperty('--done', icons.length ? done / icons.length : 0);
      button('previous').disabled = previousIcon(icons) == null; button('next').disabled = list.neighbour(icons, 1) == null;
      button('undo').disabled = !api.canUndo(); button('redo').disabled = !api.canRedo();
      for (const [action, tool] of Object.entries(TOOLS)) if (action !== 'draw') press(action, S.tool === tool); for (const level of ['object', 'edge', 'anchor']) button(level).toggleAttribute('data-level', api.level() === level);
      button('draw').querySelector(':scope > span:last-child').textContent = api.drafting() ? 'Finish' : 'Draw';
      press('snap', S.snap); press('lines', S.lines); pointBar.again(); $('drawSnapStep').textContent = STEP_LABEL[snap.step]; $('drawNudgeStep').textContent = STEP_LABEL[nudge]; button('nudge').setAttribute('aria-label', `Nudge step, ${nudge}`);
      const mirror = api.mirrorState(ownMirror()), way = mirror?.sym.off ? null : mirror?.way || null; press('mirror', way); $('drawMirrorShown').textContent = [...(way || '…')].join(' ').toUpperCase(); press('guides', S.show.keylines);
      const behind = api.behind(); button('original').disabled = !behind; press('original', behind?.shown); button('original').querySelector('span').textContent = behind?.name || 'Original';
      const seen = { guides: S.show.keylines, original: behind?.shown, snap: S.snap, lines: S.lines }, names = Object.keys(seen).filter(name => seen[name]), view = button('view'); $('drawViewOptions').hidden = !viewOpen; $('drawView').toggleAttribute('data-open', viewOpen); view.setAttribute('aria-expanded', String(viewOpen));
      for (const part of view.children) part.hidden = viewOpen ? part.dataset.on !== 'fold' : part.dataset.on === 'fold' || (part.dataset.on === 'view' ? names.length > 0 : !seen[part.dataset.on]);
      view.setAttribute('aria-label', viewOpen ? 'Close the canvas options' : `Canvas options, ${names.length ? `on: ${names.join(', ')}` : 'nothing on'}`);
      const area = api.areaShape(); press('area', S.tool === 'area'); button('area').querySelector('span').textContent = area === 'lasso' ? 'Lasso' : 'Marquee'; button('area').dataset.shape = area;
      const picked = api.selection(); $('drawPaint').textContent = api.solid() ? 'Solid' : 'Outline'; button('paint').toggleAttribute('data-scoped', !!picked);
      const edges = api.edges.count(); $('drawSelection').hidden = !picked; $('drawSelection').toggleAttribute('data-edges', edges > 0); $('drawEdges').hidden = !edges; button('parallel').disabled = edges < 2;
      button('delete').querySelector('span').textContent = edges ? edges > 1 ? 'Delete edges' : 'Delete edge' : 'Delete'; $('drawEdgeNote').textContent = !edges ? '' : api.edges.note() || (edges > 1 ? 'The ringed edge stays. Drag an end to extend them.' : 'Drag an end to extend it, or tap a second edge.');
      // Filled artwork has no line. The slider keeps the pointer while it is dragged.
      $('drawSelection').querySelector('[data-slider="weight"]').hidden = picked?.weight == null; if (picked?.weight != null && !weight.sliding) weight.put(picked.weight, { from: picked.icon, least: Math.min(.25, picked.weight), most: 4, limit: 8 });
    },
    previews() {
      const show = mono => isSmall(S.glyph.name) ? inText(api.preview(16, mono)) : PREVIEW_SIZES.map(size => `<span>${api.preview(size, mono)}</span>`).join(''), tiles = show(); $('drawLight').innerHTML = tiles; $('drawDark').innerHTML = tiles;
      const mono = $('drawMono'); mono.hidden = !api.monochrome(); if (!mono.hidden) mono.innerHTML = `<small>One color</small>${show(true)}`;
    },
    /** the selection or the shapes changed */
    layers() { if (!on || !S.glyph) return; if (layersOf !== S.glyph.name) { layersOf = S.glyph.name; layers.reset(); paste.close(); } this.sync(); syncArray(); syncChip(); layers.render(); button('group').hidden = !api.canGroup(); button('flatten').hidden = !api.canFlatten(); button('flatten').title = api.flattenTitle();
      const { own, exceptions } = api.rounding.state(), corner = button('corner'), name = own?.corner ? 'Corner rounding' : 'Line end'; corner.hidden = !own?.corner && !own?.end; corner.setAttribute('aria-expanded', String(corners.open === 'own')); corner.querySelector('span').textContent = name; corner.toggleAttribute('data-own', !!(own?.corner?.own || own?.end?.own));
      $('drawExceptions').textContent = exceptions || ''; button('corners').setAttribute('aria-label', exceptions ? `Corners, ${exceptions} ${exceptions === 1 ? 'exception' : 'exceptions'}` : 'Corners');
    },
    view() { syncChip(); paste.draw(); button('fit').hidden = S.view.s === 26 && S.view.x === -1 && S.view.y === -1 && !S.view.r; },
    save(message) { $('drawSave').hidden = !message; $('drawSave').textContent = message || ''; },
  };
  return layout;
}
