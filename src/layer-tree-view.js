// Disclosure and panel size are editor view state, never recipe/Undo state.
export function createLayerTreeView({ root, S, getNode, renderTree, selectRow, listen }) {
  const collapsed = new WeakSet();
  let previousSelection = [];
  const key = selection => `${selection.l}:${selection.p === null ? 'layer' : selection.p.join('.')}`;
  const findRow = selection => root.querySelector(`[data-tree-key="${key(selection)}"]`);
  const object = selection => selection.p === null ? S.glyph.layers[selection.l] : getNode(selection);
  const descendant = (child, parent) => child.l === parent.l && child.p !== null && (parent.p === null || child.p.length > parent.p.length && parent.p.every((v,i) => child.p[i] === v));
  function prepare() {
    const current = S.sel.map(selection => ({ key: key(selection), object: object(selection) }));
    if (current.length !== previousSelection.length || current.some((item,i) => item.key !== previousSelection[i].key || item.object !== previousSelection[i].object)) {
      for (const selection of S.sel) if (selection.p !== null) {
        collapsed.delete(S.glyph.layers[selection.l]);
        for (let i=0; i<selection.p.length; i++) {
          const ancestor = getNode({ l: selection.l, p: selection.p.slice(0,i) });
          if (ancestor) collapsed.delete(ancestor);
        }
      }
    }
    previousSelection = current;
  }
  function wire(row, selection, branch, level, position, count, parent) {
    row.setAttribute('aria-level', level); row.setAttribute('aria-posinset', position); row.setAttribute('aria-setsize', count);
    const item = object(selection);
    function toggle(buttonFocus = false) {
      const closing = !collapsed.has(item);
      if (closing) collapsed.add(item); else collapsed.delete(item);
      // Do not leave a hidden descendant selected for a subsequent Delete/nudge.
      if (closing && S.sel.some(child => descendant(child, selection))) selectRow(selection);
      else renderTree();
      const replacement = findRow(selection);
      (buttonFocus ? replacement?.querySelector('.tree-disclosure') : replacement)?.focus({ preventScroll: true });
    }
    if (branch) {
      const expanded = !collapsed.has(item);
      row.setAttribute('aria-expanded', String(expanded));
      const button = document.createElement('button'); button.type = 'button'; button.className = 'tree-disclosure'; button.tabIndex = -1;
      const label = `${expanded ? 'Collapse' : 'Expand'} ${row.querySelector('.name').textContent}`;
      button.setAttribute('aria-label', label); button.title = label;
      const arrow = document.createElement('span'); arrow.className = 'disclosure-arrow'; arrow.setAttribute('aria-hidden','true'); button.appendChild(arrow);
      button.onclick = event => { event.stopPropagation(); toggle(true); };
      button.ondblclick = event => event.stopPropagation();
      row.prepend(button);
    } else {
      const spacer = document.createElement('span'); spacer.className = 'tree-disclosure-space'; spacer.setAttribute('aria-hidden','true'); row.prepend(spacer);
    }
    const original = row.onkeydown;
    row.onkeydown = event => {
      if (event.target !== row) {
        if (!event.target.closest('.tree-disclosure')) return;
        if (event.key === ' ' || event.key === 'Enter') { event.stopPropagation(); return; }
      }
      const rows = [...root.querySelectorAll('#tree .tree-row')], index = rows.indexOf(row);
      let destination;
      if (event.key === 'ArrowRight') {
        if (branch && collapsed.has(item)) { event.preventDefault(); event.stopPropagation(); toggle(); return; }
        if (branch) destination = rows[index+1];
      } else if (event.key === 'ArrowLeft') {
        if (branch && !collapsed.has(item)) { event.preventDefault(); event.stopPropagation(); toggle(); return; }
        if (parent) destination = findRow(parent);
      } else if (event.key === 'ArrowDown') destination = rows[index+1];
      else if (event.key === 'ArrowUp') destination = rows[index-1];
      else if (event.key === 'Home') destination = rows[0];
      else if (event.key === 'End') destination = rows.at(-1);
      else { original?.(event); return; }
      event.preventDefault(); event.stopPropagation(); destination?.focus();
    };
  }
  const panel = root.querySelector('#layersPanel'), button = root.querySelector('#expandLayersBtn');
  let expanded = false;
  try { expanded = localStorage.getItem('gw-layers-expanded') === 'true'; } catch {}
  function syncSize() {
    panel.dataset.expanded = String(expanded); button.setAttribute('aria-pressed',String(expanded));
    button.textContent = expanded ? 'Compact' : 'Expand';
    button.setAttribute('aria-label', `${expanded ? 'Compact' : 'Expand'} Layers panel`);
    button.title = expanded ? 'Restore compact layer list' : 'Show the full layer list; scroll the Inspector column';
  }
  listen(button,'click',()=>{ expanded = !expanded; try { localStorage.setItem('gw-layers-expanded',String(expanded)); } catch {} syncSize(); });
  syncSize();
  return { prepare, wire, isCollapsed: item => collapsed.has(item) };
}
