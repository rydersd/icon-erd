import { test, expect } from '@playwright/test';

// Variants under an icon: numbered save slots, tap to save or show, hold to save over.
const IPAD = { width: 1194, height: 750 }, PORTRAIT = { width: 834, height: 1110 };
const rect = (w, more = {}) => ({ shape: 'rect', x: 2, y: 2, w, h: 4, ...more });
const icon = (name, w, more = {}) => ({ name, group: 'Shapes', weight: 1.6, layers: [{ id: 'a', name: 'a', paint: 'stroke', node: { op: 'union', children: [rect(w)] } }], ...more });
async function boot(page, icons = [icon('one', 5), icon('two', 6)], more = {}) {
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async text => { await window.__gw.importLibraryText(text, 'variants.json', 'replace'); window.__gw.loadGlyph(0); }, JSON.stringify({ format: 'glyph-workbench-library', version: 1, glyphs: icons, ...more }));
}
const strip = page => page.getByRole('group', { name: 'Variants', exact: true });
const slot = (page, n) => strip(page).locator(`[data-variant="${n - 1}"]`);
const now = page => strip(page).locator('[data-variant="now"]');
const width = page => page.evaluate(() => window.__gw.S.glyph.layers[0].node.children[0].w);
const draw = (page, w) => page.evaluate(w => { const { S, commit, refresh } = window.__gw; S.glyph.layers[0].node.children[0].w = w; commit(); refresh(true); }, w);
const hold = async (page, n, ms = 650) => { const box = await slot(page, n).boundingBox(); await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up(); };
const filled = page => strip(page).locator('[data-variant][data-filled]').evaluateAll(tiles => tiles.map(tile => tile.dataset.variant));
const reload = async page => { await page.evaluate(() => window.__gw.flushSaves()); await page.reload(); await page.waitForFunction(() => window.__gw?.ready); };

for (const [name, viewport, touch] of [['full editor', { width: 1500, height: 1000 }, false], ['iPad landscape', IPAD, true], ['iPad portrait', PORTRAIT, true]]) test.describe(name, () => {
  test.use({ viewport, hasTouch: touch });
  test('the strip sits under the drawing, with Now and seven slots', async ({ page }) => {
    await boot(page);
    await expect(strip(page).locator('[data-variant]')).toHaveCount(8); await expect(strip(page).getByRole('button')).toHaveCount(9); await expect(now(page)).toHaveAttribute('aria-pressed', 'true');
    const canvas = await page.locator('#canvas').boundingBox(), band = await strip(page).boundingBox(), tiles = await strip(page).getByRole('button').evaluateAll(all => all.map(tile => { const { width, height, right } = tile.getBoundingClientRect(); return { width, height, inside: right <= innerWidth }; }));
    expect(band.y).toBeGreaterThanOrEqual(canvas.y + canvas.height - 1); expect(band.y + band.height).toBeLessThanOrEqual(viewport.height);
    for (const tile of tiles) { expect(tile.width).toBeGreaterThanOrEqual(44); expect(tile.height).toBeGreaterThanOrEqual(44); expect(tile.inside).toBe(true); }
  });
});

test('a tap saves in an empty slot and shows a filled one, and changes stay out of the saved drawing', async ({ page }) => {
  await boot(page); await slot(page, 1).click(); expect(await filled(page)).toEqual(['0']); await expect(slot(page, 1)).toHaveAttribute('aria-pressed', 'true'); await expect(slot(page, 1).locator('svg')).toBeVisible();
  await draw(page, 9); await expect(now(page)).toHaveAttribute('aria-pressed', 'true'); await expect(slot(page, 1)).toHaveAttribute('aria-pressed', 'false');
  await slot(page, 1).click(); expect(await width(page)).toBe(5); await expect(now(page)).toBeEnabled();
  await now(page).click(); expect(await width(page)).toBe(9); await expect(now(page)).toHaveAttribute('aria-pressed', 'true');
  await slot(page, 3).click(); expect(await filled(page)).toEqual(['0', '2']); await expect(now(page)).toBeDisabled();
});

test('holding saves over a slot, a short press only shows it, and Undo takes each step back', async ({ page }) => {
  await boot(page); await slot(page, 1).click(); await draw(page, 9);
  await hold(page, 1); expect(await width(page)).toBe(9); await expect(slot(page, 1)).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => document.querySelector('#undoBtn').click()); await expect(now(page)).toHaveAttribute('aria-pressed', 'true'); await slot(page, 1).click(); expect(await width(page)).toBe(5);
  await page.evaluate(() => document.querySelector('#undoBtn').click()); expect(await width(page)).toBe(9);
  await hold(page, 1, 150); expect(await width(page)).toBe(5);
  await now(page).click(); await slot(page, 1).focus(); await page.keyboard.press('Shift+Enter'); expect(await width(page)).toBe(9); await expect(slot(page, 1)).toHaveAttribute('aria-pressed', 'true');
});

