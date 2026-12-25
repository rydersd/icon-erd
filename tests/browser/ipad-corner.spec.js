import { test, expect } from '@playwright/test';

// The Corners strip of the draw layout: one look for the whole icon, points that are exceptions, and line ends.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const pen = (name, pts, closed = false) => ({ shape: 'pen', name, closed, pts: pts.map(([x, y]) => ({ x, y })) });
const BOX = pen('box', [[5, 5], [19, 5], [19, 17], [5, 17]], true), LINE = pen('line', [[3, 21], [21, 21]]);
const icon = (children, more = {}) => ({ name: 'one', group: 'Shapes', weight: 1.6, layers: children.map((node, i) => ({ id: `l${i}`, name: node.name, paint: 'stroke', node: { op: 'union', children: [node] } })), ...more });
async function boot(page, source = icon([BOX, LINE])) {
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 'c.json', 'replace'); window.__gw.loadGlyph(0); }, source);
}
const button = (page, name) => page.getByRole('button', { name, exact: true }), strip = page => page.locator('#drawCorners'), pick = (page, name) => strip(page).getByRole('button', { name, exact: true });
const rail = page => page.locator('[data-draw="corners"]'), dock = page => page.locator('#drawSelection [data-draw="corner"]'), note = page => page.locator('#drawCornerNote'), slider = page => page.locator('[data-slider="corner"]');
const at = (page, x, y) => page.evaluate(([x, y]) => { const p = new DOMPoint(x, y).matrixTransform(document.querySelector('#canvas').getScreenCTM()); return [p.x, p.y]; }, [x, y]);
const tap = async (page, x, y) => page.touchscreen.tap(...await at(page, x, y));
const state = page => page.evaluate(() => { const { S } = window.__gw; return { corner: S.glyph.corner, ends: S.glyph.ends, own: S.glyph.layers.map(l => (l.node.children[0].pts || []).map(p => p.corner || p.end || null)), d: S.resolved[0].d, undo: S.undo.length }; });
const slide = async (page, by) => { const box = await slider(page).locator('.slider-field').boundingBox(), y = box.y + box.height / 2, x = box.x + 20; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + Math.sign(by) * 5, y); for (let i = 1; i <= 5; i++) await page.mouse.move(x + Math.sign(by) * 5 + by * box.width * i / 5, y); await page.mouse.up(); };
/** curves that really bend; straight sides of a solid can be stored as curves too */
const bends = d => { let at = [0, 0], n = 0; for (const [, , nums] of d.matchAll(/([MLC])([^MLCZ]+)/g)) { const v = nums.trim().split(/[\s,]+/).map(Number), to = v.slice(-2); if (v.length === 6 && [0, 2].some(i => Math.abs((v[i] - at[0]) * (to[1] - at[1]) - (v[i + 1] - at[1]) * (to[0] - at[0])) > .01)) n++; at = to; } return n; };
const pressed = (locator, on) => expect(locator).toHaveAttribute('aria-pressed', String(on));

