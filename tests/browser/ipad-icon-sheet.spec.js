import { test, expect } from '@playwright/test';

// Holding an icon in the list, or the canvas, opens a sheet: Copy, Paste, Duplicate, Rename. The list has headings by function or by media.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const pen = pts => ({ shape: 'pen', closed: false, pts: pts.map(([x, y]) => ({ x, y })) }), LINE = pen([[5, 20], [19, 20]]), OTHER = pen([[5, 4], [19, 4]]);
const icon = (name, children, more = {}) => ({ name, group: 'Media', weight: 1.6, layers: [{ id: 'a', name: 'a', paint: 'stroke', node: { op: 'union', children } }], ...more });
const CYAN = { redrawReference: { layers: [{ id: 'r', name: 'r', paint: 'stroke', node: OTHER }] } };
const ICONS = [icon('Airbrush', [], { tags: ['Media: Air'] }), icon('Spray paint', [LINE], { tags: ['Media: Air'], source: { project: 'app', meaning: 'medium.sprayPaint' } }), icon('Watercolor', [OTHER], { tags: ['Media: Watercolor'] }), icon('Undo', [], { group: 'Actions', ...CYAN })];
async function boot(page) {
  await page.addInitScript(() => localStorage.setItem('gw-draw-filter', 'all')); await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify(source), 'l.json', 'replace'); window.__gw.loadGlyph(window.__gw.idx('Watercolor')); }, ICONS);
}
const button = (page, name) => page.getByRole('button', { name, exact: true }), list = page => page.getByRole('dialog', { name: 'Icons', exact: true });
const sheet = page => page.getByRole('menu', { name: 'Icon actions' }), item = (page, name) => sheet(page).getByRole('menuitem', { name: name instanceof RegExp ? name : new RegExp(`^${name}`) });
const tile = (page, name) => list(page).locator(`button[data-icon="${name}"]`).first();
const state = page => page.evaluate(() => { const { S, idx } = window.__gw, ys = g => g.layers.flatMap(l => l.node.children.map(c => c.pts[0].y)); return { open: S.glyph.name, names: S.lib.map(g => g.name), ys: ys(S.glyph), variants: S.glyph.variants?.saved.length || 0, cyan: !!S.glyph.redrawReference, spray: ys(S.lib[idx('Spray paint')] || { layers: [] }) }; });
async function hold(page, target, ms = 650) {
  const box = await target.boundingBox(), at = { x: box.x + box.width / 2, y: box.y + box.height / 2 }, client = await page.context().newCDPSession(page);
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] }); await page.waitForTimeout(ms); await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

test('the list has headings by function, or by media, and a heading folds', async ({ page }) => {
  await boot(page); await button(page, 'Icon list').tap(); const heads = () => list(page).locator('.draw-heading [aria-expanded]').allTextContents();
  expect(await heads()).toEqual(['Actions1', 'Media3']); await button(page, 'Media').tap(); expect(await heads()).toEqual(['Air2', 'Watercolor1', 'Used with any medium1']);
  await list(page).getByRole('button', { name: /^Air/ }).first().tap(); await expect(tile(page, 'Airbrush')).toBeHidden(); await expect(tile(page, 'Watercolor')).toBeVisible();
  await page.reload(); await page.waitForFunction(() => window.__gw?.ready); await button(page, 'Icon list').tap(); await expect(button(page, 'Media')).toHaveAttribute('aria-pressed', 'true');
  for (const box of await list(page).locator('button:visible').evaluateAll(all => all.map(one => { const { width, height } = one.getBoundingClientRect(); return { width, height }; }))) { expect(box.width).toBeGreaterThanOrEqual(44); expect(box.height).toBeGreaterThanOrEqual(44); }
});

