/** The icon list of the draw layout: what it shows, and where Next and Previous go. The editor supplies the icons; see `api` in editor.js. */
const HOLD = 500; // as in draw-layout.js, which imports this file
export const FILTERS = ['todo', 'drawn', 'all'];
const inFilter = filter => icon => filter === 'all' || icon.drawn === (filter === 'drawn');

/** the filter in use: the remembered one while it has icons, otherwise what is still to draw, otherwise everything */
export const filterOf = (icons, remembered) => [remembered, 'todo'].find(filter => FILTERS.includes(filter) && icons.some(inFilter(filter))) || 'all';

/** the nearest icon in the filter; forward through the icons to draw it comes round to those passed over */
export function neighbour(icons, current, filter, by) {
  const at = icons.findIndex(icon => icon.name === current), wanted = icon => icon.name !== current && inFilter(filter)(icon);
  if (by < 0) return icons.slice(0, Math.max(at, 0)).findLast(wanted)?.name ?? null;
  return (icons.slice(at + 1).find(wanted) || (filter === 'todo' ? icons.slice(0, Math.max(at, 0)).find(wanted) : null))?.name ?? null;
}

/** the tag that says which medium an icon is for; an icon can have several */
const MEDIA = 'Media: ', mediaOf = icon => (icon.tags || []).filter(tag => tag.startsWith(MEDIA)).map(tag => tag.slice(MEDIA.length));
export const hasMedia = icons => icons.some(icon => mediaOf(icon).length);
/** the icons under headings; `details` is what a new icon under that heading gets */
export function sections(icons, by) {
  const found = new Map(), put = (title, icon, details) => { if (!found.has(title)) found.set(title, { title, icons: [], details }); found.get(title).icons.push(icon); };
  if (by !== 'media') { for (const icon of icons) put(icon.group || 'Ungrouped', icon, icon.group ? { group: icon.group } : {}); return [...found.values()]; }
  const every = [];
  for (const icon of icons) { const media = mediaOf(icon); if (!media.length) every.push(icon); for (const medium of media) put(medium, icon, { ...(icon.group ? { group: icon.group } : {}), tags: [MEDIA + medium] }); }
  const named = [...found.values()].sort((a, b) => a.title.localeCompare(b.title)); return every.length ? [...named, { title: 'Used with any medium', icons: every, details: {} }] : named;
}

