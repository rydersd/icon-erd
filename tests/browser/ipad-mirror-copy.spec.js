import { test, expect } from '@playwright/test';

// A hold on Mirror, and mirrored copies of one shape from before a mirror belonged to its layer.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const BLADE = { shape: 'pen', name: 'blade', closed: false, pts: [{ x: 5, y: 3 }, { x: 15, y: 19 }] }, RING = { shape: 'circle', name: 'ring', cx: 17, cy: 20, r: 2 };
const icon = (children, more = {}) => ({ name: 'one', group: 'Shapes', weight: 1.6, layers: children.map((node, i) => ({ id: `l${i}`, name: node.name, paint: 'stroke', node: { op: 'union', children: [node] } })), ...more });
const button = (page, name) => page.getByRole('button', { name, exact: true }), X = 'X: left and right', strip = page => page.getByRole('group', { name: 'Mirror options' });
async function boot(page, source = icon([BLADE, RING])) {
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 'm.json', 'replace'); window.__gw.loadGlyph(0); }, source);
}
const holdMirror = async page => { const mirror = button(page, 'Mirror'); await mirror.dispatchEvent('pointerdown', { pointerId: 3 }); await page.waitForTimeout(600); await mirror.dispatchEvent('pointerup', { pointerId: 3 }); await mirror.dispatchEvent('click'); };
const state = page => page.evaluate(() => { const { S, core } = window.__gw; return { nodes: S.glyph.layers.map(l => l.node.children.map(n => n.name)), arrays: S.glyph.layers.map(l => l.node.children[0].array ?? null), sym: S.glyph.symmetry?.mirror ?? null, undo: S.undo.length, sel: S.sel, boxes: S.resolved.map(r => { const b = new DOMPoint(); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', r.d); document.querySelector('#canvas').append(p); const { x, y, width, height } = p.getBBox(); p.remove(); return [x, y, width, height].map(v => Math.round(v * 10) / 10); }) }; });

test('a tap on Mirror mirrors the icon and opens its strip; a hold opens the options and mirrors nothing', async ({ page }) => {
  await boot(page); await button(page, 'Mirror').tap(); expect((await state(page)).sym).toBe('x'); await expect(strip(page)).toBeVisible(); await button(page, 'Mirror').tap(); await expect(strip(page)).toBeHidden(); await page.evaluate(() => { const w = window.__gw; w.S.sel = []; w.refresh(true); }); await holdMirror(page); await expect(strip(page)).toBeVisible(); expect((await state(page)).sym).toBe(null);
  await button(page, X).tap(); expect((await state(page)).sym).toBe('x'); await expect(page.locator('#drawMirrorOf')).toHaveText('Whole icon'); await button(page, 'Done').tap(); await expect(strip(page)).toBeHidden();
});
test('a copy inside a Boolean group detaches as one operand', async ({ page }) => {
  const box = (name, x, y, w, more) => ({ shape: 'rect', name, x, y, w, h: w, ...more }); await boot(page, { name: 'one', group: 'Shapes', weight: 1.6, layers: [{ id: 'a', name: 'a', paint: 'fill', node: { op: 'union', children: [{ op: 'union', boolean: true, name: 'g', children: [box('base', 2, 2, 20), box('hole', 4, 4, 4, { combine: 'cut', array: { kind: 'mirror', count: 2, axis: 'x', x: 12, y: 12 } })] }] } }] });
  const looks = () => page.evaluate(() => window.__gw.S.resolved[0].d.match(/M/g).length); expect(await looks()).toBe(3); await page.evaluate(() => { const w = window.__gw; w.setTool('select'); w.S.sel = [{ l: 0, p: [0, 1] }]; w.refresh(true); }); await holdMirror(page); await button(page, 'Detach').tap(); expect(await looks()).toBe(3); expect(await page.evaluate(() => window.__gw.S.glyph.layers[0].node.children[0].children.map(n => [n.name, n.combine ?? null, n.children?.length ?? 0]))).toEqual([['base', null, 0], ['hole', 'cut', 2]]);
});