test('hold an icon to copy it, hold another to paste: the drawing arrives, and what was there is kept as a variant', async ({ page }) => {
  await boot(page); await button(page, 'Icon list').tap(); await hold(page, tile(page, 'Spray paint')); await expect(sheet(page)).toBeVisible(); await expect(sheet(page)).toContainText('Spray paint'); await expect(item(page, /^Paste/)).toBeDisabled();
  expect((await state(page)).open).toBe('Watercolor'); await item(page, 'Copy').tap(); await expect(sheet(page)).toBeHidden(); await expect(list(page)).toBeVisible();
  await hold(page, tile(page, 'Watercolor')); await item(page, /^Paste “Spray paint”/).tap(); await expect(list(page)).toBeHidden();
  expect(await state(page)).toMatchObject({ open: 'Watercolor', ys: [20], variants: 1, spray: [20] }); await page.locator('[data-variant="0"]').tap(); expect((await state(page)).ys).toEqual([4]);
  await button(page, 'Undo').tap(); expect((await state(page)).ys).toEqual([20]); await button(page, 'Undo').tap(); expect(await state(page)).toMatchObject({ ys: [4], variants: 0 });
});

test('changing the pasted drawing leaves the one it came from alone', async ({ page }) => {
  await boot(page); await button(page, 'Icon list').tap(); await hold(page, tile(page, 'Spray paint')); await item(page, 'Copy').tap(); await hold(page, tile(page, 'Airbrush')); await item(page, /^Paste/).tap();
  await page.evaluate(() => { const { S, commit, refresh } = window.__gw; S.glyph.layers[0].node.children[0].pts[0].y = 9; commit(); refresh(true); }); expect(await state(page)).toMatchObject({ open: 'Airbrush', ys: [9], variants: 0, spray: [20] });
});

test('an icon still to draw gives its cyan original, and one with nothing cannot be copied', async ({ page }) => {
  await boot(page); await button(page, 'Icon list').tap(); await hold(page, tile(page, 'Airbrush')); await expect(item(page, 'Copy')).toBeDisabled(); await page.keyboard.press('Escape'); await expect(sheet(page)).toBeHidden(); await expect(list(page)).toBeVisible();
  await hold(page, tile(page, 'Undo')); await item(page, 'Copy').tap(); await hold(page, tile(page, 'Airbrush')); await item(page, /^Paste/).tap(); expect(await state(page)).toMatchObject({ open: 'Airbrush', ys: [], cyan: true });
});

test('Duplicate makes a second icon beside the first, without its key, and asks for its name', async ({ page }) => {
  await boot(page); await button(page, 'Icon list').tap(); await hold(page, tile(page, 'Spray paint')); await item(page, /^Duplicate$/).tap(); const name = sheet(page).getByRole('textbox', { name: 'Icon name' });
  await expect(name).toHaveValue('Spray paint copy'); await name.fill('Watercolor'); await name.press('Enter'); await expect(sheet(page)).toContainText('already'); await name.fill('Montana GOLD'); await name.press('Enter'); await expect(sheet(page)).toBeHidden();
  expect(await state(page)).toMatchObject({ open: 'Montana GOLD', names: ['Airbrush', 'Spray paint', 'Montana GOLD', 'Watercolor', 'Undo'], ys: [20] });
  expect(await page.evaluate(() => { const { S, idx, isEdited } = window.__gw, g = S.lib[idx('Montana GOLD')]; return [g.source.meaning, g.source.project, g.group, g.tags, isEdited(g), S.lib[idx('Spray paint')].source.meaning]; })).toEqual([undefined, 'app', 'Media', ['Media: Air'], true, 'medium.sprayPaint']);
  await page.evaluate(() => window.__gw.flushSaves()); await page.reload(); await page.waitForFunction(() => window.__gw?.ready); expect((await state(page)).names).toContain('Montana GOLD');
  await button(page, 'Icon list').tap(); await hold(page, tile(page, 'Spray paint')); await expect(item(page, 'Delete')).toHaveCount(0); await page.keyboard.press('Escape'); await hold(page, tile(page, 'Montana GOLD')); await item(page, 'Delete').tap(); await expect.poll(async () => (await state(page)).names.includes('Montana GOLD')).toBe(false);
});

