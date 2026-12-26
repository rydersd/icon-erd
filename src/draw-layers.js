/** The Layers panel of the draw layout. It lists what layerRows() finds, topmost first; the editor supplies the actions, see `api` in editor.js. */
import { OPERATIONS } from './boolean-ops.js';
import { bodyOf } from './modifier-stack.js';

const LABEL = { base: 'Base', join: 'Join', cut: 'Cut', intersect: 'Intersect', exclude: 'Exclude' };
const ICON = {
  base: '<rect x="4" y="4" width="12" height="12" rx="2"/>',
  join: '<path d="M4 4h11v5h5v11H9v-5H4z"/>',
  cut: '<path d="M15 9V4H4v11h5"/><path d="M9 9h11v11H9z" stroke-dasharray="2 3"/>',
  intersect: '<path d="M4 4h11v11H4zM9 9h11v11H9z" stroke-dasharray="2 3"/><path d="M9 9h6v6H9z" fill="currentColor"/>',
  exclude: '<path d="M4 4h11v5h-6v6H4z" fill="currentColor"/><path d="M15 9h5v11H9v-5h6z" fill="currentColor"/>',
  open: '<path d="M9 6l6 6-6 6"/>',
  shown: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  hidden: '<path d="M3 13c2.500 2.700 5.500 4 9 4s6.500-1.300 9-4M12 17v3M6 15.500l-2 2.500M18 15.500l2 2.500"/>',
  more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>',
  grip: '<path d="M7 8h10M7 12h10M7 16h10"/>',
  duplicate: '<rect x="4" y="4" width="11" height="11" rx="2"/><path d="M18.500 8.500a1.500 1.500 0 0 1 1.500 1.500v8a2 2 0 0 1-2 2h-8a1.500 1.500 0 0 1-1.500-1.500"/>',
  small: '<rect x="4" y="4" width="16" height="16" rx="2" stroke-dasharray="2 3"/><rect x="4" y="13" width="7" height="7" rx="1.5"/>',
  flatten: '<path d="M5 7h14M5 12h14M5 17h14"/><path d="M8 4v16M16 4v16"/>',
  delete: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  mirror: '<path d="M12 3v18M9 6l-4 6 4 6M15 6l4 6-4 6"/>',
  array: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  pulses: '<circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="3"/><circle cx="20" cy="12" r="2"/>',
};
const ACTIONS = [0, 152, 152, 228, 248]; // px for that many buttons, the least as in the stylesheet
const svg = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`;

export function createDrawLayers({ root, listen, api }) {
  const $ = id => root.querySelector(`#${id}`), panel = $('drawLayers'), list = $('drawRows'), closed = new WeakSet(), closedGroups = new Set(), openModifiers = new WeakSet(), openModifierGroups = new Set();
  let several = false, more = null, shown = new Map(), dragging = null, focus = null, naming = null, reviewing = false; // naming: { key, row, input, pressed }
  let slide = null, opened = null, swallow = false, stale = false, modifierDrag = null;
  const identity = row => row.id || row.node, isOpen = row => !(row.id ? closedGroups.has(row.id) : closed.has(row.node));
  const modifierOpen = row => row.id ? openModifierGroups.has(row.id) : openModifiers.has(bodyOf(row.node));
  const modifierKey = (row, modifier) => `modifier:${row.id || `${row.l}:${row.p.join('.')}`}:${modifier.kind}:${modifier.index ?? ''}`;

  function make(name, label, content, attributes = {}) {
    const button = document.createElement('button'); button.type = 'button'; button.dataset.layer = name; button.setAttribute('aria-label', label); button.innerHTML = content;
    for (const [key, value] of Object.entries(attributes)) button.setAttribute(key, value);
    return button;
  }
  function element(row, depth, siblings) {
    const el = document.createElement('div'); el.className = 'draw-row'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', row.name); el.style.setProperty('--depth', depth);
    el.toggleAttribute('data-hidden', row.hidden); el.toggleAttribute('data-selected', api.isSelected(row));
    if (row.rows) el.append(make('open', `${isOpen(row) ? 'Close' : 'Open'} ${row.name}`, svg('open'), { 'aria-expanded': isOpen(row) }));
    const main = make('select', `Select ${row.name}`, `<i class="draw-thumb">${api.rowPicture(row)}</i>`, { 'aria-pressed': api.isSelected(row) }), name = make('rename', several ? `Select ${row.name} by name` : `Rename ${row.name}`, '<span></span>');
    name.lastElementChild.textContent = row.name;
    if (row.rows) { const note = document.createElement('small'); note.textContent = row.boolean ? 'Boolean on' : !row.rows.length ? 'Empty: drag layers here' : `${row.rows.length} ${row.rows.length === 1 ? 'shape' : 'shapes'}`; name.lastElementChild.append(note); }
    const hidden = api.hiddenNote(row); if (hidden) { const note = document.createElement('small'); note.textContent = hidden; name.lastElementChild.append(note); }
    el.append(main, name);
    if (row.operation) el.append(make('operation', `${row.name}: ${LABEL[row.operation]}`, `${svg(row.operation)}<span>${LABEL[row.operation]}</span>`, row.operation === 'base' ? { disabled: '' } : {}));
    el.append(make('visible', `${row.hidden ? 'Show' : 'Hide'} ${row.name}`, svg(row.hidden ? 'hidden' : 'shown')));
    if (row.rows && api.canChange(row)) el.append(make('more', `More for ${row.name}`, svg('more'), { 'aria-expanded': more === identity(row) }));
    if (siblings.length > 1 || row.list) el.append(make('grip', `Move ${row.name}`, svg('grip')));
    return el;
  }
  function options(row, depth) {
    const el = document.createElement('div'); el.className = 'draw-more'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', `Options for ${row.name}`); el.style.setProperty('--depth', depth);
    const boolean = make('boolean', 'Boolean', '<span>Boolean</span><i></i>', { role: 'switch', 'aria-checked': row.boolean }), ungroup = make('ungroup', 'Ungroup', '<span>Ungroup</span>');
    if (row.rows.length) el.append(boolean); el.append(ungroup); if (api.canFlattenRow(row)) el.append(make('flatten', 'Flatten', '<span>Flatten</span>')); return el;
  }
  function modifierSummary(row, depth, modifiers) {
    const el = document.createElement('button'); el.type = 'button'; el.className = 'draw-modifiers'; el.dataset.layer = 'modifiers'; el.style.setProperty('--depth', depth); el.setAttribute('aria-label', `Modifiers of ${row.name}`); el.setAttribute('aria-expanded', String(modifierOpen(row))); el.toggleAttribute('data-off', !modifiers.some(modifier => !modifier.off));
    el.innerHTML = `${svg('open')}<span>${modifiers[0].icon ? 'Whole icon: ' : ''}${modifiers.map(modifier => modifier.kind === 'mirror' ? 'Mirror' : modifier.kind === 'pulses' ? 'Pulses' : 'Array').join(', ')}</span>`;
    return el;
  }
  /** what a modifier is called: by what it does when the shape has more of the kind */
  const modifierTitle = modifier => modifier.several ? api.modifierText(modifier) : { mirror: 'Mirror', pulses: 'Pulses', array: 'Array' }[modifier.kind];
  function modifierLine(row, depth, modifier) {
    const name = modifier.icon ? 'whole icon' : row.name, title = modifierTitle(modifier), el = document.createElement('div'); el.className = 'draw-modifier'; el.style.setProperty('--depth', depth); el.setAttribute('role', 'group'); el.setAttribute('aria-label', `${title} of ${name}`); el.toggleAttribute('data-off', modifier.off);
    const main = make('modifier', `${title} of ${name}`, `${svg(modifier.kind)}<span>${title}${modifier.several ? '' : `<small>${api.modifierNote(modifier)}</small>`}</span>`), visible = make('modifierVisible', `${modifier.off ? 'Show' : 'Hide'} ${title} of ${name}`, svg(modifier.off ? 'hidden' : 'shown'));
    el.append(main, visible); if (modifier.index != null) el.append(make('modifierGrip', `Move ${title} of ${name}`, svg('grip'))); return el;
  }
  function reviewElement(item, at) {
    const row = api.oddRow(item), el = document.createElement('div'); el.className = 'draw-name-review'; el.dataset.oddName = item.name; el.dataset.oddAt = at;
    const thumb = document.createElement('i'); thumb.className = 'draw-thumb'; if (row) thumb.innerHTML = api.rowPicture(row);
    const text = document.createElement('span'); text.textContent = item.proposal ? `${item.name} → ${item.proposal}` : item.name;
    const actions = document.createElement('span'); actions.className = 'draw-name-review-actions';
    if (item.proposal) { const use = document.createElement('button'); use.type = 'button'; use.dataset.oddAction = 'use'; use.setAttribute('aria-label', `Use ${item.proposal} for ${item.name}`); use.textContent = 'Use'; actions.append(use); }
    else { const rename = document.createElement('button'); rename.type = 'button'; rename.dataset.oddAction = 'rename'; rename.setAttribute('aria-label', `Rename ${item.name}`); rename.textContent = 'Rename'; actions.append(rename); }
    const keep = document.createElement('button'); keep.type = 'button'; keep.dataset.oddAction = 'keep'; keep.setAttribute('aria-label', `Keep ${item.name}`); keep.textContent = 'Keep'; actions.append(keep); el.append(thumb, text, actions); return el;
  }
  function render() {
    if (panel.hidden || dragging || modifierDrag || naming) return; if (slide?.moved) { stale = true; return; } stale = false;
    if (reviewing) {
      const odd = api.oddNames(true); if (!odd.length) { reviewing = false; render(); return; }
      const back = document.createElement('button'); back.type = 'button'; back.className = 'draw-name-back'; back.dataset.oddAction = 'back'; back.setAttribute('aria-label', 'Back to layers'); back.textContent = 'Layers';
      list.replaceChildren(back, ...odd.map(reviewElement)); $('drawSeveral').setAttribute('aria-pressed', 'false'); return;
    }
    const active = document.activeElement?.closest?.('.draw-row, .draw-more, .draw-modifier, .draw-modifiers'), activeEntry = active && shown.get(active), kept = focus || (activeEntry && list.contains(active) ? { key: activeEntry.key || identity(activeEntry.row), action: document.activeElement.dataset.layer } : null);
    focus = null; shown = new Map(); const out = [];
    const iconModifiers = api.iconModifiers(), iconRow = { id: '__whole-icon__', name: 'whole icon' };
    if (iconModifiers.length) { const summary = modifierSummary(iconRow, 0, iconModifiers); shown.set(summary, { row: iconRow, modifiers: true, menu: true }); out.push(summary); if (modifierOpen(iconRow)) for (const modifier of iconModifiers) { const line = modifierLine(iconRow, 1, modifier); shown.set(line, { row: iconRow, depth: 1, modifier, menu: true, key: `modifier:icon:${modifier.kind}` }); out.push(line); } }
    const walk = (rows, depth, covered = new Set()) => {
      for (const row of rows.toReversed()) {
        const el = element(row, depth, rows); shown.set(el, { row, siblings: rows, depth }); out.push(el);
        if (row.rows && more === identity(row) && api.canChange(row)) { const menu = options(row, depth); shown.set(menu, { row, siblings: rows, depth, menu: true }); out.push(menu); }
        const modifiers = api.modifiers(row).filter(modifier => !covered.has(modifier.kind));
        if (modifiers.length) { const summary = modifierSummary(row, depth, modifiers); shown.set(summary, { row, siblings: rows, depth, modifiers: true, menu: true }); out.push(summary); if (modifierOpen(row)) for (const modifier of modifiers) { const line = modifierLine(row, depth + 1, modifier); shown.set(line, { row, siblings: rows, depth: depth + 1, modifier, menu: true, key: modifierKey(row, modifier) }); out.push(line); } }
        const next = new Set(covered); for (const modifier of modifiers) if (modifier.all) next.add(modifier.kind);
        if (row.rows && isOpen(row)) walk(row.rows, depth + 1, next);
      }
    };
    walk(api.rows(), 0);
    if (!out.length) { const empty = document.createElement('p'); empty.textContent = 'Nothing drawn yet.'; out.push(empty); }
    const odd = api.oddNames(); if (odd.length) { const note = document.createElement('button'); note.type = 'button'; note.className = 'draw-name-note'; note.dataset.oddAction = 'review'; note.textContent = `${odd.length} ${odd.length === 1 ? 'name' : 'names'} to look at`; out.push(note); }
    list.replaceChildren(...out);
    $('drawSeveral').setAttribute('aria-pressed', String(several));
    const still = opened && find(opened); if (still) place(still[0], still[1], -actionWidth(still[1])); else opened = null;
    if (kept) for (const [el, entry] of shown) { const target = (entry.key || identity(entry.row)) === kept.key && el.querySelector(`[data-layer="${kept.action}"]:not(:disabled)`); if (target) { target.focus({ preventScroll: true }); break; } }
  }
  const find = key => [...shown].find(([, entry]) => (!entry.menu || entry.modifier) && (entry.key || identity(entry.row)) === key);
  const actionsOf = ({ row, modifier }) => modifier ? [['modifierDelete', 'Remove']] : [['duplicate', 'Duplicate'], ...(api.canMakeSmall() ? [['small', '-sm']] : []), ...(api.canFlattenRow(row) ? [['flatten', 'Flatten']] : []), ['delete', 'Delete']];
  const actionWidth = entry => ACTIONS[actionsOf(entry).length];
  /** A real text field, so the iPad's keyboard comes with its microphone and the Pencil can write in it. The list waits while it is open. */
  function rename(row) {
    const key = identity(row); api.select(row, false); render();
    const place = find(key)?.[0].querySelector('[data-layer="rename"]'); if (!place) return;
    const input = document.createElement('input'); Object.assign(input, { type: 'text', value: row.name, maxLength: 80, enterKeyHint: 'done', autocomplete: 'off', spellcheck: false }); input.setAttribute('aria-label', `New name for ${row.name}`);
    naming = { key, row, input, pressed: false }; place.replaceWith(input);
    const suggestions = api.suggestions(row);
    if (suggestions.length) {
      const choices = document.createElement('div'); choices.className = 'draw-name-suggestions'; choices.setAttribute('role', 'group'); choices.setAttribute('aria-label', 'Suggested names');
      for (const name of suggestions) { const choice = document.createElement('button'); choice.type = 'button'; choice.textContent = name; choice.addEventListener('pointerdown', event => { event.preventDefault(); if (!naming) return; naming.pressed = true; input.value = name; endNaming(true); }); choices.append(choice); }
      input.closest('.draw-row').after(choices);
    }
    input.addEventListener('keydown', event => {
      event.stopPropagation(); if (event.isComposing || !['Enter', 'Escape'].includes(event.key)) return;
      event.preventDefault(); focus = { key, action: 'rename' }; endNaming(event.key === 'Enter');
    });
    // A press on another row must find its button still there: the list is drawn again only after that press.
    input.addEventListener('blur', () => { const mine = naming; if (mine?.input !== input) return; if (mine.pressed) setTimeout(() => { if (naming === mine) endNaming(true); }, 400); else endNaming(true); });
    input.focus(); input.select(); requestAnimationFrame(() => { const box = panel.getBoundingClientRect(), at = input.getBoundingClientRect(); if (at.top > box.top + box.height / 2) list.scrollTop += at.top - (box.top + box.height * .3); });
  }
  function endNaming(keep) {
    if (!naming) return;
    const { row, input } = naming, name = input.value.replace(/\s+/g, ' ').trim(); naming = null;
    if (keep && name && name !== row.name) api.rename(row, name);
    render(); if (window.scrollY) window.scrollTo(0, 0); // the keyboard can leave the page moved up
  }
  listen(root, 'pointerdown', event => { if (!naming) return; if (list.contains(event.target)) naming.pressed = true; else endNaming(true); }, { capture: true });
  listen(list, 'click', event => {
    const action = event.target.closest('[data-odd-action]')?.dataset.oddAction; if (!action) return;
    if (action === 'back') { reviewing = false; render(); return; }
    if (action === 'review') { reviewing = true; render(); return; }
    const item = event.target.closest('[data-odd-name]'); if (!item) return;
    const odd = api.oddNames(true)[item.dataset.oddAt]; if (odd?.name !== item.dataset.oddName) return;
    if (action === 'use') api.useOdd(odd); else if (action === 'keep') api.keepOdd(odd); else { const row = api.oddRow(odd); reviewing = false; render(); if (row) rename(row); return; }
    render();
  });
  // A slide to the left shows row actions; about two thirds of the row deletes.
  function place(el, entry, x, full = false) {
    const { row, modifier } = entry;
    if (!el.querySelector('.draw-slide')) { const actions = document.createElement('span'); actions.className = 'draw-slide'; const items = actionsOf(entry), name = modifier ? `${modifierTitle(modifier)} of ${modifier.icon ? 'whole icon' : row.name}` : row.name; actions.append(...items.map(([action, label]) => make(action, action === 'small' ? '-sm version of this icon' : `${label} ${name}`, `${svg(action === 'modifierDelete' ? 'delete' : action)}<span>${label}</span>`))); el.append(actions); }
    el.style.setProperty('--slide', `${x}px`); el.toggleAttribute('data-slid', true); el.toggleAttribute('data-full', full);
  }
  function shut(el) { if (!el?.hasAttribute('data-slid')) return; el.removeAttribute('data-full'); el.style.setProperty('--slide', '0px'); setTimeout(() => { if (el.style.getPropertyValue('--slide') !== '0px' || slide?.el === el) return; el.querySelector('.draw-slide')?.remove(); el.removeAttribute('data-slid'); }, 200); }
  function closeActions() { if (!opened) return; const el = find(opened)?.[0]; opened = null; shut(el); }
  listen(root, 'pointerdown', event => {
    swallow = false; if (!opened || event.target.closest('.draw-slide')) return;
    swallow = list.contains(event.target); if (!find(opened)?.[0].contains(event.target)) closeActions();
  }, { capture: true });
  function startSlide(event) {
    const el = event.target.closest('.draw-row, .draw-modifier'), entry = el && shown.get(el); if (!entry || slide || naming || event.button || event.target.closest('input')) return;
    slide = { id: event.pointerId, key: entry.key || identity(entry.row), el, entry, x: event.clientX, y: event.clientY, from: 0, at: 0, moved: false, full: false, last: [event.timeStamp, event.clientX], speed: 0, action: !!event.target.closest('.draw-slide') };
  }
  function moveSlide(event) {
    if (slide?.id !== event.pointerId) return;
    if (!slide.moved) {
      const x = Math.abs(event.clientX - slide.x), y = Math.abs(event.clientY - slide.y);
      if (dragging?.moved || y > 8 && y >= x) { slide = null; return; } if (x < 8 || x <= y) return;
      if (dragging) { cancelAnimationFrame(dragging.frame); dragging.el.removeAttribute('data-dragged'); dragging = null; }
      const now = find(slide.key); if (!now) { slide = null; return; }
      Object.assign(slide, { el: now[0], entry: now[1], moved: true, x: event.clientX, from: opened === slide.key ? -actionWidth(now[1]) : 0 }); list.setPointerCapture(event.pointerId); slide.el.toggleAttribute('data-sliding', true);
    }
    const width = slide.el.clientWidth, [time, x] = slide.last; if (event.timeStamp > time) { slide.speed = (event.clientX - x) / (event.timeStamp - time); slide.last = [event.timeStamp, event.clientX]; }
    slide.at = Math.max(-width, Math.min(0, slide.from + event.clientX - slide.x)); slide.full = slide.at < -Math.max(Math.min(width * .65, 300), actionWidth(slide.entry) + 16); place(slide.el, slide.entry, slide.at, slide.full);
  }
  function endSlide(event, commit) {
    if (slide?.id !== event.pointerId) return; const { key, el, entry, moved, at, full, speed, action, from } = slide; slide = null; el.removeAttribute('data-sliding');
    if (!moved) { if (!action && opened === key) closeActions(); return; }
    swallow = true; if (commit && full) { (entry.modifier ? act.modifierDelete : act.delete)(entry); return; }
    const open = commit ? Math.abs(speed) > .4 ? speed < 0 && at < 0 : at < -actionWidth(entry) * (from < 0 ? .6 : .4) : from < 0; opened = open ? key : null; if (open) place(el, entry, -actionWidth(entry)); else shut(el); if (stale) render();
  }
  const step = operation => OPERATIONS[(OPERATIONS.indexOf(operation) + 1) % OPERATIONS.length];
  const act = {
    select: ({ row }) => !several && api.onlySelected(row) ? api.deselect() : api.select(row, several), // a second tap lets go of it
    rename: ({ row }) => several ? api.select(row, true) : rename(row),
    open: ({ row }) => { const set = row.id ? closedGroups : closed, key = identity(row); if (set.has(key)) set.delete(key); else set.add(key); render(); },
    operation: ({ row }) => api.operation(row, step(row.operation)),
    visible: ({ row }) => api.toggle(row),
    more: ({ row }) => { more = more === identity(row) ? null : identity(row); render(); },
    boolean: ({ row }) => { const now = api.boolean(row, !row.boolean); if (now) { more = now; focus = { key: now, action: 'boolean' }; } render(); },
    ungroup: ({ row }) => { more = null; api.ungroup(row); render(); },
    duplicate: ({ row }) => { opened = null; api.duplicateRow(row); render(); },
    small: () => { opened = null; api.makeSmall(); },
    delete: ({ row, siblings }) => { const i = siblings.indexOf(row), next = siblings[i - 1] || siblings[i + 1]; opened = null; if (next) focus = { key: identity(next), action: 'select' }; api.removeRow(row); render(); },
    flatten: ({ row }) => { more = opened = null; api.flattenRow(row); render(); },
    modifiers: ({ row }) => { const set = row.id ? openModifierGroups : openModifiers, key = row.id || bodyOf(row.node); if (set.has(key)) set.delete(key); else set.add(key); render(); },
    modifier: entry => api.openModifier(entry.row, entry.modifier),
    modifierVisible: entry => api.toggleModifier(entry.row, entry.modifier),
    modifierDelete: entry => { opened = null; api.removeModifier(entry.row, entry.modifier); render(); (list.querySelector('.draw-modifier [data-layer="modifier"], .draw-row [data-layer="select"]'))?.focus({ preventScroll: true }); },
  };
  listen(list, 'click', event => {
    if (swallow && event.detail) { swallow = false; return; }
    const button = event.target.closest('[data-layer]'), entry = button && shown.get(button.closest('.draw-row, .draw-more, .draw-modifier, .draw-modifiers'));
    if (!entry) return;
    const action = button.dataset.layer; if (!naming) { act[action]?.(entry); return; }
    endNaming(true); const now = entry.menu ? null : find(identity(entry.row)); if (now) act[action]?.(now[1]);
  });

  // Drag by the grip: the row follows. A line shows between which rows it lands, a frame which row or group it goes into.
  const spans = siblings => siblings.map(row => { const own = [...shown].filter(([, entry]) => entry.row === row || contains(row, entry.row)).map(([el]) => el.getBoundingClientRect()); return { row, top: Math.min(...own.map(r => r.top)), bottom: Math.max(...own.map(r => r.bottom)) }; });
  const outermost = row => [...shown].map(([, entry]) => entry).find(({ row: other, depth }) => !depth && (other === row || contains(other, row))).row;
  const contains = (row, other) => (row.rows || []).some(child => child === other || contains(child, other));
  function follow() {
    const { entry, el, y } = dragging, all = spans(entry.siblings), from = entry.siblings.indexOf(entry.row);
    // Rows are listed from the top, places are counted from the bottom.
    let to = all.filter((span, i) => i !== from && y < (span.top + span.bottom) / 2).length;
    dragging.to = to;
    for (const row of list.children) row.removeAttribute('data-drop');
    el.style.translate = `0 ${y - dragging.from + list.scrollTop - dragging.scroll}px`; dragging.into = dragging.beside = null;
    const over = [...shown].find(([other, { row, menu }]) => { if (menu || row === entry.row || contains(entry.row, row)) return false; const { top, bottom } = other.getBoundingClientRect(); return y >= top && y < bottom; });
    if (over) {
      const { top, height } = over[0].getBoundingClientRect(), place = (y - top) / height, { row, siblings } = over[1];
      if (place > .25 && place < .75 && api.canDropInto(entry.row, row)) { dragging.into = row; over[0].dataset.drop = 'into'; return; }
      // Out of its group: beside the row of the outer list that is under it.
      if (entry.row.list && siblings !== entry.siblings && !(row.list && place > .25 && place < .75)) {
        const outer = outermost(row), rowsOf = [...shown].filter(([, other]) => other.row === outer || contains(outer, other.row)).map(([node]) => node), above = outer === row ? place < .5 : false;
        dragging.beside = { row: outer, above }; if (above) rowsOf[0].dataset.drop = 'before'; else rowsOf.at(-1).dataset.drop = 'after'; return;
      }
    }
    if (to === from) return;
    const others = all.filter((span, i) => i !== from), above = others[to], target = above || others.at(-1);
    const rowOf = span => [...shown].filter(([, entry]) => entry.row === span.row || contains(span.row, entry.row)).map(([node]) => node);
    if (above) rowOf(above).at(-1).dataset.drop = 'after'; else rowOf(target)[0].dataset.drop = 'before';
  }
  function scroll() {
    if (!dragging) return;
    const box = list.getBoundingClientRect(), by = dragging.y < box.top + 28 ? -6 : dragging.y > box.bottom - 28 ? 6 : 0, before = list.scrollTop;
    if (by && dragging.moved) { list.scrollTop += by; if (list.scrollTop !== before) follow(); }
    dragging.frame = requestAnimationFrame(scroll);
  }
  function drop(commit) {
    if (!dragging) return;
    const { entry, to, moved, frame, into, beside } = dragging; cancelAnimationFrame(frame); dragging = null;
    const from = entry.siblings.indexOf(entry.row);
    if (commit && moved && (into || beside)) { focus = { key: identity(entry.row), action: 'grip' }; if (into) api.dropInto(entry.row, into); else api.dropOut(entry.row, beside.row, beside.above); }
    else if (commit && moved && to !== from) { focus = { key: identity(entry.row), action: 'grip' }; api.move(entry.siblings, from, to); }
    render();
  }
  listen(list, 'pointerdown', event => {
    const modifierGrip = event.target.closest('[data-layer="modifierGrip"]'); if (modifierGrip) { if (modifierDrag || dragging || event.button || opened) return; event.preventDefault(); const el = modifierGrip.closest('.draw-modifier'), entry = shown.get(el); modifierDrag = { id: event.pointerId, el, entry, from: event.clientY, to: entry.modifier.index, moved: false }; list.setPointerCapture(event.pointerId); el.toggleAttribute('data-dragged', true); return; }
    startSlide(event);
    const grip = event.target.closest('[data-layer="grip"]'); if (!grip || dragging || event.button || opened) return;
    event.preventDefault(); let el = grip.closest('.draw-row'), entry = shown.get(el);
    if (naming) { endNaming(true); [el, entry] = find(identity(entry.row)) || []; if (!el) return; }
    dragging = { id: event.pointerId, el, entry, x: event.clientX, from: event.clientY, y: event.clientY, scroll: list.scrollTop, to: entry.siblings.indexOf(entry.row), moved: false };
    list.setPointerCapture(event.pointerId); el.toggleAttribute('data-dragged', true); scroll();
  });
  /** a modifier moves among the others of its shape; a line shows where it lands */
  function followModifier(y) {
    const { el, entry, from } = modifierDrag; if (!(modifierDrag.moved ||= Math.abs(y - from) > 4)) return;
    const own = [...shown].filter(([, other]) => other.row === entry.row && other.modifier?.index != null).map(([node]) => node), others = own.filter(node => node !== el), middle = node => { const { top, bottom } = node.getBoundingClientRect(); return (top + bottom) / 2; };
    const to = others.filter(node => middle(node) < y).length; modifierDrag.to = to; for (const node of own) node.removeAttribute('data-drop'); el.style.translate = `0 ${y - from}px`;
    if (to !== entry.modifier.index) { if (others[to]) others[to].dataset.drop = 'before'; else others.at(-1).dataset.drop = 'after'; }
  }
  function reorder(entry, to) { const { index, kind } = entry.modifier; if (to !== index && to >= 0) { focus = { key: modifierKey(entry.row, { kind, index: to }), action: 'modifierGrip' }; api.moveModifier(entry.row, index, to); } render(); }
  function dropModifier(commit) { const { entry, to, moved } = modifierDrag; modifierDrag = null; reorder(entry, commit && moved ? to : entry.modifier.index); }
  listen(list, 'pointermove', event => { if (modifierDrag?.id === event.pointerId) { followModifier(event.clientY); return; } moveSlide(event); if (dragging?.id !== event.pointerId) return; dragging.y = event.clientY; if (dragging.moved ||= Math.abs(event.clientY - dragging.from) > 4 && Math.abs(event.clientY - dragging.from) >= Math.abs(event.clientX - dragging.x)) follow(); });
  listen(list, 'pointerup', event => { if (modifierDrag?.id === event.pointerId) { dropModifier(true); return; } endSlide(event, true); if (dragging?.id === event.pointerId) drop(true); });
  listen(list, 'pointercancel', event => { if (modifierDrag?.id === event.pointerId) { dropModifier(false); return; } endSlide(event, false); if (dragging?.id === event.pointerId) drop(false); });
  listen(list, 'keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') event.stopPropagation(); // the button is pressed, not the canvas
    const beside = { ArrowRight: 'nextElementSibling', ArrowLeft: 'previousElementSibling' }[event.key], action = event.target.closest('.draw-slide button');
    if (action && beside) { event.preventDefault(); event.stopPropagation(); action[beside]?.focus({ preventScroll: true }); return; } // Safari's Tab passes buttons by
    const el = event.target.closest('.draw-row, .draw-modifier'), entry = shown.get(el), leave = opened && ['Escape', 'ArrowRight'].includes(event.key);
    if (entry && !slide && !dragging && event.target.tagName !== 'INPUT' && (leave || event.key === 'ArrowLeft')) {
      event.preventDefault(); event.stopPropagation(); closeActions(); if (leave) { el.querySelector(entry.modifier ? '[data-layer="modifier"]' : '[data-layer="select"]').focus({ preventScroll: true }); return; }
      opened = entry.key || identity(entry.row); place(el, entry, -actionWidth(entry)); el.querySelector(entry.modifier ? '[data-layer="modifierDelete"]' : '[data-layer="duplicate"]').focus({ preventScroll: true }); return;
    }
    const modifierGrip = event.target.closest('[data-layer="modifierGrip"]'), by = { ArrowUp: 1, ArrowDown: -1 }[event.key]; if (modifierGrip && by) { event.preventDefault(); event.stopPropagation(); const entry = shown.get(modifierGrip.closest('.draw-modifier')), last = api.modifiers(entry.row).filter(({ index }) => index != null).length - 1; reorder(entry, Math.min(last, entry.modifier.index - by)); return; } const grip = event.target.closest('[data-layer="grip"]'); if (!grip || !by || dragging) return;
    event.preventDefault(); event.stopPropagation(); const { row, siblings } = shown.get(grip.closest('.draw-row')), from = siblings.indexOf(row), to = from + by;
    if (siblings[to]) { focus = { key: identity(row), action: 'grip' }; api.move(siblings, from, to); render(); }
  });
  listen($('drawSeveral'), 'click', () => { several = !several; render(); });

  return {
    render,
    get open() { return !panel.hidden; },
    toggle(open = panel.hidden) { endNaming(true); drop(false); slide = opened = null; panel.hidden = !open; several = false; more = null; if (!open) reviewing = false; root.toggleAttribute('data-layers', open); if (open) render(); else list.replaceChildren(); },
    /** another icon: nothing of the old one stays open or marked */
    reset() { naming = null; drop(false); slide = opened = null; several = false; more = null; reviewing = false; list.scrollTop = 0; },
  };
}
