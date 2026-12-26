/** The row of keyframes under the variants: Play, the keyframes, and how long they run. A tap shows a keyframe; holding lifts it, and dragging moves it. */
import { HOLD } from './draw-layout.js';

export function createKeyframeStrip({ root, listen, api }) {
  const $ = id => root.querySelector(`#${id}`), row = $('keyframes'), cells = $('keyframeCells'), toggle = $('animatedToggle'), tiles = [];
  let holding = null, lifted = null, moved = false; // moved: the finger that lifted a tile has not let go of it with a click yet
  const drop = () => { clearTimeout(holding); holding = null; if (lifted) { lifted.tile.classList.remove('lifted'); lifted.tile.style.translate = ''; lifted = null; } };
  const placeAt = x => { const at = tiles.filter(tile => tile !== lifted.tile).findIndex(tile => { const box = tile.getBoundingClientRect(); return x < box.x + box.width / 2; }); return at < 0 ? tiles.length - 1 : at; };

  function addTile() {
    const tile = document.createElement('button'), picture = document.createElement('span'), label = document.createElement('b'), at = tiles.length;
    tile.type = 'button'; tile.dataset.keyframe = at; label.textContent = at + 1; picture.setAttribute('aria-hidden', 'true'); tile.append(picture, label);
    listen(tile, 'pointerdown', event => {
      drop(); moved = false; if (event.button || event.ctrlKey) return;
      holding = setTimeout(() => { moved = true; lifted = { tile, x: event.clientX, y: event.clientY, far: false }; tile.classList.add('lifted'); try { tile.setPointerCapture(event.pointerId); } catch {} }, HOLD);
    });
    listen(tile, 'pointermove', event => { if (lifted?.tile === tile) { lifted.far ||= Math.hypot(event.clientX - lifted.x, event.clientY - lifted.y) >= 8; tile.style.translate = `${event.clientX - lifted.x}px 0`; } });
    listen(tile, 'touchmove', event => { if (lifted) event.preventDefault(); }, { passive: false });
    listen(tile, 'pointerup', event => {
      if (lifted?.tile !== tile) { drop(); return; } const to = placeAt(event.clientX), { far } = lifted; drop();
      if (!far) api.offer(at, event.clientX, event.clientY, tile); else if (to !== at) api.move(at, to);
    });
    for (const type of ['pointercancel', 'pointerleave']) listen(tile, type, () => { if (type === 'pointercancel' || !lifted) drop(); });
    listen(tile, 'contextmenu', event => { event.preventDefault(); if (!holding && !lifted) api.offer(at, event.clientX, event.clientY, tile); });
    listen(tile, 'click', event => { if (moved && event.detail) { moved = false; return; } api.show(at); });
    listen(tile, 'keydown', event => {
      if (event.key === 'ContextMenu' || event.shiftKey && event.key === 'F10') { const { x, bottom, width } = tile.getBoundingClientRect(); event.preventDefault(); api.offer(at, x + width / 2, bottom, tile); return; }
      const to = at + { ArrowLeft: -1, ArrowRight: 1 }[event.key]; if (!event.altKey || !tiles[to]) return; event.preventDefault(); event.stopPropagation(); api.move(at, to); tiles[to].focus();
    });
    tiles.push(tile); cells.append(tile);
  }
  listen(toggle, 'click', () => api.animate(toggle.getAttribute('aria-pressed') !== 'true'));
  listen($('playKeyframes'), 'click', () => api.play());
  listen($('addKeyframe'), 'click', () => { api.add(); tiles[api.state().at]?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
  listen($('removeKeyframe'), 'click', () => api.remove());
  for (const [id, key] of [['repeatKeyframes', 'repeat'], ['easeKeyframes', 'ease']]) listen($(id), 'change', event => api.timing({ [key]: event.target.value }));
  for (const [id, step] of [['shorterKeyframes', -.1], ['longerKeyframes', .1]]) listen($(id), 'click', () => api.timing({ seconds: api.state().seconds + step }));

  return {
    render() {
      const state = api.state(), on = !!state?.on; row.hidden = !on;
      toggle.setAttribute('aria-pressed', String(on)); toggle.disabled = !on && !api.drawn();
      if (!on) return;
      const { list, at, seconds, repeat, ease, switching } = state;
      while (tiles.length < list.length) addTile(); while (tiles.length > list.length) tiles.pop().remove();
      tiles.forEach((tile, index) => {
        const { key, svg } = api.picture(index), art = tile.firstChild; if (art.dataset.key !== key) { art.dataset.key = key; art.innerHTML = svg; }
        tile.setAttribute('aria-pressed', String(index === at)); tile.toggleAttribute('data-switches', switching[index]);
        tile.setAttribute('aria-label', `Keyframe ${index + 1}${switching[index] ? ', a part jumps to the next keyframe' : ''}`);
        tile.title = 'Shows this keyframe. Hold for Duplicate and Delete, or hold and drag to move it.';
      });
      $('removeKeyframe').disabled = list.length < 2; $('playKeyframes').disabled = list.length < 2;
      $('keyframeSeconds').textContent = `${seconds.toFixed(1)} s`; $('repeatKeyframes').value = repeat; $('easeKeyframes').value = ease;
    },
    playing(on) { $('playKeyframes').setAttribute('aria-pressed', String(on)); $('playKeyframes').setAttribute('aria-label', on ? 'Stop' : 'Play'); },
    row,
  };
}