test('Rename keeps the key, and + adds an empty icon under its heading', async ({ page }) => {
  await boot(page); await button(page, 'Icon list').tap(); await hold(page, tile(page, 'Spray paint')); await item(page, 'Rename').tap(); await sheet(page).getByRole('textbox').fill('Spray can'); await sheet(page).getByRole('button', { name: 'Save' }).tap(); await expect(tile(page, 'Spray can')).toBeVisible();
  expect(await page.evaluate(() => window.__gw.S.lib[window.__gw.idx('Spray can')].source.meaning)).toBe('medium.sprayPaint');
  await button(page, 'Media').tap(); await button(page, 'New icon in Air').tap(); await sheet(page).getByRole('textbox').fill('Molotow'); await sheet(page).getByRole('textbox').press('Enter');
  expect(await page.evaluate(() => { const g = window.__gw.S.lib[window.__gw.idx('Molotow')]; return [g.group, g.tags]; })).toEqual(['Media', ['Media: Air']]); await expect(tile(page, 'Molotow')).toBeVisible();
});

test('a finger held on the canvas opens the sheet for this icon; on a line it adds a point; the Pencil draws right through', async ({ page }) => {
  await boot(page); await button(page, 'Icon list').tap(); await hold(page, tile(page, 'Spray paint')); await item(page, 'Copy').tap(); await tile(page, 'Airbrush').tap(); await hold(page, page.locator('#canvas')); await expect(sheet(page)).toContainText('Airbrush');
  await item(page, /^Paste/).tap(); expect(await state(page)).toMatchObject({ open: 'Airbrush', ys: [20] });
  await hold(page, page.locator('#canvas')); await expect(sheet(page)).toBeVisible(); await page.touchscreen.tap(400, 300); await expect(sheet(page)).toBeHidden(); expect((await state(page)).ys).toEqual([20]);
  await hold(page, page.locator('#canvas'), 200); await expect(sheet(page)).toBeHidden();
});

test('scrolling the list or lifting early opens no sheet', async ({ page }) => {
  await boot(page); await button(page, 'Icon list').tap(); await hold(page, tile(page, 'Spray paint'), 150); await expect(sheet(page)).toBeHidden(); expect((await state(page)).open).toBe('Spray paint');
});

test('lifting the finger that held never presses what the sheet put under it', async ({ page }) => {
  await boot(page); await button(page, 'Icon list').tap(); await hold(page, tile(page, 'Watercolor')); await page.waitForTimeout(100); await expect(sheet(page)).toBeVisible(); await page.touchscreen.tap(700, 700); await expect(sheet(page)).toBeHidden(); expect((await state(page)).open).toBe('Watercolor');
});

test('with 261 icons the list, a fold and a paste each take at most 60 ms', async ({ page }) => {
  await boot(page); await page.evaluate(async one => { const all = Array.from({ length: 261 }, (_, i) => ({ ...one, name: `icon ${i}`, group: `g${i % 19}`, tags: [`Media: m${i % 12}`, `Media: n${i % 11}`] })); await window.__gw.importLibraryText(JSON.stringify(all), 'l.json', 'replace'); }, ICONS[1]);
  const times = await page.evaluate(async () => {
    const $ = s => document.querySelector(s), run = act => { const at = performance.now(); act(); document.body.offsetHeight; return performance.now() - at; }, median = act => Array.from({ length: 7 }, act).sort((a, b) => a - b)[3];
    const menu = () => { const t = $('#drawTiles button[data-icon]'); t.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 200, clientY: 200 })); }, press = text => [...document.querySelectorAll('#iconSheet [role=menuitem]')].find(b => b.textContent.startsWith(text)).click();
    const list = median(() => { const t = run(() => $('[data-draw=icons]').click()); $('[data-draw=icons]').click(); return t; }); $('[data-draw=icons]').click();
    const media = median(() => { $('[data-arrange=function]').click(); return run(() => $('[data-arrange=media]').click()); }), fold = median(() => run(() => $('[data-fold]').click())), sheet = median(() => run(menu));
    press('Copy'); const paste = median(() => { if ($('#drawList').hidden) $('[data-draw=icons]').click(); menu(); return run(() => press('Paste')); }); return { list, media, fold, sheet, paste };
  });
  console.log(JSON.stringify(times)); for (const [step, ms] of Object.entries(times)) expect(ms, step).toBeLessThanOrEqual(60);
});
