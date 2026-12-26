import { test, expect } from '@playwright/test';

// Sliding a row of the Layers panel to the left: Duplicate and Delete, for shapes and groups.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const box = (name, x, y, s) => ({ shape: 'pen', name, closed: true, pts: [[x, y], [x + s, y], [x + s, y + s], [x, y + s]].map(([a, b]) => ({ x: a, y: b })) });
const NAMES = [['a', 3, 3, 8], ['b', 5, 5, 3], ['c', 14, 14, 5]], layer = node => ({ id: node.name, name: node.name, paint: 'stroke', node: { op: 'union', children: [node] } });
async function boot(page, shapes = NAMES) { await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready); await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 'g.json', 'replace'); window.__gw.loadGlyph(0); }, { name: 'one', group: 'Shapes', weight: 1.4, layers: shapes.map(shape => layer(box(...shape))) }); await button(page, 'Layers').tap(); }
const button = (page, name) => page.getByRole('button', { name, exact: true }), row = (page, name) => page.locator('.draw-row').and(page.getByRole('group', { name, exact: true })), actions = page => page.locator('.draw-slide');
const rows = page => page.locator('.draw-row').evaluateAll(all => all.map(e => `${'-'.repeat(+e.style.getPropertyValue('--depth'))}${e.getAttribute('aria-label')}`)), steps = page => page.evaluate(() => window.__gw.S.undo.length), picked = page => page.evaluate(() => window.__gw.S.sel.map(s => window.__gw.S.glyph.layers[s.l].name));
const pick = (page, ...at) => page.evaluate(at => { const w = window.__gw; w.setTool('select'); w.S.sel = at.map(l => ({ l, p: [0] })); w.refresh(true); }, at);
/** a slide by `by` pixels from a place on the row, 0 its left end and 1 its right */
async function slide(page, name, by, { from = .5, check, drop = 0 } = {}) { const r = await row(page, name).boundingBox(), list = await page.locator('#drawRows').boundingBox(), x = list.x + r.width * from, y = r.y + 28; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + Math.sign(by) * 10, y + 2); for (let i = 1; i <= 6; i++) await page.mouse.move(x + Math.sign(by) * 10 + by * i / 6, y + 2); await page.waitForTimeout(120); await page.mouse.move(x + Math.sign(by) * 10 + by, y + 3); await check?.(); if (drop) for (let i = 1; i <= 4; i++) await page.mouse.move(x + by + drop * i / 4, y + 3); await page.mouse.up(); }

