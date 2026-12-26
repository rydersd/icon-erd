import { test, expect } from '@playwright/test';

// Flatten on a slid row of the Layers panel.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const ARRAY = { kind: 'row', count: 3, rows: 2, spacing: 4, angle: 90, sweep: 360, x: 12, y: 12 };
const line = (name, y, more = {}) => ({ shape: 'pen', name, closed: false, pts: [{ x: 4, y }, { x: 20, y }], ...more }), layer = node => ({ id: node.name, name: node.name, paint: 'stroke', node: { op: 'union', children: [node] } });
const button = (page, name) => page.getByRole('button', { name, exact: true }), row = (page, name) => page.locator('.draw-row').and(page.getByRole('group', { name, exact: true })), state = page => page.evaluate(() => { const { S, core } = window.__gw; return { undo: S.undo.length, arrays: S.glyph.layers.map(l => !!l.node.children[0].array || !!l.node.array), ink: S.glyph.layers.map(l => l.node.children.length) }; });
async function boot(page) { await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready); await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 'g.json', 'replace'); window.__gw.loadGlyph(0); }, { name: 'one', group: 'Shapes', weight: 1.4, layers: [layer(line('plain', 20)), layer(line('air', 4, { array: ARRAY })), layer(line('steam', 5, { array: ARRAY }))] }); await button(page, 'Layers').tap(); }
async function slide(page, name, by) { const r = await row(page, name).boundingBox(), x = r.x + r.width * .7, y = r.y + 28; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 10, y + 2); for (let i = 1; i <= 6; i++) await page.mouse.move(x - 10 - by * i / 6, y + 2); await page.waitForTimeout(120); await page.mouse.move(x - 11 - by, y + 2); await page.mouse.up(); await page.waitForTimeout(250); }

test('a row with an Array shows Duplicate, -sm, Flatten and Delete, all easy to hit', async ({ page }) => {
  await boot(page); await slide(page, 'air', 150); const names = await page.locator('.draw-slide button').evaluateAll(all => all.map(e => e.getAttribute('aria-label') || e.textContent.trim())); expect(names).toEqual(['Duplicate air', '-sm version of this icon', 'Flatten air', 'Delete air']);
  const list = await page.locator('#drawRows').boundingBox(); let right = 0; for (const name of names) { const b = await button(page, name).boundingBox(); expect(b.width).toBeGreaterThanOrEqual(44); expect(b.height).toBeGreaterThanOrEqual(44); expect(b.x).toBeGreaterThanOrEqual(right - .5); right = b.x + b.width; } expect(right).toBeLessThanOrEqual(list.x + list.width + .5);
});
test('Flatten works on the slid row only, in one undo step', async ({ page }) => {
  await boot(page); await page.evaluate(() => { const w = window.__gw; w.setTool('select'); w.S.sel = [{ l: 2, p: [0] }]; w.refresh(true); }); const { undo } = await state(page); await slide(page, 'air', 150); await button(page, 'Flatten air').tap(); const now = await state(page); expect(now.arrays).toEqual([false, false, true]); expect(now.undo).toBe(undo + 1); await expect(page.locator('.draw-slide')).toHaveCount(0);
  await button(page, 'Undo').tap(); expect((await state(page)).arrays).toEqual([false, true, true]);
});
test('a plain shape has no Flatten, and a full slide still deletes', async ({ page }) => {
  await boot(page); await slide(page, 'plain', 110); await expect(page.locator('.draw-slide button')).toHaveCount(3); await expect(button(page, 'Flatten plain')).toHaveCount(0); await slide(page, 'air', 330); await expect(row(page, 'air')).toHaveCount(0);
});
test('the keyboard walks through all of them', async ({ page }) => {
  await boot(page); await button(page, 'Select air').focus(); await page.keyboard.press('ArrowLeft'); await expect(button(page, 'Duplicate air')).toBeFocused(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await expect(button(page, 'Flatten air')).toBeFocused(); await page.keyboard.press('Enter'); expect((await state(page)).arrays).toEqual([false, false, true]);
});
