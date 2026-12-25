import { test, expect } from '@playwright/test';

// Dragging layers into and out of groups, and the folder button of the Layers panel.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const box = (name, x, y, s) => ({ shape: 'pen', name, closed: true, pts: [[x, y], [x + s, y], [x + s, y + s], [x, y + s]].map(([a, b]) => ({ x: a, y: b })) });
const source = { name: 'one', group: 'Shapes', weight: 1.4, layers: [box('a', 3, 3, 8), box('b', 5, 5, 3), box('c', 14, 14, 5)].map(node => ({ id: node.name, name: node.name, paint: 'stroke', node: { op: 'union', children: [node] } })) };
async function boot(page) { await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready); await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 'g.json', 'replace'); window.__gw.loadGlyph(0); }, source); await button(page, 'Layers').tap(); }
const button = (page, name) => page.getByRole('button', { name, exact: true }), rows = page => page.locator('.draw-row').evaluateAll(all => all.map(e => `${'-'.repeat(+e.style.getPropertyValue('--depth'))}${e.getAttribute('aria-label')}`)), row = (page, name) => page.locator('.draw-row').and(page.getByRole('group', { name, exact: true }));
const steps = page => page.evaluate(() => window.__gw.S.undo.length), outline = page => page.evaluate(() => window.__gw.S.resolved.map(l => l.d).filter(Boolean).sort());
/** drags a row by its grip to a place in another row: 0 its top, 1 its bottom */
async function drag(page, name, to, place, check) { const from = await button(page, `Move ${name}`).boundingBox(), target = await row(page, to).boundingBox(), x = from.x + 20; await page.mouse.move(x, from.y + 20); await page.mouse.down(); await page.mouse.move(x, from.y + 28); await page.mouse.move(x, target.y + target.height * place); await check?.(); await page.mouse.up(); }

test('a layer dropped on another one makes a group; the row is framed first, and Undo takes it back', async ({ page }) => {
  await boot(page); const before = await outline(page), n = await steps(page); expect(await rows(page)).toEqual(['c', 'b', 'a']); await drag(page, 'c', 'a', .5, () => expect(row(page, 'a')).toHaveAttribute('data-drop', 'into')); expect(await rows(page)).toEqual(['b', 'Group', '-c', '-a']); expect(await steps(page)).toBe(n + 1); expect(await outline(page)).toEqual(before);
  await drag(page, 'b', 'Group', .5); expect(await rows(page)).toEqual(['Group', '-b', '-c', '-a']); await drag(page, 'c', 'Group', .1); expect(await rows(page)).toEqual(['c', 'Group', '-b', '-a']); await button(page, 'Undo').tap(); await button(page, 'Undo').tap(); await button(page, 'Undo').tap(); expect(await rows(page)).toEqual(['c', 'b', 'a']);
});
test('the edges of a row still reorder', async ({ page }) => {
  await boot(page); await drag(page, 'a', 'c', .1); expect(await rows(page)).toEqual(['a', 'c', 'b']);
});
test('the folder button makes an empty group that layers can be dragged into; it survives a reload', async ({ page }) => {
  await boot(page); const before = await outline(page); await page.evaluate(() => { window.__gw.S.sel = []; window.__gw.refresh(true); }); await button(page, 'New group').tap(); expect(await rows(page)).toEqual(['Group', 'c', 'b', 'a']); await expect(row(page, 'Group')).toContainText('Empty'); expect(await outline(page)).toEqual(before); await page.waitForTimeout(900); await page.reload(); await page.waitForFunction(() => window.__gw?.ready); await button(page, 'Layers').tap(); expect(await rows(page)).toEqual(['Group', 'c', 'b', 'a']);
  await drag(page, 'a', 'Group', .5); expect(await rows(page)).toEqual(['Group', '-a', 'c', 'b']); expect(await outline(page)).toEqual(before); await expect(row(page, 'Group')).toContainText('1 shape');
});
test('with several shapes selected the folder button groups those, and an empty group can be taken away', async ({ page }) => {
  await boot(page); await page.evaluate(() => { const w = window.__gw; w.setTool('select'); w.S.sel = [{ l: 0, p: [0] }, { l: 1, p: [0] }]; w.refresh(true); }); await button(page, 'New group').tap(); expect(await rows(page)).toEqual(['c', 'Group', '-b', '-a']); await page.evaluate(() => { window.__gw.S.sel = []; window.__gw.refresh(true); }); await button(page, 'New group').tap(); await button(page, 'More for Group 2').tap(); await button(page, 'Ungroup').tap(); expect(await rows(page)).toEqual(['c', 'Group', '-b', '-a']);
});
