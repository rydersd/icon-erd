import { test, expect } from '@playwright/test';

// The Thickness slider of the draw layout: multiples of 0.25 for the selected shapes.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const line = (name, y) => ({ shape: 'pen', name, closed: false, pts: [{ x: 4, y }, { x: 20, y }] });
const icon = { name: 'one', group: 'Shapes', weight: 1.6, layers: [{ id: 'l0', name: 'Layer 1', paint: 'stroke', node: { op: 'union', children: [line('a', 5), line('b', 12), line('c', 19)] } }] };
async function boot(page) { await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready); await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 't.json', 'replace'); window.__gw.loadGlyph(0); }, icon); }
const pick = (page, ...at) => page.evaluate(at => { const w = window.__gw; w.setTool('select'); w.S.sel = at; w.refresh(true); }, at), slider = page => page.locator('[data-slider="weight"]'), number = page => page.getByRole('spinbutton', { name: 'Thickness', exact: true });
const widths = page => page.evaluate(() => Object.fromEntries(window.__gw.S.glyph.layers.flatMap(l => l.node.children.map(n => [n.name, l.strokeWidth ?? null])))), steps = page => page.evaluate(() => window.__gw.S.undo.length);
async function slide(page, by) { const box = await slider(page).locator('.slider-field').boundingBox(), y = box.y + box.height / 2, x = box.x + 30, seen = []; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 5, y); for (let i = 1; i <= 12; i++) { await page.mouse.move(x + 5 + by * i / 12, y); seen.push(+await number(page).inputValue()); } await page.mouse.up(); return seen; }

test('a drag goes over multiples of 0.25 for the selected shape only, in one undo step', async ({ page }) => {
  await boot(page); await expect(slider(page)).toBeHidden(); await pick(page, { l: 0, p: [1] }); await expect(number(page)).toHaveValue('1.6'); const n = await steps(page), seen = await slide(page, 60);
  for (const value of seen.filter(value => value !== 1.6)) expect(value * 4 % 1).toBe(0); expect(new Set(seen).size).toBeGreaterThan(4); const now = await widths(page); expect(now).toEqual({ a: null, b: seen.at(-1), c: null }); expect(now.b).toBeGreaterThan(2.25); expect(await steps(page)).toBe(n + 1); await page.getByRole('button', { name: 'Undo', exact: true }).tap(); expect(await widths(page)).toEqual({ a: null, b: null, c: null });
});
test('arrow keys go to the next multiple, any number can be typed, and the ends hold', async ({ page }) => {
  await boot(page); await pick(page, { l: 0, p: [1] }); await number(page).focus(); await page.keyboard.press('ArrowUp'); expect((await widths(page)).b).toBe(1.75); await page.keyboard.press('ArrowUp'); expect((await widths(page)).b).toBe(2); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); expect((await widths(page)).b).toBe(1.5);
  await number(page).tap(); await number(page).fill('1.4'); await page.keyboard.press('Enter'); expect((await widths(page)).b).toBe(1.4); await number(page).focus(); await page.keyboard.press('ArrowDown'); expect((await widths(page)).b).toBe(1.25); await number(page).tap(); await number(page).fill('0'); await page.keyboard.press('Enter'); expect((await widths(page)).b).toBe(.25); await number(page).tap(); await number(page).fill('6'); await page.keyboard.press('Enter'); expect((await widths(page)).b).toBe(6); await expect(slider(page).locator('.slider-field small').last()).toHaveText('6'); await number(page).tap(); await number(page).fill('20'); await page.keyboard.press('Enter'); expect((await widths(page)).b).toBe(8);
});
test('a double tap on the name follows the icon again, and several shapes change together', async ({ page }) => {
  await boot(page); await pick(page, { l: 0, p: [0] }, { l: 0, p: [2] }); await number(page).focus(); await page.keyboard.press('ArrowUp'); expect(await widths(page)).toEqual({ a: 1.75, b: null, c: 1.75 }); const name = slider(page).locator('.slider-name'); await name.tap(); await name.tap(); expect(await widths(page)).toEqual({ a: null, b: null, c: null }); await expect(number(page)).toHaveValue('1.6');
});
for (const [width, height] of [[1376, 1000], [1194, 750], [1032, 1300], [834, 1110]]) test(`the slider fits at ${width} wide`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await boot(page); await pick(page, { l: 0, p: [1] }); const r = await slider(page).boundingBox(), room = await page.locator('#drawSelection').boundingBox(); expect(r.width).toBeGreaterThan(150); expect(r.height).toBeGreaterThanOrEqual(44); expect(r.x).toBeGreaterThanOrEqual(room.x); expect(r.x + r.width).toBeLessThanOrEqual(room.x + room.width + .5);
});
