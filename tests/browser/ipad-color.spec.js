import { test, expect } from '@playwright/test';

// The color of the selected shapes in the draw layout: a color of the app's tokens, a custom one, or Automatic.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const line = (name, y) => ({ shape: 'pen', name, closed: false, pts: [{ x: 4, y }, { x: 20, y }] });
const icon = { name: 'one', group: 'Shapes', weight: 1.6, layers: [{ id: 'l0', name: 'Layer 1', paint: 'stroke', node: { op: 'union', children: [line('a', 5), line('b', 12), line('c', 19)] } }] };
const TOKENS = { icon: { $type: 'color', default: { $value: '#e6e6e6' }, coolAir: { $value: '#3399ff' }, heat: { $value: '#ff570a' } } };
const button = (page, name) => page.getByRole('button', { name, exact: true }), row = page => page.locator('[data-draw="color"]'), strip = page => page.getByRole('group', { name: 'Color options' }), swatch = (page, name) => strip(page).getByRole('button', { name, exact: true });
async function boot(page, tokens = TOKENS, source = icon) {
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready); await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 't.json', 'replace'); window.__gw.loadGlyph(0); }, source);
  if (tokens) await page.locator('#tokensFile').setInputFiles({ name: 'app.tokens.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(tokens)) });
}
const pick = (page, ...names) => page.evaluate(names => { const w = window.__gw; w.setTool('select'); w.S.sel = w.S.glyph.layers.flatMap((layer, l) => layer.node.children.flatMap((node, i) => names.includes(node.name) ? [{ l, p: [i] }] : [])); w.refresh(true); }, names);
const state = page => page.evaluate(() => { const { S } = window.__gw; return { undo: S.undo.length, order: S.glyph.layers.flatMap(l => l.node.children.map(n => n.name)), colors: Object.fromEntries(S.glyph.layers.flatMap(l => l.node.children.map(n => [n.name, [l.colorToken ?? null, l.color ?? null]]))) }; });
const NONE = [null, null], AIR = ['icon.coolAir', '#3399ff'], HEAT = ['icon.heat', '#ff570a'];

test('a color applies to the selected shape only, in one undo step, and the row and the canvas show it', async ({ page }) => {
  await boot(page); await expect(row(page)).toBeHidden(); await pick(page, 'b'); await expect(row(page)).toHaveText('Automatic'); await row(page).tap(); await expect(strip(page)).toBeVisible(); await expect(swatch(page, 'Automatic')).toHaveAttribute('aria-pressed', 'true'); const { undo } = await state(page);
  await swatch(page, 'Cool air').tap(); let now = await state(page); expect(now.colors).toEqual({ a: NONE, b: AIR, c: NONE }); expect(now.order).toEqual(['a', 'b', 'c']); expect(now.undo).toBe(undo + 1); await expect(row(page)).toHaveText('Cool air'); await expect(swatch(page, 'Cool air')).toHaveAttribute('aria-pressed', 'true'); await expect(swatch(page, 'Automatic')).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => [...document.querySelectorAll('#gLayers *')].some(el => /#3399ff|rgb\(51, 153, 255\)/i.test(el.getAttribute('stroke') + getComputedStyle(el).stroke)))).toBe(true); await swatch(page, 'Automatic').tap(); expect((await state(page)).colors.b).toEqual(NONE); await button(page, 'Undo').tap(); expect((await state(page)).colors.b).toEqual(AIR);
});
test('different colors show as Mixed, and one tap gives all of them the same', async ({ page }) => {
  await boot(page); await pick(page, 'a'); await row(page).tap(); await swatch(page, 'Heat').tap(); await pick(page, 'a', 'c'); await expect(row(page)).toHaveText('Mixed'); await expect(strip(page)).toBeVisible(); expect(await strip(page).locator('[aria-pressed="true"]').count()).toBe(0); await swatch(page, 'Cool air').tap(); expect((await state(page)).colors).toEqual({ a: AIR, b: NONE, c: AIR }); expect((await state(page)).order).toEqual(['a', 'b', 'c']);
});
test('what is drawn next is not colored, and tokens with the same last word show their whole name', async ({ page }) => {
  await boot(page, { ...TOKENS, status: { $type: 'color', heat: { $value: '#aa0000' } } }); await pick(page, 'c'); await row(page).tap(); await expect(swatch(page, 'Icon heat')).toBeVisible(); await expect(swatch(page, 'Default')).toBeVisible(); await swatch(page, 'Status heat').tap(); await pick(page); await button(page, 'Draw').tap();
  await page.evaluate(() => { const cv = document.querySelector('#canvas'), m = cv.getScreenCTM(); cv.setPointerCapture = () => {}; const fire = (type, x) => { const q = new DOMPoint(x, 15).matrixTransform(m); cv.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'pen', isPrimary: true, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1, clientX: q.x, clientY: q.y })); }; fire('pointerdown', 5); for (let x = 6; x <= 18; x++) fire('pointermove', x); fire('pointerup', 18); });
  const now = await page.evaluate(() => { const { layers } = window.__gw.S.glyph, top = layers.at(-1); return [layers.flatMap(l => l.node.children).length, top.color ?? null, top.colorToken ?? null]; }); expect(now).toEqual([4, null, null]);
});
test('Custom takes any color and is remembered as a plain color', async ({ page }) => {
  await boot(page); await pick(page, 'c'); await row(page).tap(); const input = strip(page).locator('input[type="color"]'); await expect(input).toHaveAccessibleName('Custom'); const { undo } = await state(page); await input.evaluate(el => { for (const value of ['#112233', '#445566']) { el.value = value; el.dispatchEvent(new Event('input', { bubbles: true })); } el.dispatchEvent(new Event('change', { bubbles: true })); }); const now = await state(page); expect(now.colors.c).toEqual([null, '#445566']); expect(now.undo).toBe(undo + 1); await expect(row(page)).toHaveText('Custom');
  await page.reload(); await page.waitForFunction(() => window.__gw?.ready); expect((await state(page)).colors.c).toEqual([null, '#445566']);
});
test('without color tokens the strip says so and offers to link the file', async ({ page }) => {
  await boot(page, null); await pick(page, 'a'); await row(page).tap(); await expect(strip(page)).toContainText('No color tokens.'); await expect(swatch(page, 'Automatic')).toBeVisible(); const chooser = page.waitForEvent('filechooser'); await strip(page).getByRole('button', { name: 'Link tokens file' }).tap(); await (await chooser).setFiles({ name: 'app.tokens.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(TOKENS)) }); await expect(swatch(page, 'Heat')).toBeVisible(); await expect(strip(page)).not.toContainText('No color tokens.');
});
test('one strip at a time, and it closes with Done or when nothing is selected', async ({ page }) => {
  await boot(page); await pick(page, 'a'); await row(page).tap(); await expect(row(page)).toHaveAttribute('aria-expanded', 'true'); await button(page, 'Align').tap(); await expect(strip(page)).toBeHidden(); await row(page).tap(); await expect(page.locator('#drawAlign')).toBeHidden(); await button(page, 'Mirror').tap(); await expect(strip(page)).toBeHidden(); await row(page).tap(); await strip(page).getByRole('button', { name: 'Done' }).tap(); await expect(strip(page)).toBeHidden(); await row(page).tap(); await pick(page); await expect(strip(page)).toBeHidden();
});
test('many colors fit at every size with targets for a finger, and a change is drawn within 60 ms', async ({ page }) => {
  const many = { icon: { $type: 'color', ...Object.fromEntries(Array.from({ length: 24 }, (_, i) => [`color${i}`, { $value: `#${(i * 9 + 16).toString(16).padStart(2, '0')}88aa` }])) } }; await boot(page, many); await pick(page, 'a'); await row(page).tap();
  for (const [width, height] of [[1376, 1000], [1194, 750], [1032, 1300], [834, 1110]]) { await page.setViewportSize({ width, height }); const bad = await strip(page).evaluate(el => { const room = el.getBoundingClientRect(); return [...el.querySelectorAll('button, label')].filter(b => b.checkVisibility() && !b.closest('[data-colors]')).filter(b => { const r = b.getBoundingClientRect(); return r.width < 43.9 || r.height < 43.9 || r.left < room.left - .5 || r.right > room.right + .5; }).map(b => b.textContent); }); expect(bad, String(width)).toEqual([]); const sizes = await strip(page).locator('[data-colors] button').evaluateAll(all => all.map(b => b.getBoundingClientRect()).filter(r => r.width < 43.9 || r.height < 43.9).length); expect(sizes).toBe(0); }
  await swatch(page, 'Color23').tap(); expect((await state(page)).colors.a[0]).toBe('icon.color23'); const took = await page.evaluate(() => { const t = performance.now(); document.querySelector('[data-colors] button').click(); return performance.now() - t; }); expect(took).toBeLessThan(60);
});
