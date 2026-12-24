/** The icon list of the draw layout: what it shows, and where Next and Previous go. The editor supplies the icons; see `api` in editor.js. */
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

export function createDrawList({ root, listen, api, open }) {
  const $ = id => root.querySelector(`#${id}`), sheet = $('drawList'), tiles = $('drawTiles'), search = $('drawSearch');
  let remembered = null, opener = null; try { remembered = localStorage.getItem('gw-draw-filter'); } catch {}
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
  function render() {
    const icons = api.icons(), query = search.value.trim().toLowerCase(), filter = query ? 'all' : filterOf(icons, remembered), drawn = icons.filter(icon => icon.drawn).length;
    const shown = icons.filter(icon => query ? api.matches(icon.name, query) : inFilter(filter)(icon)), current = api.current();
    for (const button of sheet.querySelectorAll('[data-filter]')) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
      button.disabled = !icons.some(inFilter(button.dataset.filter));
    }
    $('drawProgress').textContent = `${drawn} of ${icons.length} drawn`;
    observer?.disconnect(); tiles.replaceChildren(...shown.map(icon => tile(icon, current)));
    if (!shown.length) { const empty = document.createElement('p'); empty.textContent = `No icon matches “${search.value.trim()}”.`; tiles.append(empty); }
    tiles.scrollTop = 0;
    for (const button of tiles.querySelectorAll('button')) if (!button.querySelector('small')) { if (observer) observer.observe(button); else paint(button); }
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

  listen(search, 'input', render);
  for (const button of sheet.querySelectorAll('[data-filter]')) listen(button, 'click', () => {
    remembered = button.dataset.filter; try { localStorage.setItem('gw-draw-filter', remembered); } catch {}
    search.value = ''; render();
  });
  listen(tiles, 'click', event => { const button = event.target.closest('button'); if (button) { const name = button.dataset.icon; close(); open(name); } });
  // While the list is open the canvas shortcuts do nothing, and moving on to a control behind it closes it.
  listen(document, 'keydown', event => { if (sheet.hidden) return; event.stopPropagation(); if (event.key === 'Escape') { event.preventDefault(); close(); } }, { capture: true });
  listen(document, 'focusin', event => { if (!sheet.hidden && !sheet.contains(event.target) && !event.target.closest('.draw-top')) close(false); });
  // Ending the touch here keeps it from also pressing what is under the scrim.
  listen($('drawScrim'), 'touchend', event => { event.preventDefault(); close(); }, { passive: false });
  listen($('drawScrim'), 'click', () => close());

  return {
    close,
    toggle(from) { if (sheet.hidden) show(from); else close(); },
    neighbour: (icons, by) => neighbour(icons, api.current(), filterOf(icons, remembered), by),
  };
}