test('a finger holds and taps on the iPad', async ({ browser }) => {
  const page = await (await browser.newContext({ viewport: IPAD, hasTouch: true })).newPage(); await boot(page);
  await slot(page, 1).tap(); await draw(page, 9); const client = await page.context().newCDPSession(page), box = await slot(page, 1).boundingBox(), at = { x: box.x + 20, y: box.y + 20 };
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] }); await page.waitForTimeout(650); await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(slot(page, 1)).toHaveAttribute('aria-pressed', 'true'); expect(await width(page)).toBe(9); await page.context().close();
});

test('a line being drawn is finished before the drawing is saved', async ({ page }) => {
  await boot(page); await page.evaluate(() => window.__gw.setTool('pen')); const box = await page.locator('#canvas').boundingBox();
  for (const [x, y] of [[.3, .6], [.7, .7]]) await page.mouse.click(box.x + box.width * x, box.y + box.height * y);
  await slot(page, 1).click(); await draw(page, 9); await slot(page, 1).click();
  expect(await page.evaluate(() => JSON.stringify(window.__gw.S.glyph.layers).match(/"shape":"pen"/g)?.length)).toBe(1);
});

test('each icon has its own variants, and they last through a reload, a rename, Revert and deleting', async ({ page }) => {
  await boot(page); await slot(page, 1).click(); await draw(page, 9); await slot(page, 1).click();
  await page.evaluate(() => window.__gw.loadGlyph(1)); expect(await filled(page)).toEqual([]);
  await page.evaluate(() => window.__gw.loadGlyph(0)); await reload(page);
  expect(await filled(page)).toEqual(['0']); expect(await width(page)).toBe(5); await now(page).click(); expect(await width(page)).toBe(9);
  await page.evaluate(() => { const { S, commit, refresh } = window.__gw; S.glyph.name = 'uno'; commit(); refresh(true); }); await reload(page); await page.evaluate(() => window.__gw.loadGlyph(window.__gw.idx('uno'))); expect(await filled(page)).toEqual(['0']);
  await page.evaluate(() => window.__gw.revert()); expect(await width(page)).toBe(5); expect(await filled(page)).toEqual(['0']);
  await page.evaluate(async () => { document.querySelector('.lib-item[data-name="uno"]').click(); document.querySelector('#deleteIconsBtn').click(); }); await expect.poll(() => page.evaluate(() => window.__gw.idx('uno'))).toBe(-1);
  await reload(page); await page.evaluate(() => document.querySelector('#restoreIconsBtn').click()); await page.locator('.deleted-icon-card input').first().check(); await page.getByRole('button', { name: /^Restore selected/ }).click();
  await expect.poll(() => page.evaluate(() => window.__gw.idx('uno'))).toBeGreaterThan(-1); await page.evaluate(() => window.__gw.loadGlyph(window.__gw.idx('uno'))); expect(await filled(page)).toEqual(['0']);
});

test('dragging through the history keeps the variants saved since', async ({ page }) => {
  await boot(page); await draw(page, 9); await slot(page, 1).click(); await draw(page, 11);
  const scrub = async position => page.evaluate(position => { const range = document.querySelector('#historyScrubber, [aria-label="Icon history"]'); range.value = position; range.dispatchEvent(new Event('input', { bubbles: true })); range.dispatchEvent(new Event('change', { bubbles: true })); }, position);
  await scrub(0); expect(await width(page)).toBe(5); expect(await filled(page)).toEqual(['0']);
  await slot(page, 1).click(); expect(await width(page)).toBe(9);
});

test('the library file carries variants to another browser, and SVG leaves them out', async ({ page, browser }) => {
  await boot(page); await slot(page, 2).click(); await draw(page, 9);
  const text = await page.evaluate(() => { document.querySelector('#expJson').click(); return document.querySelector('#ioText').value; });
  expect(await page.evaluate(() => window.__gw.core.toSVG(window.__gw.S.glyph))).not.toContain('variant');
  const other = await (await browser.newContext()).newPage(); await other.goto('/'); await other.waitForFunction(() => window.__gw?.ready);
  await other.evaluate(async text => { await window.__gw.importLibraryText(text, 'one.json', 'replace'); window.__gw.loadGlyph(0); }, text);
  expect(await filled(other)).toEqual(['1']); expect(await width(other)).toBe(9); await reload(other); await slot(other, 2).click(); expect(await width(other)).toBe(5); await other.context().close();
});

