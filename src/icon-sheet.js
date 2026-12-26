/** What can be done with an icon, from a hold on it in the list or on the canvas: copy, paste, duplicate, rename. */
export function createIconSheet({ root, listen, api }) {
  const sheet = root.querySelector('#iconSheet'), title = sheet.querySelector('h2'), items = sheet.querySelector('.sheet-items'), form = sheet.querySelector('form'), field = form.querySelector('input'), note = form.querySelector('p');
  let name = null, opener = null, swallow = false;

  function close(refocus = true) { if (sheet.hidden) return; sheet.hidden = true; field.blur(); if (refocus) opener?.isConnected && opener.focus({ preventScroll: true }); }
  function add(label, run, { detail = '', disabled = false, danger = false } = {}) {
    const item = document.createElement('button'); item.type = 'button'; item.setAttribute('role', 'menuitem'); item.textContent = label; item.disabled = disabled; if (danger) item.className = 'danger';
    if (detail) { const small = document.createElement('small'); small.textContent = detail; item.append(small); }
    listen(item, 'click', () => { close(); run(); }); items.append(item);
  }
  function place(x, y) {
    sheet.hidden = false; const { width, height } = sheet.getBoundingClientRect(), put = (at, size, whole) => Math.max(8, Math.min(whole - size - 8, at));
    sheet.style.left = `${put(x - width / 2, width, innerWidth)}px`; sheet.style.top = `${put(y + 12, height, innerHeight)}px`;
  }
  function rename(icon) {
    name = icon; title.textContent = 'Name'; items.replaceChildren(); form.hidden = false; note.textContent = ''; field.value = icon;
    const { left = innerWidth / 2, top = 80 } = sheet.hidden ? {} : sheet.getBoundingClientRect(); place(left + sheet.offsetWidth / 2, Math.min(top, innerHeight * .3) - 12); field.focus(); field.select();
  }
  listen(form, 'submit', event => {
    event.preventDefault(); const next = field.value.trim(); if (!next) { note.textContent = 'Give the icon a name.'; return; }
    if (next !== name && api.taken(next)) { note.textContent = `There is already an icon named “${next}”.`; return; }
    close(); if (next !== name) api.rename(name, next);
  });
  // Outside the sheet a press only closes it. On the canvas it carries on, so a Pencil stroke is never lost.
  listen(document, 'pointerdown', event => { swallow = false; if (sheet.hidden || sheet.contains(event.target)) return; swallow = !event.target.closest('#canvas'); close(false); }, { capture: true });
  listen(document, 'click', event => { if (!swallow) return; swallow = false; if (event.detail) { event.preventDefault(); event.stopPropagation(); } }, { capture: true });
  listen(window, 'keydown', event => {
    if (sheet.hidden) return; event.stopPropagation();
    if (event.key === 'Escape') { event.preventDefault(); close(); return; }
    if (form.hidden && ['ArrowDown', 'ArrowUp'].includes(event.key)) { event.preventDefault(); const all = [...items.querySelectorAll('button:not(:disabled)')], at = all.indexOf(document.activeElement); all.at((at + (event.key === 'ArrowDown' ? 1 : at < 0 ? 0 : -1)) % all.length)?.focus(); }
  }, { capture: true });

  return {
    get open() { return !sheet.hidden; }, close, rename, create: api.create,
    offer({ title: heading, label, items: offered, x, y, from = null }) {
      swallow = true; opener = from; title.textContent = heading; sheet.setAttribute('aria-label', label); form.hidden = true; items.replaceChildren();
      for (const item of offered) add(item.label, item.run, item);
      place(x, y); sheet.focus({ preventScroll: true });
    },
    show(icon, x, y, from = null) {
      name = icon; const { copied, copyable, drawn, selected, removable, small } = api.about(icon), offered = [
        { label: 'Copy', run: () => api.copy(icon), disabled: !copyable, detail: copyable ? '' : 'Nothing is drawn here yet' },
        ...(selected ? [{ label: 'Copy selected', run: () => api.copySelected(icon) }] : []),
        { label: copied ? `Paste “${copied.name}”` : 'Paste', run: () => api.paste(icon), disabled: !copied, detail: !copied ? 'Copy an icon first' : drawn && copied.drawing ? 'The drawing here moves to a variant' : '' },
        { label: 'Duplicate', run: () => rename(api.create({ like: icon })) }, ...(small ? [{ label: small === 'open' ? 'Open small' : 'Duplicate small', run: () => api.makeSmall(icon) }] : []), { label: 'Rename', run: () => rename(icon) },
      ]; if (removable) offered.push({ label: 'Delete', run: () => api.remove(icon), danger: true }); this.offer({ title: icon, label: 'Icon actions', items: offered, x, y, from });
    },
  };
}
