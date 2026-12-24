/** The Paste view of the iPad draw layout: a picture is moved, sized and cropped over the dimmed icon while the pixel
    view shows it as real pixels, then placed behind the icon. Nothing changes in the icon before Place. */
import { inkPNG, isSVGText, openPicture, readPicture } from './pasted-picture.js';
import { clearest, createSampler, fitPicture, inkBounds, pixels, shown } from './pixel-view.js';

const SIZES = [16, 20, 24, 32], UNITS = 24, FINE = 1 / 64, LEAST = .5, TARGET = 22, PICTURE = '#2bb7cc';
const round = value => Math.round(value / FINE) * FINE;

export function createPasteView({ root, listen, api }) {
  const $ = id => root.querySelector(`#${id}`), button = action => root.querySelector(`[data-paste="${action}"]`);
  const art = $('pasteArt'), frame = $('pasteFrame'), loupe = $('pasteLoupe'), box = $('pasteBox'), file = $('pasteFile');
  let on = false, picture = null, place = null, mode = 'move', size = 24, saved = null, turn = 0, touches = new Map(), drag = null;

  function show(state) {
    on = state; root.toggleAttribute('data-paste', state); $('pasteBar').hidden = $('pastePixels').hidden = art.toggleAttribute('hidden', !state);
    for (const el of root.querySelectorAll('.draw-rail button:not([data-draw="paste"]), .draw-dock, .app')) el.inert = state;
    root.querySelector('[data-draw="paste"]').setAttribute('aria-pressed', String(state)); touches.clear(); drag = null; if (state) sync(); else $('pasteEmpty').hidden = true;
  }
  function close() { turn++; if (!on) return; picture = place = saved = null; show(false); }
  /** what each control shows; the empty view offers a place to paste and a file */
  function sync() {
    const empty = !picture; $('pasteEmpty').hidden = !empty; $('pastePixels').hidden = empty; $('pasteModes').hidden = empty; button('place').hidden = empty;
    if (empty) { $('pastePicture').replaceChildren(); frame.replaceChildren(); return; }
    for (const key of ['move', 'crop']) button(key).setAttribute('aria-pressed', String(mode === key));
    for (const el of root.querySelectorAll('[data-pixels]')) el.setAttribute('aria-pressed', String(+el.dataset.pixels === size));
    button('editable').hidden = !picture.shapes; button('remove').hidden = !saved; $('pasteCredit').hidden = !picture.credit; $('pasteCredit').textContent = picture.credit;
    draw();
  }
  function draw() {
    if (!picture) return;
    art.setAttribute('viewBox', root.querySelector('#canvas').getAttribute('viewBox'));
    const { x, y, width, height } = place, s = shown(place), window = $('pastePicture').firstElementChild, image = window.firstElementChild, unit = UNITS / size;
    for (const [key, value] of Object.entries({ x, y, width, height })) image.setAttribute(key, value);
    for (const [key, value] of Object.entries({ ...s, viewBox: `${s.x} ${s.y} ${s.width} ${s.height}` })) window.setAttribute(key, value);
    const px = 1 / (art.getScreenCTM()?.a || 1), handles = mode === 'crop' ? [['l', s.x, s.y + s.height / 2], ['r', s.x + s.width, s.y + s.height / 2], ['t', s.x + s.width / 2, s.y], ['b', s.x + s.width / 2, s.y + s.height]] : [];
    frame.innerHTML = `<rect x="${s.x}" y="${s.y}" width="${s.width}" height="${s.height}" fill="none" stroke="var(--accent)" stroke-width="${1.5 * px}" ${mode === 'crop' ? '' : `stroke-dasharray="${4 * px}"`}/>${handles.map(([key, cx, cy]) => `<circle data-crop="${key}" cx="${cx}" cy="${cy}" r="${8 * px}" fill="var(--bg)" stroke="var(--accent)" stroke-width="${2 * px}"/>`).join('')}`;
    const view = pixels(picture.sampler, place, size), data = new ImageData(size, size); if (loupe.width !== size) loupe.width = loupe.height = size;
    for (let i = 0; i < view.length; i++) { data.data[4 * i] = data.data[4 * i + 1] = data.data[4 * i + 2] = Math.round(255 * (1 - view[i])); data.data[4 * i + 3] = 255; }
    loupe.getContext('2d').putImageData(data, 0, 0);
    const n = value => (value / unit).toFixed(2); $('pasteAt').textContent = `x ${n(s.x)}  y ${n(s.y)}  ·  ${n(s.width)} × ${n(s.height)} px`;
  }
  const move = change => { place = { ...place, ...change }; draw(); };
  /** sizes the picture around a point that stays where it is */
  function scale(by, at) {
    const s = shown(place), longest = Math.max(s.width, s.height), f = Math.max(1, Math.min(96, longest * by)) / longest, { x, y } = at || { x: s.x + s.width / 2, y: s.y + s.height / 2 };
    move({ x: x + (place.x - x) * f, y: y + (place.y - y) * f, width: place.width * f, height: place.height * f });
  }
  const sharpen = () => move(clearest(picture.sampler, place, size));

  function start(next, at) {
    picture = { ...next, sampler: createSampler(next) }; mode = 'move'; place = at || fitPicture(next, inkBounds(next)); if (!at) place = { ...place, ...clearest(picture.sampler, place, size) };
    const [window, image] = ['svg', 'image'].map(name => document.createElementNS('http://www.w3.org/2000/svg', name)); window.setAttribute('preserveAspectRatio', 'none'); window.append(image); image.setAttribute('preserveAspectRatio', 'none'); image.setAttribute('href', inkPNG(next, PICTURE)); $('pastePicture').replaceChildren(window); sync();
  }
  /** loads one source; a later choice, or closing the view, wins over one that is still loading */
  async function load(source) {
    if (!on) { api.ready(); saved = api.picture(); show(true); }
    const mine = ++turn;
    try { const next = await readPicture(source, api.paper); if (mine === turn) start(next); } catch (error) { if (mine === turn) api.notice(error.message); }
  }
  /** an SVG as text or as a file, then any picture */
  function sourceIn(data) {
    const files = [...(data?.files || [])], text = data?.getData('text/plain') || '';
    return files.find(item => /svg/.test(item.type)) || (isSVGText(text) ? text : null) || files.find(item => /^image\//.test(item.type)) || null;
  }
  async function clipboard() {
    if (!globalThis.isSecureContext || !navigator.clipboard?.read) return null;
    try {
      for (const item of await navigator.clipboard.read()) {
        const type = item.types.find(name => name === 'image/svg+xml'); if (type) return await item.getType(type);
        if (item.types.includes('text/plain')) { const text = await (await item.getType('text/plain')).text(); if (isSVGText(text)) return text; }
        const image = item.types.find(name => /^image\/(png|jpeg|webp)$/.test(name)); if (image) return await item.getType(image);
      }
    } catch { /* not allowed, or nothing to read: the view offers the other ways */ }
    return null;
  }
  async function open() {
    api.ready(); saved = api.picture(); show(true); const mine = ++turn;
    if (saved) { try { const { x, y, width, height, crop } = saved, next = await openPicture(saved); if (mine === turn) start(next, { x, y, width, height, crop: { ...(crop || { l: 0, t: 0, r: 0, b: 0 }) } }); } catch { if (mine === turn) api.notice('The saved picture could not be opened.'); } return; }
    const source = await clipboard(); if (source && mine === turn && on) load(source);
  }
  function placed() {
    const { x, y, width, height, crop } = place, n = value => +value.toFixed(5);
    return { ...(saved || {}), name: picture.name, src: picture.src, x: n(x), y: n(y), width: n(width), height: n(height), opacity: saved?.opacity ?? 1, visible: true, locked: true, includeInExport: saved?.includeInExport ?? false, crop: { l: n(crop.l), t: n(crop.t), r: n(crop.r), b: n(crop.b) }, shapes: picture.shapes || undefined, credit: picture.credit || undefined };
  }
  const finish = run => { const reference = JSON.parse(JSON.stringify(placed())); close(); run(reference); }, nudge = (x, y) => move({ x: place.x + x * UNITS / size / 8, y: place.y + y * UNITS / size / 8 });
  const actions = {
    move: () => { mode = 'move'; sync(); }, crop: () => { mode = 'crop'; sync(); }, cancel: close, place: () => finish(api.place), editable: () => finish(api.editable), remove: () => { close(); api.remove(); },
    left: () => nudge(-1, 0), right: () => nudge(1, 0), up: () => nudge(0, -1), down: () => nudge(0, 1), clearest: sharpen,
    smaller: () => scale(1 - UNITS / size / 4 / Math.max(shown(place).width, shown(place).height)), larger: () => scale(1 + UNITS / size / 4 / Math.max(shown(place).width, shown(place).height)),
    fit: () => { place = fitPicture({ width: place.width, height: place.height }, place.crop); sharpen(); }, choose: () => file.click(), another: () => { turn++; picture = place = null; sync(); },
  };
  for (const [action, run] of Object.entries(actions)) listen(button(action), 'click', run);
  for (const el of root.querySelectorAll('[data-pixels]')) listen(el, 'click', () => { size = SIZES.includes(+el.dataset.pixels) ? +el.dataset.pixels : 24; sync(); });
  listen(file, 'change', () => { const chosen = file.files[0]; file.value = ''; if (chosen) load(chosen); });
  listen(document, 'paste', event => {
    const field = event.target?.closest?.('input, textarea, [contenteditable="true"]'); if (!api.on() || field && field !== box || document.querySelector('dialog[open]')) return;
    const source = sourceIn(event.clipboardData); if (field) event.preventDefault();
    if (source) { event.preventDefault(); box.blur(); load(source); } else if (on) api.notice('There is no picture to paste. Copy an image or an SVG first.');
  });
  listen(box, 'input', () => box.replaceChildren());

  // One finger or the Pencil moves the picture or a crop edge; two fingers size it.
  const at = event => { const m = art.getScreenCTM().inverse(), p = new DOMPoint(event.clientX, event.clientY).matrixTransform(m); return { x: p.x, y: p.y }; };
  listen(art, 'pointerdown', event => {
    if (!picture || event.button > 0 || touches.size > 1) return; event.preventDefault(); try { art.setPointerCapture(event.pointerId); } catch {}
    const p = at(event); touches.set(event.pointerId, p); if (touches.size === 2) { drag = null; return; }
    const s = shown(place), reach = TARGET / art.getScreenCTM().a, edges = mode === 'crop' ? [['l', s.x, s.y + s.height / 2], ['r', s.x + s.width, s.y + s.height / 2], ['t', s.x + s.width / 2, s.y], ['b', s.x + s.width / 2, s.y + s.height]].map(([key, x, y]) => [key, Math.hypot(x - p.x, y - p.y)]).filter(([, far]) => far <= reach).sort((a, b) => a[1] - b[1]) : [];
    drag = { from: p, place, edge: edges[0]?.[0] ?? null };
  });
  listen(art, 'pointermove', event => {
    if (!touches.has(event.pointerId)) return; const p = at(event);
    if (touches.size === 2) {
      const [a, b] = [...touches.values()], was = Math.hypot(a.x - b.x, a.y - b.y), middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; touches.set(event.pointerId, p); const [c, d] = [...touches.values()], now = Math.hypot(c.x - d.x, c.y - d.y);
      if (was > .5 && now > .5) { place = { ...place, x: place.x + (c.x + d.x) / 2 - middle.x, y: place.y + (c.y + d.y) / 2 - middle.y }; scale(now / was, { x: (c.x + d.x) / 2, y: (c.y + d.y) / 2 }); } return;
    }
    touches.set(event.pointerId, p); if (!drag) return; const dx = p.x - drag.from.x, dy = p.y - drag.from.y;
    if (!drag.edge) { move({ x: round(drag.place.x + dx), y: round(drag.place.y + dy) }); return; }
    const { crop, width, height } = drag.place, across = drag.edge === 'l' || drag.edge === 'r', other = { l: 'r', r: 'l', t: 'b', b: 't' }[drag.edge], by = { l: dx, r: -dx, t: dy, b: -dy }[drag.edge] / (across ? width : height);
    move({ crop: { ...crop, [drag.edge]: Math.max(0, Math.min(1 - crop[other] - LEAST / (across ? width : height), crop[drag.edge] + by)) } });
  });
  for (const type of ['pointerup', 'pointercancel']) listen(art, type, event => { if (!touches.delete(event.pointerId)) return; if (type === 'pointercancel' && drag) { place = drag.place; draw(); } drag = null; });

  return { get on() { return on; }, open, close, toggle: () => on ? close() : open(), draw: () => { if (on) draw(); },
    /** keys while the view is open: Escape leaves, arrows nudge; nothing reaches the icon */
    key(event) { const way = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[event.key]; if (event.key === 'Escape') { event.preventDefault(); close(); } else if (way && picture) { event.preventDefault(); actions[way](); } } };
}