test('a variant comes back with the colors and the component of today', async ({ page }) => {
  const color = hex => ({ name: 'Brand', source: { name: 'brand.json', document: { icon: { $type: 'color', main: { $value: hex } } } }, bindings: {}, values: {} });
  const node = { op: 'union', children: [rect(5, { component: { id: 'part', name: 'Part', origin: [2, 2], scale: 1 } })] }, paint = { color: '#111111', colorToken: 'icon.main' };
  await boot(page, [icon('one', 5, { layers: [{ id: 'a', name: 'a', paint: 'fill', ...paint, node }] }), icon('two', 5, { layers: [{ id: 'a', name: 'a', paint: 'fill', node }] })]);
  await slot(page, 1).click(); await page.evaluate(() => { const { S, commit, refresh } = window.__gw; S.glyph.layers = [{ id: 'b', name: 'b', paint: 'fill', node: { op: 'union', children: [{ shape: 'circle', cx: 8, cy: 8, r: 3 }] } }]; commit(); refresh(true); });
  await page.evaluate(() => { const { S, commit, refresh, loadGlyph } = window.__gw; loadGlyph(1); S.glyph.layers[0].node.children[0].w = 12; commit(); refresh(true); loadGlyph(0); });
  await page.evaluate(properties => { window.__gw.S.libraryProperties = properties; }, color('#00ff00'));
  await slot(page, 1).click(); expect(await width(page)).toBe(12); expect(await page.evaluate(() => window.__gw.S.glyph.layers[0].color)).toBe('#00ff00');
  expect(await page.evaluate(() => window.__gw.S.lib[1].layers[0].node.children[0].w)).toBe(12);
});

test('the strip stays out of the way while a picture is placed', async ({ page }) => {
  await page.setViewportSize(IPAD); await boot(page); await page.evaluate(() => { localStorage.setItem('gw-layout', 'draw'); }); await page.reload(); await page.waitForFunction(() => window.__gw?.ready);
  const paste = page.locator('[data-draw="paste"]'); if (await paste.isVisible()) { await paste.click(); await expect(strip(page)).toBeHidden(); }
});

test('with seven variants of a detailed icon, saving, showing and drawing each take at most 60 ms, and drawing is no slower than without', async ({ page }) => {
  const many = Array.from({ length: 8 }, (_, i) => ({ shape: 'pen', closed: false, pts: Array.from({ length: 12 }, (_, k) => ({ x: 1 + k * 1.9, y: 2 + i * 2.4 + k % 3 * .4, in: [-.2, 0], out: [.2, 0] })) }));
  await boot(page, [icon('one', 5, { layers: [{ id: 'a', name: 'a', paint: 'stroke', node: { op: 'union', children: [rect(5)] } }, ...many.map((node, i) => ({ id: `l${i}`, name: `l${i}`, paint: 'stroke', node: { op: 'union', children: [node] } }))] })]);
  const times = await page.evaluate(async () => {
    const { S, commit, refresh } = window.__gw, tile = n => document.querySelector(`[data-variant="${n}"]`), out = { plain: [], save: [], show: [], draw: [] };
    const time = async (kind, run) => { await new Promise(done => setTimeout(done, 30)); const start = performance.now(); run(); out[kind].push(performance.now() - start); };
    const change = w => { S.glyph.layers[0].node.children[0].w = w; commit(); refresh(true); };
    for (let i = 0; i < 7; i++) await time('plain', () => change(6 + i / 10));
    for (let i = 0; i < 7; i++) { change(8 + i / 10); await time('save', () => tile(i).click()); }
    for (let i = 0; i < 7; i++) await time('show', () => tile(i).click());
    for (let i = 0; i < 7; i++) await time('draw', () => change(10 + i / 10));
    const mid = list => list.sort((a, b) => a - b)[3]; return Object.fromEntries(Object.entries(out).map(([kind, list]) => [kind, +mid(list).toFixed(1)]));
  });
  console.log(`median ms: ${JSON.stringify(times)}`);
  for (const kind of ['save', 'show', 'draw']) expect(times[kind], kind).toBeLessThanOrEqual(60);
  expect(times.draw).toBeLessThanOrEqual(times.plain + 10);
});
