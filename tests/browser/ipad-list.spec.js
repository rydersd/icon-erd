import { test, expect } from '@playwright/test';

// TOUCH-02 step 2: the icon list of the draw layout.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const pen = (pts, closed = false) => ({ shape: 'pen', closed, pts: pts.map(([x, y]) => ({ x, y })) });
const BOX = pen([[5, 5], [19, 5], [19, 15], [5, 15]], true), LINE = pen([[5, 20], [19, 20]]);
const icon = (name, children, more = {}) => ({ name, group: 'Tools', weight: 1.6, layers: [{ id: 'a', name: 'a', paint: 'stroke', node: { op: 'union', children } }], ...more });
const todo = (name, more = {}) => icon(name, [], { redrawReference: { layers: [{ id: 'r', paint: 'stroke', node: BOX }] }, ...more });
const ICONS = [icon('airbrush', [BOX]), todo('bucket with a very long name that needs three lines to read'), icon('crop', [LINE]), todo('dodge'), todo('eraser', { redrawReference: undefined }), icon('fill', [BOX], { group: 'Windows', tags: ['paint'] })];
async function boot(page, icons = ICONS) {
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify(source), 'list.json', 'replace'); window.__gw.loadGlyph(window.__gw.idx(source[0].name)); }, icons);
}
const button = (page, name) => page.getByRole('button', { name, exact: true });
const sheet = page => page.getByRole('dialog', { name: 'Icons', exact: true });
const tiles = page => sheet(page).locator('button[data-icon]');
const names = page => tiles(page).evaluateAll(all => all.map(e => e.dataset.icon.split(' ')[0]));
const current = page => page.evaluate(() => window.__gw.S.glyph.name.split(' ')[0]);
const draw = page => page.evaluate(node => { const g = window.__gw; g.S.glyph.layers[0].node.children.push(node); g.commit(); g.refresh(true); }, LINE);

test('the list opens on the icons still to draw, with full names and the original in cyan', async ({ page }) => {
  await boot(page); await expect(sheet(page)).toBeHidden(); await button(page, 'Icon list').tap(); await expect(sheet(page)).toBeVisible();
  await expect(button(page, 'To draw')).toHaveAttribute('aria-pressed', 'true'); expect(await names(page)).toEqual(['bucket', 'dodge', 'eraser']); await expect(sheet(page)).toContainText('3 of 6 drawn');
  const long = tiles(page).first(); await expect(long).toHaveText(ICONS[1].name); expect(await long.locator('span').evaluate(e => e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth)).toBe(true);
  await expect(long.locator('svg [stroke="var(--redraw-reference)"]')).toHaveCount(1); await expect(tiles(page).nth(2)).toContainText('No original');
  await button(page, 'Drawn').tap(); expect(await names(page)).toEqual(['airbrush', 'crop', 'fill']); await expect(tiles(page).first().locator('svg path').first()).toBeAttached(); await expect(tiles(page).first()).toHaveAttribute('aria-current', 'true');
  await button(page, 'All').tap(); expect(await names(page)).toHaveLength(6);
});

test('tapping an icon opens it and closes the list; tapping beside the list closes it without drawing', async ({ page }) => {
  await boot(page); await button(page, 'Icon list').tap(); await tiles(page).nth(1).tap(); await expect(sheet(page)).toBeHidden(); expect(await current(page)).toBe('dodge');
  await page.locator('#drawName').tap(); await expect(sheet(page)).toBeVisible(); const before = await page.evaluate(() => JSON.stringify(window.__gw.S.lib)); await page.touchscreen.tap(700, 400); await expect(sheet(page)).toBeHidden();
  expect(await page.evaluate(() => JSON.stringify(window.__gw.S.lib))).toBe(before); expect(await current(page)).toBe('dodge');
});

