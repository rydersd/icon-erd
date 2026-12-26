import { test, expect } from '@playwright/test';

// A second color in the draw layout: Line and Fill each have a color, and Accent comes from the design system.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const box = (name, x, y, s) => ({ shape: 'pen', name, closed: true, pts: [[x, y], [x + s, y], [x + s, y + s], [x, y + s]].map(([a, b]) => ({ x: a, y: b })) }), line = (name, y) => ({ shape: 'pen', name, closed: false, pts: [{ x: 4, y }, { x: 20, y }] }), layer = (node, more = {}) => ({ id: node.name, name: node.name, paint: 'stroke', node: { op: 'union', children: [node] }, ...more });
const icon = { name: 'one', group: 'Shapes', weight: 1.6, layers: [layer(box('drop', 4, 4, 8)), layer(box('cap', 14, 4, 5), { paint: 'both' }), layer(line('wave', 20))] }, TOKENS = { icon: { $type: 'color', default: { $value: '#e6e6e6' }, heat: { $value: '#ff570a' }, accent: { $value: '#ff7900' } } };
const button = (page, name) => page.getByRole('button', { name, exact: true }), row = page => page.locator('[data-draw="color"]'), strip = page => page.getByRole('group', { name: 'Color options' }), swatch = (page, name) => strip(page).getByRole('button', { name, exact: true }), part = (page, name) => strip(page).getByRole('radio', { name: new RegExp(`^${name}`) });
async function boot(page, tokens = TOKENS) { await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready); await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 't.json', 'replace'); window.__gw.loadGlyph(0); }, icon); if (tokens) await page.locator('#tokensFile').setInputFiles({ name: 'app.tokens.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(tokens)) }); }
const pick = (page, ...names) => page.evaluate(names => { const w = window.__gw; w.setTool('select'); w.S.sel = names.map(name => ({ l: w.S.glyph.layers.findIndex(l => l.name === name), p: [0] })); w.refresh(true); }, names);
const state = page => page.evaluate(() => { const { S } = window.__gw; return { undo: S.undo.length, paint: Object.fromEntries(S.glyph.layers.map(l => [l.name, l.paint])) }; });
/** what is drawn for a layer: in the large real-size preview */
const seen = (page, i) => page.locator('#drawLight svg').last().evaluate((svg, i) => { const path = svg.querySelectorAll('path')[i], color = key => path.getAttribute(key); return [color('stroke'), color('fill')]; }, i);

test('an accent area behind a normal line: Fill, then Accent, in one undo step', async ({ page }) => {
  await boot(page); await pick(page, 'drop'); await row(page).tap(); await expect(part(page, 'Line')).toBeChecked(); await part(page, 'Fill').tap(); await expect(part(page, 'Fill')).toBeChecked(); const { undo } = await state(page); await swatch(page, 'Accent').tap(); const now = await state(page); expect(now.paint.drop).toBe('both'); expect(now.undo).toBe(undo + 1);
  const [stroke, fill] = await seen(page, 0); expect(fill).toBe('#ff7900'); expect(stroke).not.toBe('#ff7900'); await expect(row(page)).toHaveText('2 colors'); expect(await page.evaluate(() => [...document.querySelectorAll('#gLayers *')].some(el => /#ff7900|rgb\(255, 121, 0\)/i.test(el.getAttribute('fill') + getComputedStyle(el).fill)))).toBe(true);
  await swatch(page, 'None').tap(); expect((await state(page)).paint.drop).toBe('stroke'); await button(page, 'Undo').tap(); await button(page, 'Undo').tap(); expect((await state(page)).paint.drop).toBe('stroke'); await expect(row(page)).toHaveText('Automatic');
});
test('Accent is second, then the other tokens, Custom and None; None only where one part is left', async ({ page }) => {
  await boot(page); await pick(page, 'drop'); await row(page).tap(); const names = () => strip(page).locator('[data-color]:visible, [data-color-token]:visible, .draw-color-custom:visible').evaluateAll(all => all.sort((a, b) => a.getBoundingClientRect().x - b.getBoundingClientRect().x).map(e => e.getAttribute('aria-label') || e.textContent.trim()));
  expect(await names()).toEqual(['Automatic', 'Accent', 'Default', 'Heat', 'Custom']); await part(page, 'Fill').tap(); expect(await names()).toEqual(['Automatic', 'Accent', 'Default', 'Heat', 'Custom', 'None']); await swatch(page, 'Heat').tap(); await part(page, 'Line').tap(); await swatch(page, 'None').tap(); expect((await state(page)).paint.drop).toBe('fill'); await part(page, 'Fill').tap(); await expect(swatch(page, 'None')).toBeHidden();
});
test('a solid opens on Fill and keeps one color, until its line gets its own', async ({ page }) => {
  await boot(page); await pick(page, 'cap'); await row(page).tap(); await expect(part(page, 'Fill')).toBeChecked(); await swatch(page, 'Accent').tap(); expect(await seen(page, 1)).toEqual(['#ff7900', '#ff7900']); await expect(row(page)).toHaveText('Accent'); await part(page, 'Line').tap(); await swatch(page, 'Heat').tap(); expect(await seen(page, 1)).toEqual(['#ff570a', '#ff7900']); await expect(row(page)).toHaveText('2 colors');
});
test('Outline and Solid in the rail go on working with an accent', async ({ page }) => {
  await boot(page); await pick(page, 'drop'); await row(page).tap(); await swatch(page, 'Accent').tap(); await page.locator('.draw-rail [data-draw="solid"]').tap(); expect(await seen(page, 0)).toEqual(['#ff7900', '#ff7900']); await part(page, 'Line').tap(); await swatch(page, 'Heat').tap(); await page.locator('.draw-rail [data-draw="solid"]').tap(); const [stroke, fill] = await seen(page, 0); expect([stroke, fill]).toEqual(['#ff570a', 'none']);
});
test('an open path has only a line', async ({ page }) => { await boot(page); await pick(page, 'wave'); await row(page).tap(); await expect(part(page, 'Fill')).toBeDisabled(); await swatch(page, 'Accent').tap(); expect((await seen(page, 2))[0]).toBe('#ff7900'); });
test('shapes that differ show a dash, and a color sets that part on all of them', async ({ page }) => {
  await boot(page); await pick(page, 'drop'); await row(page).tap(); await part(page, 'Fill').tap(); await swatch(page, 'Heat').tap(); await pick(page, 'drop', 'cap'); await expect(row(page)).toHaveText('Mixed'); await part(page, 'Fill').tap(); await expect(part(page, 'Fill')).toHaveAccessibleName(/Mixed/); const { undo } = await state(page); await swatch(page, 'Accent').tap(); expect((await seen(page, 0))[1]).toBe('#ff7900'); expect((await seen(page, 1))[1]).toBe('#ff7900'); expect((await state(page)).undo).toBe(undo + 1);
});
test('without a tokens file Accent is still there, and follows a file that is linked later', async ({ page }) => {
  await boot(page, null); await pick(page, 'drop'); await row(page).tap(); await expect(strip(page)).toContainText('No color tokens.'); await part(page, 'Fill').tap(); await swatch(page, 'Accent').tap(); expect((await seen(page, 0))[1]).toMatch(/^#[0-9a-f]{6}$/); await page.locator('#tokensFile').setInputFiles({ name: 'app.tokens.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(TOKENS)) }); await expect.poll(async () => (await seen(page, 0))[1]).toBe('#ff7900');
});
test('the app brings the colors of the design system along; the site does not ask for them', async ({ page }) => {
  let asked = 0; await page.route('**/design-tokens.json', route => { asked++; return route.fulfill({ json: TOKENS }); }); await boot(page, null); expect(asked).toBe(0);
  await page.addInitScript(() => { window.iconApp = { name: 'Spurious Icon', open: async () => [], save: async () => {} }; }); await boot(page, null); await pick(page, 'drop'); await row(page).tap(); await expect(swatch(page, 'Heat')).toBeVisible(); await expect(strip(page)).not.toContainText('No color tokens.'); expect(await page.evaluate(() => window.__gw.S.libraryProperties?.source ?? null)).toBe(null);
});
test('one color appears in the previews only for an icon with a second color, with the area lighter', async ({ page }) => {
  await boot(page); await expect(page.locator('#drawMono')).toBeHidden(); await pick(page, 'drop'); await row(page).tap(); await part(page, 'Fill').tap(); await swatch(page, 'Accent').tap(); await expect(page.locator('#drawMono')).toBeVisible(); await expect(page.locator('#drawMono svg').last().locator('path').first()).toHaveAttribute('fill-opacity', '0.35');
});
test('the strip fits upright with many colors: the switch and Done stay, the colors scroll', async ({ page }) => {
  const many = { icon: { $type: 'color', accent: { $value: '#ff7900' }, ...Object.fromEntries(Array.from({ length: 14 }, (_, i) => [`tone${i}`, { $value: `#${(0x112233 + i * 0x0a0a0a).toString(16)}` }])) } }; await page.setViewportSize({ width: 834, height: 1110 }); await boot(page, many); await pick(page, 'drop'); await row(page).tap();
  for (const one of [part(page, 'Line'), part(page, 'Fill'), strip(page).getByRole('button', { name: 'Done' })]) { const b = await one.boundingBox(); expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x + b.width).toBeLessThanOrEqual(834); expect(b.width).toBeGreaterThanOrEqual(44); expect(b.height).toBeGreaterThanOrEqual(43.9); }
  await swatch(page, 'Tone13').scrollIntoViewIfNeeded(); await swatch(page, 'Tone13').tap(); expect((await seen(page, 0))[0]).toMatch(/^#/); const ms = await page.evaluate(async () => { const t = performance.now(); document.querySelector('#drawColors [data-color-token="icon.accent"]').click(); return performance.now() - t; }); expect(ms).toBeLessThan(60);
});
