import { useEffect, useRef, useState } from 'react';
import { Button } from '@base-ui/react/button';

const PANES = [['left', 'Icons'], ['right', 'Inspector']];
export const closePane = () => document.dispatchEvent(new Event('gw:close-pane'));

/**
 * The two sidebar buttons. They keep their state here and mark main.app, because React replaces a button's onclick when
 * it draws the button again: state in the shell would disconnect every editor button.
 */
export function PaneControls() {
  const [openPane, setOpenPane] = useState(null); // narrow screens: the one pane drawn over the canvas
  const [collapsed, setCollapsed] = useState([]); // wide screens: the sidebars put away
  const [narrow, setNarrow] = useState(false);
  const [place, setPlace] = useState('icon');
  const paneTrigger = useRef(null);
  const shown = pane => narrow ? openPane === pane : !collapsed.includes(pane) && !(pane === 'right' && place === 'library');
  function toggle(pane, trigger) {
    const show = !shown(pane);
    if (pane === 'right') document.dispatchEvent(new CustomEvent('gw:set-place', { detail: 'icon' }));
    if (narrow) { paneTrigger.current = trigger; setOpenPane(show ? pane : null); return; }
    const next = PANES.map(([name]) => name).filter(name => name === pane ? !show : collapsed.includes(name));
    setCollapsed(next); try { localStorage.setItem('gw-collapsed-panes', next.join(' ')); } catch {}
  }
  useEffect(() => {
    try { const saved = (localStorage.getItem('gw-collapsed-panes') || '').split(' '); setCollapsed(PANES.map(([name]) => name).filter(name => saved.includes(name))); } catch {}
    const compact = window.matchMedia('(max-width: 1180px)');
    const resize = () => { setNarrow(compact.matches); if (!compact.matches) setOpenPane(null); };
    const close = () => { setOpenPane(null); paneTrigger.current?.focus({ preventScroll: true }); };
    const main = document.querySelector('main.app');
    const placeChange = () => { setPlace(main.dataset.place || 'icon'); if (main.dataset.place === 'library') setOpenPane(null); };
    const placeObserver = new MutationObserver(placeChange);
    resize(); placeChange();
    compact.addEventListener('change', resize); document.addEventListener('gw:close-pane', close); document.addEventListener('gw:place-change', placeChange);
    placeObserver.observe(main, { attributes: true, attributeFilter: ['data-place'] });
    return () => { compact.removeEventListener('change', resize); document.removeEventListener('gw:close-pane', close); document.removeEventListener('gw:place-change', placeChange); placeObserver.disconnect(); };
  }, []);
  useEffect(() => {
    const { dataset } = document.querySelector('main.app');
    if (openPane) dataset.openPane = openPane; else delete dataset.openPane;
    if (collapsed.length) dataset.collapsed = collapsed.join(' '); else delete dataset.collapsed;
  }, [openPane, collapsed]);
  useEffect(() => {
    if (!openPane) return;
    document.querySelector(`#pane-${openPane} .pane-close`)?.focus({ preventScroll: true });
    const escape = event => {
      if (event.key !== 'Escape' || document.querySelector('dialog[open], .floating-panel:not([hidden])')) return;
      event.preventDefault(); event.stopImmediatePropagation(); closePane();
    };
    document.addEventListener('keydown', escape, true);
    return () => document.removeEventListener('keydown', escape, true);
  }, [openPane]);
  return <div className="responsive-pane-controls seg" role="group" aria-label="Editor panes">
    {PANES.map(([pane, label]) => <Button key={pane} className={`btn sm icon pane-toggle pane-toggle-${pane}`} aria-label={label} title={`${shown(pane) ? 'Hide' : 'Show'} the ${label} sidebar`} aria-controls={`pane-${pane}`} aria-expanded={shown(pane)} onClick={event => toggle(pane, event.currentTarget)} />)}
  </div>;
}
