/** The strip of variants under the drawing: Now, then numbered save slots. A tap saves or shows, holding saves over. */
import { HOLD } from './draw-layout.js';

export function createVariantStrip({ root, listen, api }) {
  const cells = root.querySelector('#variantCells'), tiles = new Map();
  let holding = null, held = false;
  const release = () => { clearTimeout(holding); holding = null; for (const tile of tiles.values()) tile.classList.remove('holding'); };
  const slotOf = tile => Number(tile.dataset.variant);

  function tileFor(key) {
    if (tiles.has(key)) return tiles.get(key);
    const tile = document.createElement('button'), picture = document.createElement('span'), label = document.createElement('b');
    tile.type = 'button'; tile.dataset.variant = key; label.textContent = key === 'now' ? 'Now' : String(key + 1); picture.setAttribute('aria-hidden', 'true'); tile.append(picture, label);
    if (key === 'now') listen(tile, 'click', () => api.show('now'));
    else {
      listen(tile, 'pointerdown', event => {
        held = false; release(); if (event.button || !('filled' in tile.dataset) || tile.getAttribute('aria-pressed') === 'true') return;
        tile.classList.add('holding'); holding = setTimeout(() => { release(); held = true; api.save(slotOf(tile)); }, HOLD);
      });
      for (const type of ['pointerup', 'pointercancel', 'pointerleave']) listen(tile, type, release);
      listen(tile, 'contextmenu', event => event.preventDefault());
      listen(tile, 'keydown', event => { if (event.key === 'Enter' && event.shiftKey) { event.preventDefault(); event.stopPropagation(); api.save(slotOf(tile)); } });
      listen(tile, 'click', () => { if (held) { held = false; return; } if ('filled' in tile.dataset) api.show(tile.dataset.id); else api.save(slotOf(tile)); });
    }
    tiles.set(key, tile); cells.append(tile); return tile;
  }
  const show = (tile, { on, picture, label, title, disabled }) => {
    const art = tile.firstChild; if (art.dataset.key !== picture.key) { art.dataset.key = picture.key; art.innerHTML = picture.svg; }
    tile.setAttribute('aria-pressed', String(on)); tile.setAttribute('aria-label', label); tile.title = title; tile.disabled = !!disabled;
  };

  return {
    render() {
      const { saved, now, from, count, drawn } = api.state(), none = { key: '', svg: '' };
      show(tileFor('now'), { on: !from, picture: from ? now ? api.picture(now) : none : api.current(), label: 'Now', title: 'The drawing you are working on', disabled: from && !now });
      for (let slot = 0; slot < count; slot++) {
        const tile = tileFor(slot), entry = saved.find(item => item.slot === slot);
        tile.toggleAttribute('data-filled', !!entry); if (entry) tile.dataset.id = entry.id; else delete tile.dataset.id;
        show(tile, { on: !!entry && entry.id === from, picture: entry ? api.picture(entry) : none, label: `Variant ${slot + 1}${entry ? '' : ', empty'}`, title: entry ? 'Shows this variant. Hold, or press Shift+Enter, to save over it.' : 'Saves the drawing here', disabled: !entry && !drawn });
      }
      for (const [key, tile] of tiles) if (key !== 'now' && key >= count) { tile.remove(); tiles.delete(key); }
    },
  };
}