test('Next goes to the next icon still to draw, and Previous back to the one just left', async ({ page }) => {
  await boot(page); await button(page, 'Next icon').tap(); expect(await current(page)).toBe('bucket'); await draw(page);
  await button(page, 'Next icon').tap(); expect(await current(page)).toBe('dodge'); await button(page, 'Previous icon').tap(); expect(await current(page)).toBe('bucket');
  await button(page, 'Next icon').tap(); await button(page, 'Next icon').tap(); expect(await current(page)).toBe('eraser'); await draw(page);
  await button(page, 'Next icon').tap(); expect(await current(page)).toBe('dodge'); await draw(page); // round to the one that was passed over
  await button(page, 'Next icon').tap(); expect(await current(page)).toBe('eraser'); // all drawn: Next goes through everything
});

test('the filter also sets where Next goes, and is remembered', async ({ page }) => {
  await boot(page); await button(page, 'Icon list').tap(); await button(page, 'Drawn').tap(); await tiles(page).first().tap(); await button(page, 'Next icon').tap(); expect(await current(page)).toBe('crop');
  await page.evaluate(() => window.__gw.flushSaves()); await page.reload(); await page.waitForFunction(() => window.__gw?.ready); await button(page, 'Icon list').tap(); await expect(button(page, 'Drawn')).toHaveAttribute('aria-pressed', 'true');
});

test('search looks in every icon, whatever the filter, by name and tag', async ({ page }) => {
  await boot(page); await button(page, 'Icon list').tap(); const search = page.getByRole('searchbox', { name: 'Search icons' });
  await expect(search).not.toBeFocused(); await search.fill('paint'); expect(await names(page)).toEqual(['fill']); await search.fill('CRO'); expect(await names(page)).toEqual(['crop']);
  await search.fill('zebra'); expect(await names(page)).toEqual([]); await expect(sheet(page)).toContainText('No icon matches'); await search.fill(''); expect(await names(page)).toEqual(['bucket', 'dodge', 'eraser']);
});

test('every control in the list is at least 44 px and only the icons scroll', async ({ page }) => {
  await boot(page, Array.from({ length: 200 }, (_, i) => todo(`icon ${i}`))); await button(page, 'Icon list').tap();
  const small = await sheet(page).evaluate(e => [...e.querySelectorAll('button,input')].filter(b => b.offsetParent).filter(b => { const r = b.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).length); expect(small).toBe(0);
  const list = page.locator('#drawTiles'); expect(await list.evaluate(e => [e.scrollHeight > e.clientHeight, e.scrollWidth <= e.clientWidth])).toEqual([true, true]); expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight)).toBe(true);
  expect(await tiles(page).evaluateAll(all => all.filter(e => e.querySelector('svg path')).length)).toBeLessThan(80); // pictures are made as they come into view
  await list.evaluate(e => e.scrollTo(0, e.scrollHeight)); await expect(tiles(page).last().locator('svg path').first()).toBeAttached();
  await page.evaluate(() => window.__gw.loadGlyph(150)); await button(page, 'Icon list').tap(); await button(page, 'Icon list').tap(); await expect(sheet(page).locator('[aria-current="true"]')).toBeInViewport();
});

test('Escape and All tools close the list', async ({ page }) => {
  await boot(page); await button(page, 'Icon list').tap(); await page.keyboard.press('Escape'); await expect(sheet(page)).toBeHidden(); expect(await page.evaluate(() => window.__gw.S.tool)).toBe('pen');
  await button(page, 'Icon list').tap(); await button(page, 'All tools').tap(); await expect(sheet(page)).toBeHidden(); await button(page, 'Draw layout').tap(); await expect(sheet(page)).toBeHidden();
});

test('the keyboard cannot reach the canvas behind the list', async ({ page }) => {
  await boot(page); await button(page, 'Object').tap(); await button(page, 'Icon list').tap(); await page.keyboard.press('p'); await button(page, 'Next icon').focus(); await page.keyboard.press('p'); expect(await page.evaluate(() => window.__gw.S.tool)).toBe('select'); await expect(sheet(page)).toBeVisible();
  await tiles(page).last().focus(); await page.keyboard.press('Tab'); await expect(sheet(page)).toBeHidden();
});

test('without IntersectionObserver the editor starts and the list shows its pictures', async ({ page }) => {
  await page.addInitScript(() => { delete window.IntersectionObserver; }); await boot(page); await button(page, 'Icon list').tap(); await expect(tiles(page).first().locator('svg path')).toHaveCount(1);
});