test('one slider rounds every corner of the icon; a drag is one undo step and the previews follow', async ({ page }) => {
  await boot(page); const before = await state(page), preview = await page.locator('#drawLight').innerHTML(); await rail(page).tap(); await expect(strip(page)).toBeVisible(); await pressed(pick(page, 'Whole icon'), true); await expect(note(page)).toHaveText('No exceptions'); expect((await state(page)).undo).toBe(before.undo);
  await slide(page, .5); let now = await state(page); expect(now.corner).toMatchObject({ style: 'round', all: true }); expect(now.corner.size).toBeGreaterThan(2.5); expect(now.corner.size).toBeLessThan(3.5); expect(bends(now.d)).toBe(4); expect(now.undo).toBe(before.undo + 1); expect(await page.locator('#drawLight').innerHTML()).not.toBe(preview);
  await button(page, 'Undo').tap(); expect((await state(page)).d).toBe(before.d); await expect(slider(page).getByRole('spinbutton')).toHaveValue('0');
});
test('the size is typed after a tap on it, and Chamfer and Sharp keep it', async ({ page }) => {
  await boot(page); await rail(page).tap(); const box = slider(page).getByRole('spinbutton'); await box.tap(); await box.fill('2,5'); await page.keyboard.press('Enter'); expect((await state(page)).corner).toEqual({ style: 'round', size: 2.5, all: true });
  await pick(page, 'Chamfer').tap(); let now = await state(page); expect(now.corner).toEqual({ style: 'chamfer', size: 2.5, all: true }); expect(bends(now.d)).toBe(0); await pressed(pick(page, 'Chamfer'), true);
  await pick(page, 'Sharp').tap(); now = await state(page); expect(now.corner).toMatchObject({ style: 'sharp', size: 2.5 }); expect(bends(now.d)).toBe(0); await expect(slider(page)).toHaveAttribute('data-off', ''); await pick(page, 'Round').tap(); expect((await state(page)).corner.size).toBe(2.5);
});
test('a point can be an exception: it is marked, counted, and Same as icon and Reset all take it back', async ({ page }) => {
  await boot(page, icon([BOX, LINE], { corner: { style: 'round', size: 2, all: true } })); const before = await state(page); await button(page, 'Element').tap(); await tap(page, 12, 5); await tap(page, 5, 5); await expect(dock(page)).toHaveText('Corner rounding'); await dock(page).tap();
  await pressed(pick(page, 'This point'), true); await expect(note(page)).toHaveText('Same as the icon'); await pick(page, 'Chamfer').tap(); let now = await state(page); expect(now.own[0]).toEqual([{ style: 'chamfer', size: 2 }, null, null, null]); expect(now.corner).toEqual(before.corner); expect(bends(now.d)).toBe(3);
  await expect(note(page)).toHaveText('Exception'); await expect(page.locator('#gSel [data-exception]')).toHaveCount(1); await expect(rail(page)).toHaveAttribute('aria-label', 'Corners, 1 exception'); await expect(dock(page)).toHaveAttribute('data-own', '');
  await pick(page, 'Whole icon').tap(); await slide(page, .2); now = await state(page); expect(now.own[0][0]).toEqual({ style: 'chamfer', size: 2 }); expect(now.corner.size).toBeGreaterThan(2); await expect(note(page)).toHaveText('1 exception');
  await pick(page, 'Reset all').tap(); expect((await state(page)).own[0]).toEqual([null, null, null, null]); await expect(note(page)).toHaveText('No exceptions'); await button(page, 'Undo').tap(); await button(page, 'Element').tap(); await tap(page, 12, 5); await tap(page, 5, 5); await pick(page, 'This point').tap(); await pick(page, 'Same as icon').tap(); expect((await state(page)).own[0][0]).toBe(null);
});
test('line ends: flat, square or round for the icon, another for one end', async ({ page }) => {
  await boot(page); await rail(page).tap(); await pick(page, 'Flat ends').tap(); let now = await state(page); expect(now.ends).toBe('butt'); await pressed(pick(page, 'Flat ends'), true);
  await button(page, 'Element').tap(); await tap(page, 12, 21); await tap(page, 21, 21); await pick(page, 'This point').tap(); await expect(slider(page)).toBeHidden(); await expect(dock(page)).toHaveText('Line end'); await pick(page, 'Round ends').tap(); now = await state(page); expect(now.own[1]).toEqual([null, 'round']); await expect(page.locator('#gSel [data-exception]')).toHaveCount(1);
});
test('a shape that is not a path yet gets an exception too, and a library that rounds is followed', async ({ page }) => {
  await boot(page, icon([{ shape: 'rect', name: 'rect', x: 5, y: 5, w: 14, h: 12 }, LINE])); await page.evaluate(() => { const g = window.__gw; g.S.glyph.setStyle = { rounding: 1 }; g.commit(); g.refresh(true); }); await rail(page).tap(); await expect(slider(page).getByRole('spinbutton')).toHaveValue('1');
  await button(page, 'Object').tap(); await tap(page, 5, 10); await pick(page, 'This shape').tap(); await pick(page, 'Chamfer').tap(); const now = await state(page); expect(now.own[0]).toEqual(Array(4).fill({ style: 'chamfer', size: 1 }));
});
test('corners and exceptions are there again after a reload', async ({ page }) => {
  await boot(page, icon([BOX], { corner: { style: 'round', size: 2, all: true } })); await button(page, 'Element').tap(); await tap(page, 12, 5); await tap(page, 5, 5); await dock(page).tap(); await pick(page, 'Sharp').tap(); const { d } = await state(page); await page.waitForTimeout(900); await page.reload(); await page.waitForFunction(() => window.__gw?.ready);
  const now = await state(page); expect(now.own[0][0]).toEqual({ style: 'sharp', size: 2 }); expect(now.d).toBe(d);
});
for (const [width, height] of [[1376, 1000], [1194, 750], [1032, 1300], [834, 1110]]) test(`the strip and the selection bar fit at ${width} wide, every control at least 44 px`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await boot(page); await button(page, 'Object').tap(); await tap(page, 5, 10); await rail(page).tap();
  for (const scope of ['Whole icon', 'This shape']) { await pick(page, scope).tap(); if (scope === 'This shape') await pick(page, 'Chamfer').tap();
    const bad = await page.evaluate(() => ['#drawCorners', '#drawSelection'].flatMap(id => { const el = document.querySelector(id), room = el.getBoundingClientRect(), all = [...el.querySelectorAll('button, .slider')].filter(b => b.checkVisibility()).map(b => ({ name: b.getAttribute('aria-label') || b.textContent, r: b.getBoundingClientRect(), cut: b.scrollWidth > b.clientWidth + 1 }));
      const over = all.flatMap((a, i) => all.slice(i + 1).filter(b => a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 1 && b.r.top < a.r.bottom - 1).map(b => `${a.name}/${b.name}`)); return [...all.filter(({ r, cut }) => cut || r.width < 43.9 || r.height < 43.9 || r.left < room.left - .5 || r.right > room.right + .5 || r.bottom > innerHeight).map(a => a.name), ...over]; })); expect(bad, scope).toEqual([]); }
});
