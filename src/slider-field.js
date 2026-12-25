/**
 * One number as a slider: its name and value above a field with the least and most inside the ends and a bar at the value. A
 * drag anywhere on it moves the bar by as much as the finger (Shift goes ten times finer). A tap on the number types it, a
 * double tap on the name sets the starting value, which the small tick marks. A finger or the Pencil never opens the keyboard
 * by sliding.
 */
export function createSlider(row, { listen, change, settle = () => {}, step = .1 }) {
  const box = row.querySelector('input'), field = row.querySelector('.slider-field'), [low, high] = field.querySelectorAll('small'); let min = 0, max = 1, most = 1, value = 0, base = null, pull = null, slid = -Infinity, tapped = -Infinity;
  const plain = v => String(+v.toFixed(2)), part = v => Math.max(0, Math.min(1, (v - min) / (max - min))), within = v => Math.max(min, Math.min(max, v));
  function show() {
    if (document.activeElement !== box || pull?.moved) box.value = plain(value); row.style.setProperty('--at', part(value)); row.style.setProperty('--from', base == null ? 0 : part(base)); row.toggleAttribute('data-base', base != null);
    low.textContent = plain(min); high.textContent = plain(max); for (const [key, v] of [['now', value], ['min', min], ['max', max]]) box.setAttribute(`aria-value${key}`, plain(v));
  }
  /** the value goes to the drawing at once; `done` ends the undo step */
  function set(v, done) { const next = +Math.max(min, Math.min(done ? most : max, v)).toFixed(2); if (next > max) max = next; if (next !== value) { value = next; show(); change(value, !done); } else if (done) show(); }
  /** the next multiple of `by` in that direction */
  const next = (way, by) => (way > 0 ? Math.floor(value / by + 1e-6) + 1 : Math.ceil(value / by - 1e-6) - 1) * by;
  box.readOnly = true;
  listen(row, 'pointerdown', event => { if (event.button || pull || row.hasAttribute('data-off') || event.target === box && !box.readOnly) return; pull = { id: event.pointerId, x: event.clientX, raw: value, moved: false }; if (event.pointerType === 'mouse') event.preventDefault(); });
  listen(row, 'pointermove', event => {
    if (pull?.id !== event.pointerId) return;
    if (!pull.moved) { if (Math.abs(event.clientX - pull.x) < 4) return; pull.moved = true; pull.x = event.clientX; row.setPointerCapture(event.pointerId); box.blur(); row.toggleAttribute('data-sliding', true); return; }
    const fine = event.shiftKey ? .1 : 1, by = step * fine; pull.raw = within(pull.raw + (event.clientX - pull.x) * (max - min) / field.clientWidth * fine); pull.x = event.clientX; set(Math.round(pull.raw / by) * by);
  });
  const end = event => { if (pull?.id !== event.pointerId) return; const { moved } = pull; pull = null; if (!moved) return; row.removeAttribute('data-sliding'); slid = performance.now(); settle(); };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(row, type, end);
  listen(row, 'click', event => {
    if (performance.now() - slid < 400 || row.hasAttribute('data-off')) return; const r = box.getBoundingClientRect();
    if (event.target === box || event.clientX >= r.left - 8 && event.clientY <= r.bottom + 2) { if (box.readOnly) { box.readOnly = false; box.focus(); box.select(); } return; }
    if (!event.target.closest('.slider-name')) return; if (performance.now() - tapped < 400 && base != null) { set(base, true); tapped = -Infinity; } else tapped = performance.now();
  });
  listen(box, 'blur', () => { if (!box.readOnly) { box.readOnly = true; const typed = box.value.trim().replace(',', '.'), v = Number(typed); if (typed && Number.isFinite(v)) set(v, true); box.value = plain(value); } });
  listen(box, 'keydown', event => {
    event.stopPropagation(); const way = { ArrowUp: 1, ArrowRight: box.readOnly ? 1 : 0, ArrowDown: -1, ArrowLeft: box.readOnly ? -1 : 0 }[event.key];
    if (way) { event.preventDefault(); set(next(way, step * (event.shiftKey ? .1 : 1)), true); box.value = plain(value); }
    if (event.key === 'Enter' && box.readOnly) { event.preventDefault(); box.readOnly = false; box.select(); } else if (event.key === 'Enter') { event.preventDefault(); box.blur(); } if (event.key === 'Escape') { box.value = plain(value); box.blur(); }
  });
  return {
    get sliding() { return !!pull?.moved; },
    /** the value from the drawing, its starting value (or null), the ends of the field, the most that can be typed, and whether it can be changed now */
    put(next, { from = null, least = min, most: end = max, limit = end, off = false } = {}) { min = least; max = Math.max(end, next); most = Math.max(limit, max); value = next; base = from; row.toggleAttribute('data-off', off); box.disabled = off; show(); },
  };
}