test('a slide shows Duplicate and Delete; Delete takes the layer away in one undo step', async ({ page }) => {
  await boot(page); await pick(page, 0); const n = await steps(page); await slide(page, 'b', -110); await expect(actions(page)).toHaveCount(1); expect(await rows(page)).toEqual(['c', 'b', 'a']); expect(await steps(page)).toBe(n);
  await page.waitForTimeout(250); const list = await page.locator('#drawRows').boundingBox(); for (const name of ['Duplicate b', 'Delete b']) { const r = await button(page, name).boundingBox(); expect(r.width).toBeGreaterThanOrEqual(44); expect(r.height).toBeGreaterThanOrEqual(44); expect(r.x + r.width).toBeLessThanOrEqual(list.x + list.width + .5); }
  await button(page, 'Delete b').tap(); expect(await rows(page)).toEqual(['c', 'a']); expect(await steps(page)).toBe(n + 1); expect(await picked(page)).toEqual(['a']); await button(page, 'Undo').tap(); expect(await rows(page)).toEqual(['c', 'b', 'a']); await expect(actions(page)).toHaveCount(0);
});
test('Duplicate puts a copy above and selects it', async ({ page }) => {
  await boot(page); const n = await steps(page); await slide(page, 'b', -110); await button(page, 'Duplicate b').tap(); expect(await rows(page)).toEqual(['c', 'b copy', 'b', 'a']); expect(await picked(page)).toEqual(['b copy']); expect(await steps(page)).toBe(n + 1); await expect(actions(page)).toHaveCount(0); await button(page, 'Undo').tap(); expect(await rows(page)).toEqual(['c', 'b', 'a']);
});
test('all the way deletes at once, sliding back first does not', async ({ page }) => {
  await boot(page); const n = await steps(page); await slide(page, 'c', -260, { from: .95, check: () => expect(row(page, 'c')).toHaveAttribute('data-full', ''), drop: 250 }); expect(await rows(page)).toEqual(['c', 'b', 'a']); expect(await steps(page)).toBe(n);
  await slide(page, 'c', -260, { from: .95 }); expect(await rows(page)).toEqual(['b', 'a']); expect(await steps(page)).toBe(n + 1);
});
test('it works for a group, a shape in it, a Boolean group and an empty group', async ({ page }) => {
  await boot(page); await pick(page, 0, 1); await button(page, 'New group').tap(); expect(await rows(page)).toEqual(['c', 'Group', '-b', '-a']);
  await slide(page, 'Group', -110); await button(page, 'Duplicate Group').tap(); expect(await rows(page)).toEqual(['c', 'Group copy', '-b', '-a', 'Group', '-b', '-a']); await slide(page, 'Group copy', -110); await button(page, 'Delete Group copy').tap(); expect(await rows(page)).toEqual(['c', 'Group', '-b', '-a']);
  await slide(page, 'b', -110); await button(page, 'Duplicate b').tap(); expect(await rows(page)).toEqual(['c', 'Group', '-b copy', '-b', '-a']); await button(page, 'More for Group').tap(); await page.getByRole('switch', { name: 'Boolean' }).tap(); await slide(page, 'b copy', -110); await button(page, 'Delete b copy').tap(); expect(await rows(page)).toEqual(['c', 'Group', '-b', '-a']);
  await slide(page, 'Group', -110); await button(page, 'Delete Group').tap(); expect(await rows(page)).toEqual(['c']); await page.evaluate(() => { window.__gw.S.sel = []; window.__gw.refresh(true); }); await button(page, 'New group').tap(); await slide(page, 'Group', -110); await button(page, 'Delete Group').tap(); expect(await rows(page)).toEqual(['c']);
});
test('a touch elsewhere in the list only closes it, and a short or vertical move does nothing', async ({ page }) => {
  await boot(page); await slide(page, 'b', -110); await button(page, 'Hide a').tap(); await expect(actions(page)).toHaveCount(0); await expect(button(page, 'Hide a')).toBeVisible(); await slide(page, 'b', -110); await button(page, 'Undo').tap({ force: true }).catch(() => {}); await expect(actions(page)).toHaveCount(0);
  await boot(page); await slide(page, 'b', -20); await expect(actions(page)).toHaveCount(0); await expect(page.locator('.draw-row input')).toHaveCount(0); await slide(page, 'b', -110); await slide(page, 'b', 120, { from: .1 }); await expect(actions(page)).toHaveCount(0); await button(page, 'Rename b').tap(); await expect(page.locator('.draw-row input')).toBeVisible();
});
test('a slide may start on the grip, which still reorders', async ({ page }) => {
  await boot(page); await slide(page, 'a', -120, { from: .95 }); await expect(actions(page)).toHaveCount(1); expect(await rows(page)).toEqual(['c', 'b', 'a']); await slide(page, 'a', 120, { from: .1 });
  const from = await button(page, 'Move a').boundingBox(), top = await row(page, 'c').boundingBox(), x = from.x + 20; await page.mouse.move(x, from.y + 20); await page.mouse.down(); await page.mouse.move(x + 3, from.y + 10); await page.mouse.move(x - 30, top.y + 5); await page.mouse.up(); expect(await rows(page)).toEqual(['a', 'c', 'b']);
});
test('with a keyboard: Left opens the buttons, Escape closes them, and the shapes stay where they are', async ({ page }) => {
  await boot(page); await pick(page, 1); const before = await page.evaluate(() => JSON.stringify(window.__gw.S.glyph.layers)); await button(page, 'Select b').focus(); await page.keyboard.press('ArrowLeft'); await expect(button(page, 'Duplicate b')).toBeFocused(); await page.keyboard.press('Escape'); await expect(actions(page)).toHaveCount(0); await expect(button(page, 'Select b')).toBeFocused(); expect(await page.evaluate(() => JSON.stringify(window.__gw.S.glyph.layers))).toBe(before);
  await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await expect(button(page, 'Delete b')).toBeFocused(); await page.keyboard.press('Enter'); expect(await rows(page)).toEqual(['c', 'a']);
});
test('an icon without layers can be drawn in, also after a reload', async ({ page }) => {
  await boot(page, [NAMES[0]]); await slide(page, 'a', -260, { from: .95 }); expect(await rows(page)).toEqual([]); await page.waitForTimeout(900); await page.reload(); await page.waitForFunction(() => window.__gw?.ready); expect(await page.evaluate(() => [window.__gw.S.glyph.name, window.__gw.S.glyph.layers.length])).toEqual(['one', 1]);
});
test('a finger slides the row and still scrolls the list', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'needs CDP touch'); await boot(page, Array.from({ length: 14 }, (_, i) => [`s${i}`, 2 + i, 2, 3])); const client = await page.context().newCDPSession(page), touch = (type, p) => client.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] }), r = await row(page, 's12').boundingBox(), x = r.x + 200, y = r.y + 28;
  await touch('touchStart', { x, y }); for (let i = 1; i <= 8; i++) await touch('touchMove', { x: x - i * 15, y: y + 1 }); await page.waitForTimeout(120); await touch('touchMove', { x: x - 121, y: y + 1 }); await touch('touchEnd'); await expect(button(page, 'Delete s12')).toBeVisible(); await page.waitForTimeout(250); await button(page, 'Delete s12').tap(); expect(await rows(page)).toHaveLength(13);
  await touch('touchStart', { x, y: y + 100 }); for (let i = 1; i <= 8; i++) await touch('touchMove', { x: x - 2, y: y + 100 - i * 14 }); await touch('touchEnd'); await expect.poll(() => page.locator('#drawRows').evaluate(e => e.scrollTop)).toBeGreaterThan(40); await expect(actions(page)).toHaveCount(0);
});
