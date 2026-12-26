import { test, expect } from '@playwright/test';

// Align and distribute what the tool selects: objects, edges or anchors.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const rect = (name, x, y, w, h) => ({ shape: 'rect', name, x, y, w, h }), pen = (name, pts) => ({ shape: 'pen', name, closed: false, pts: pts.map(([x, y]) => ({ x, y })) });
const RECTS = [rect('a', 4, 4, 4, 4), rect('b', 12, 10, 6, 6), rect('c', 9, 18, 1, 2)];
async function boot(page, children = RECTS) {
  await page.addInitScript(() => localStorage.setItem('gw-draw-snap', JSON.stringify({ step: 1, on: false }))); await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 'a.json', 'replace'); window.__gw.loadGlyph(0); }, { name: 'one', group: 'Shapes', weight: 1.4, layers: [{ id: 'l', name: 'l', paint: 'stroke', node: { op: 'union', children } }] });
}
const button = (page, name) => page.getByRole('button', { name, exact: true }), box = (page, name) => page.getByRole('checkbox', { name }), strip = page => page.locator('#drawAlign'), note = page => page.locator('#drawAlignNote');
const pick = (page, list) => page.evaluate(list => { const w = window.__gw; w.S.sel = list.map(i => ({ l: 0, p: [i] })); w.refresh(true); }, list), anchors = (page, list) => page.evaluate(list => { const w = window.__gw; w.S.sel = [...new Set(list.map(([i]) => i))].map(i => ({ l: 0, p: [i] })); w.S.selectedAnchors = list.map(([i, index]) => ({ selection: { l: 0, p: [i] }, index })); w.refresh(true); }, list);
const state = page => page.evaluate(() => { const { S } = window.__gw; return { undo: S.undo.length, nodes: S.glyph.layers[0].node.children.map(n => n.pts ? n.pts.map(p => [p.x, p.y]) : [n.x, n.y]) }; });
const at = (page, [x, y]) => page.evaluate(([x, y]) => { const p = new DOMPoint(x, y).matrixTransform(document.querySelector('#canvas').getScreenCTM()); return [p.x, p.y]; }, [x, y]), tap = async (page, ...p) => page.touchscreen.tap(...await at(page, p));