export function createDrawList({ root, listen, api, open, hold }) {
  const $ = id => root.querySelector(`#${id}`), sheet = $('drawList'), tiles = $('drawTiles'), search = $('drawSearch');
  let remembered = null, opener = null, by = null, holding = null, held = false; const folded = new Set(); try { remembered = localStorage.getItem('gw-draw-filter'); by = localStorage.getItem('gw-draw-arrange'); } catch {}
  const paint = button => { button.querySelector('.draw-picture').innerHTML = api.picture(button.dataset.icon); };
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) { observer.unobserve(entry.target); paint(entry.target); }
  }, { root: tiles, rootMargin: '120px 0px' }) : null;

  function tile(icon, current) {
    const button = document.createElement('button'), picture = document.createElement('i'), name = document.createElement('span');
    button.type = 'button'; button.dataset.icon = name.textContent = icon.name; picture.className = 'draw-picture';
    button.append(picture, name);
    if (!icon.drawn) {
      button.className = 'todo'; button.setAttribute('aria-label', `${icon.name}, to draw`);
      if (!icon.original) { const note = document.createElement('small'); note.textContent = 'No original'; picture.append(note); }
    }
    if (icon.name === current) button.setAttribute('aria-current', 'true');
    return button;
  }
  function heading({ title, icons, details }) {
    const row = document.createElement('div'), fold = document.createElement('button'), count = document.createElement('small'), add = document.createElement('button');
    row.className = 'draw-heading'; fold.type = add.type = 'button'; fold.dataset.fold = fold.textContent = title; fold.setAttribute('aria-expanded', String(!folded.has(title))); count.textContent = icons.length; fold.append(count);
    add.textContent = '+'; add.setAttribute('aria-label', `New icon in ${title}`); add.onclick = () => api.newIcon(details); row.append(fold, add); return row;
  }
  function render(keep = false) {
    const icons = api.icons(), query = search.value.trim().toLowerCase(), filter = query ? 'all' : filterOf(icons, remembered), drawn = icons.filter(icon => icon.drawn).length;
    const shown = icons.filter(icon => query ? api.matches(icon.name, query) : inFilter(filter)(icon)), current = api.current();
    for (const button of sheet.querySelectorAll('[data-filter]')) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
      button.disabled = !icons.some(inFilter(button.dataset.filter));
    }
    $('drawProgress').textContent = `${drawn} of ${icons.length} drawn`;
    const arrange = hasMedia(icons) && by === 'media' ? 'media' : 'function', top = tiles.scrollTop; $('drawArrange').hidden = !hasMedia(icons);
    for (const button of $('drawArrange').querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.arrange === arrange));
    observer?.disconnect(); tiles.replaceChildren(...sections(shown, arrange).flatMap(section => [heading(section), ...(folded.has(section.title) && !query ? [] : section.icons.map(icon => tile(icon, current)))]));
    if (!shown.length) { const empty = document.createElement('p'); empty.textContent = `No icon matches “${search.value.trim()}”.`; tiles.append(empty); }
    tiles.scrollTop = keep === true ? top : 0;
    for (const button of tiles.querySelectorAll('button[data-icon]')) if (!button.querySelector('small')) { if (observer) observer.observe(button); else paint(button); }
  }
  function close(refocus = true) {
    if (sheet.hidden) return;
    sheet.hidden = $('drawScrim').hidden = true; observer?.disconnect(); tiles.replaceChildren(); search.value = '';
    if (refocus) opener?.focus({ preventScroll: true });
  }
  function show(from) {
    opener = from; sheet.hidden = $('drawScrim').hidden = false; render();
    tiles.querySelector('[aria-current]')?.scrollIntoView({ block: 'center' });
    sheet.focus({ preventScroll: true }); // not the search field: that would bring up the keyboard
  }

  listen(search, 'input', () => render());
  for (const button of $('drawArrange').querySelectorAll('button')) listen(button, 'click', () => { by = button.dataset.arrange; try { localStorage.setItem('gw-draw-arrange', by); } catch {} render(); });
  for (const button of sheet.querySelectorAll('[data-filter]')) listen(button, 'click', () => {
    remembered = button.dataset.filter; try { localStorage.setItem('gw-draw-filter', remembered); } catch {}
    search.value = ''; render();
  });
  // Holding an icon, or a right click, opens what can be done with it. Scrolling cancels the hold.
  const rest = () => { clearTimeout(holding?.timer); holding = null; };
  listen(tiles, 'pointerdown', event => {
    rest(); held = false; const button = event.target.closest('button[data-icon]'); if (!button || event.button) return;
    holding = { x: event.clientX, y: event.clientY, timer: setTimeout(() => { held = true; const { x, y } = holding; holding = null; hold(button.dataset.icon, x, y, button); }, HOLD) };
  });
  listen(tiles, 'pointermove', event => { if (holding && Math.hypot(event.clientX - holding.x, event.clientY - holding.y) > 10) rest(); });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave', 'scroll']) listen(tiles, type, rest);
  listen(tiles, 'contextmenu', event => { const button = event.target.closest('button[data-icon]'); if (!button) return; event.preventDefault(); if (held) return; rest(); hold(button.dataset.icon, event.clientX, event.clientY, button); });
  listen(tiles, 'click', event => {
    const fold = event.target.closest('[data-fold]')?.dataset.fold; if (fold != null) { if (!folded.delete(fold)) folded.add(fold); render(true); [...tiles.querySelectorAll('[data-fold]')].find(button => button.dataset.fold === fold)?.focus({ preventScroll: true }); return; }
    if (held) { held = false; return; } const button = event.target.closest('button[data-icon]'); if (button) { const name = button.dataset.icon; close(); open(name); } });
  // While the list is open the canvas shortcuts do nothing, and moving on to a control behind it closes it.
  listen(document, 'keydown', event => { if (sheet.hidden) return; event.stopPropagation(); if (event.key === 'Escape') { event.preventDefault(); close(); } }, { capture: true });
  listen(document, 'focusin', event => { if (!sheet.hidden && !sheet.contains(event.target) && !event.target.closest('.draw-top, #iconSheet')) close(false); });
  // Ending the touch here keeps it from also pressing what is under the scrim.
  listen($('drawScrim'), 'touchend', event => { event.preventDefault(); close(); }, { passive: false });
  listen($('drawScrim'), 'click', () => close());

  return {
    close, get open() { return !sheet.hidden; },
    /** the library changed while the list is open */
    changed() { if (!sheet.hidden) render(true); },
    toggle(from) { if (sheet.hidden) show(from); else close(); },
    neighbour: (icons, by) => neighbour(icons, api.current(), filterOf(icons, remembered), by),
  };
}