test('objects align to their common edge or middle, each in one step; Undo brings them back', async ({ page }) => {
  await boot(page); await button(page, 'Object').tap(); await expect(button(page, 'Align')).toBeHidden(); await pick(page, [0, 1, 2]); const before = await state(page); await button(page, 'Align').tap(); await expect(strip(page)).toBeVisible(); await expect(button(page, 'Align')).toHaveAttribute('aria-expanded', 'true');
  await button(page, 'Align left').tap(); let now = await state(page); expect(now.nodes).toEqual([[4, 4], [4, 10], [4, 18]]); expect(now.undo).toBe(before.undo + 1); await button(page, 'Align bottom').tap(); expect((await state(page)).nodes).toEqual([[4, 16], [4, 14], [4, 18]]);
  await button(page, 'Undo').tap(); await button(page, 'Undo').tap(); expect((await state(page)).nodes).toEqual(before.nodes); await button(page, 'Align center').tap(); expect((await state(page)).nodes).toEqual([[9, 4], [8, 10], [10.5, 18]]); await button(page, 'Done').tap(); await expect(strip(page)).toBeHidden();
});
test('one object alone aligns to the icon, and Snap to pixel puts the line on a whole unit', async ({ page }) => {
  await boot(page, [rect('a', 4.3, 5, 4, 4), rect('b', 6.4, 12, 1, 1)]); await button(page, 'Object').tap(); await pick(page, [0]); await button(page, 'Align').tap(); await expect(note(page)).toHaveText('One alone aligns to the icon.'); await button(page, 'Align middle').tap(); expect((await state(page)).nodes[0]).toEqual([4.3, 10]);
  await pick(page, [0, 1]); await expect(note(page)).toHaveText(''); await button(page, 'Align left').tap(); expect((await state(page)).nodes.map(n => n[0])).toEqual([4.3, 4.3]); await box(page, 'Snap to pixel').check(); await button(page, 'Align left').tap(); expect((await state(page)).nodes.map(n => n[0])).toEqual([4, 4]);
  await page.reload(); await page.waitForFunction(() => window.__gw?.ready); await pick(page, [0]); await button(page, 'Align').tap(); await expect(box(page, 'Snap to pixel')).toBeChecked(); await expect(box(page, 'Distribute')).not.toBeChecked();
});
test('Distribute spreads three or more with the same buttons, and says when there are too few', async ({ page }) => {
  await boot(page); await button(page, 'Object').tap(); await pick(page, [0, 1]); await button(page, 'Align').tap(); await box(page, 'Distribute').check(); await expect(button(page, 'Align left')).toBeDisabled(); await expect(note(page)).toHaveText('Select three or more to distribute.');
  await pick(page, [0, 1, 2]); await expect(button(page, 'Align left')).toBeEnabled(); await button(page, 'Align left').tap(); expect((await state(page)).nodes).toEqual([[4, 4], [12, 10], [8, 18]]); await button(page, 'Align middle').tap(); expect((await state(page)).nodes).toEqual([[4, 4], [12, 9.5], [8, 18]]);
});
test('anchors align as points, of one path or several, also in a turned shape', async ({ page }) => {
  await boot(page, [pen('p', [[4, 4], [9, 6], [15, 5], [20, 12]]), { ...pen('q', [[6, 16], [12, 20]]), transform: { rotate: 90, origin: [9, 18] } }]); await button(page, 'Anchor').tap(); await anchors(page, [[0, 0], [0, 1], [0, 2]]); await button(page, 'Align').tap(); await button(page, 'Align top').tap();
  expect((await state(page)).nodes[0]).toEqual([[4, 4], [9, 4], [15, 4], [20, 12]]); await anchors(page, [[0, 3], [1, 0]]);
  await button(page, 'Align right').tap(); const { nodes } = await state(page); expect(nodes[0][3]).toEqual([20, 12]); expect(nodes[1][0][1]).not.toBe(16); expect(nodes[1][1]).toEqual([12, 20]);
});
test('edges align as wholes: each keeps its length and angle', async ({ page }) => {
  await boot(page, [pen('p', [[4, 4], [6, 10]]), pen('q', [[10, 7], [14, 18]])]); await button(page, 'Edge').tap(); await tap(page, 5, 7); await tap(page, 12, 12.5); await button(page, 'Align').tap(); await button(page, 'Align top').tap();
  expect((await state(page)).nodes).toEqual([[[4, 4], [6, 10]], [[10, 4], [14, 15]]]); await button(page, 'Align left').tap(); expect((await state(page)).nodes).toEqual([[[4, 4], [6, 10]], [[4, 4], [8, 15]]]);
});
test('Keep together moves the selected anchors as one, to the icon, and they keep their places', async ({ page }) => {
  await boot(page, [pen('p', [[4, 4], [9, 6], [15, 5], [20, 12]])]); await button(page, 'Anchor').tap(); await anchors(page, [[0, 0], [0, 1], [0, 2]]); await button(page, 'Align').tap(); await box(page, 'Keep together').check(); await expect(note(page)).toHaveText('Moves as one, to the icon.');
  const { undo } = await state(page); await button(page, 'Align left').tap(); let now = await state(page); expect(now.nodes[0]).toEqual([[0, 4], [5, 6], [11, 5], [20, 12]]); expect(now.undo).toBe(undo + 1); await button(page, 'Align middle').tap(); expect((await state(page)).nodes[0]).toEqual([[0, 11], [5, 13], [11, 12], [20, 12]]);
  await box(page, 'Distribute').check(); await expect(box(page, 'Keep together')).not.toBeChecked(); await box(page, 'Keep together').check(); await expect(box(page, 'Distribute')).not.toBeChecked(); await expect(button(page, 'Align left')).toBeEnabled();
  await page.reload(); await page.waitForFunction(() => window.__gw?.ready); await pick(page, [0]); await button(page, 'Align').tap(); await expect(box(page, 'Keep together')).toBeChecked();
});
test('Keep together also moves objects and edges as one', async ({ page }) => {
  await boot(page); await button(page, 'Object').tap(); await pick(page, [0, 1, 2]); await button(page, 'Align').tap(); await box(page, 'Keep together').check(); await button(page, 'Align center').tap(); expect((await state(page)).nodes).toEqual([[5, 4], [13, 10], [10, 18]]);
});
for (const [width, height] of [[1376, 1000], [1194, 750], [1032, 1300], [834, 1110]]) for (const waves of [false, true]) test(`the Align strip fits at ${width} wide${waves ? ' with Even out' : ''}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await boot(page, waves ? [4, 12].map(y => pen(`w${y}`, [[3, y], [8, y + 2], [14, y], [20, y + 2]])) : RECTS); await button(page, 'Object').tap(); await pick(page, [0, 1]); await button(page, 'Align').tap(); await box(page, 'Distribute').check(); if (waves) await expect(button(page, 'Even out')).toBeVisible();
  const bad = await page.evaluate(() => { const el = document.querySelector('#drawAlign'), room = el.getBoundingClientRect(); return [...(el.scrollWidth > el.clientWidth + 1 ? ['strip'] : []), ...[...el.querySelectorAll('button:not([hidden]), label, #drawAlignNote')].filter(b => { const r = b.getBoundingClientRect(); return r.right > room.right + .5 || r.left < room.left - .5 || b.tagName !== 'SPAN' && r.height < 43.9 || b.tagName === 'BUTTON' && r.width < 43.9; }).map(b => b.textContent || b.getAttribute('aria-label'))]; }); expect(bad).toEqual([]);
});
test('aligning is drawn within 60 ms', async ({ page }) => {
  await boot(page); await button(page, 'Object').tap(); await pick(page, [0, 1, 2]); await button(page, 'Align').tap(); const took = await page.evaluate(() => { const t = performance.now(); document.querySelector('[data-align="right"]').click(); return performance.now() - t; }); expect(took).toBeLessThan(60); expect((await state(page)).nodes[0][0]).toBe(14);
});
