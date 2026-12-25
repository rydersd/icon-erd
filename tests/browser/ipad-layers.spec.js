import { test, expect } from '@playwright/test';

// TOUCH-02 step 3: layers, groups and Boolean operations in the draw layout.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const pen = (name, pts, closed = false) => ({ shape: 'pen', name, closed, pts: pts.map(([x, y]) => ({ x, y })) });
const box = (name, x, y, w, h = w) => pen(name, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true);
const layer = (id, children, more = {}) => ({ id, name: children[0].name, paint: 'stroke', node: { op: 'union', children }, ...more });
const icon = (layers, name = 'one') => ({ name, group: 'Shapes', weight: 1.6, layers });
const THREE = () => [layer('a', [box('body', 4, 4, 12)], { paint: 'both' }), layer('b', [box('hole', 7, 7, 4)]), layer('c', [box('tail', 14, 14, 6)])];
async function boot(page, layers = THREE()) {
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify(source), 'l.json', 'replace'); window.__gw.loadGlyph(window.__gw.idx('one')); }, [icon(layers), icon([layer('z', [box('other', 5, 5, 5)])], 'two')]);
}
const button = (page, name) => page.getByRole('button', { name, exact: true });
const panel = page => page.getByRole('region', { name: 'Layers', exact: true });
const rows = page => page.locator('.draw-row').evaluateAll(all => all.map(e => e.getAttribute('aria-label') + (e.querySelector('[data-layer="operation"]') ? ':' + e.querySelector('[data-layer="operation"]').textContent : '')));
const layers = page => page.evaluate(() => window.__gw.S.glyph.layers.map(l => ({ id: l.id, paint: l.paint, group: l.group?.name, visible: l.visible !== false, names: l.node.children.map(n => n.name) })));
const outline = page => page.evaluate(() => window.__gw.S.resolved.map(l => l.d));
const steps = page => page.evaluate(() => window.__gw.S.undo.length);
const at = (page, x, y) => page.evaluate(([x, y]) => { const p = new DOMPoint(x, y).matrixTransform(document.querySelector('#canvas').getScreenCTM()); return [p.x, p.y]; }, [x, y]);
const several = async (page, ...names) => { await button(page, 'Select').tap(); for (const name of names) await button(page, `Select ${name}`).tap(); };
const grouped = async page => { await boot(page); await button(page, 'Layers').tap(); await several(page, 'body', 'hole', 'tail'); await button(page, 'Group').tap(); };
const boolean = async page => { await grouped(page); await button(page, 'More for Group').tap(); await page.getByRole('switch', { name: 'Boolean' }).tap(); };

test('Layers opens at the top right with one row per shape, topmost first; a tap selects the shape', async ({ page }) => {
  await boot(page, [layer('a', [box('body', 4, 4, 12), box('second', 2, 2, 3)]), layer('c', [box('tail', 14, 14, 6)])]); const toggle = button(page, 'Layers'), place = await toggle.boundingBox(); expect(1194 - place.x - place.width).toBeLessThan(12);
  await expect(panel(page)).toBeHidden(); await toggle.tap(); await expect(panel(page)).toBeVisible(); await expect(toggle).toHaveAttribute('aria-expanded', 'true'); expect(await rows(page)).toEqual(['tail', 'second', 'body']);
  await button(page, 'Select second').tap(); expect(await page.evaluate(() => window.__gw.S.sel)).toEqual([{ l: 0, p: [1] }]); await expect(button(page, 'Select second')).toHaveAttribute('aria-pressed', 'true'); await expect(page.locator('#drawSelection')).toBeVisible();
  await button(page, 'Object').tap(); await page.touchscreen.tap(...await at(page, 20, 17)); await expect(button(page, 'Select tail')).toHaveAttribute('aria-pressed', 'true'); await toggle.tap(); await expect(panel(page)).toBeHidden();
});

test('a shape can be hidden and shown, one undo step each', async ({ page }) => {
  await boot(page); await button(page, 'Layers').tap(); const before = await outline(page), n = await steps(page); await button(page, 'Hide tail').tap(); expect((await layers(page))[2].visible).toBe(false); await button(page, 'Show tail').tap(); expect((await layers(page))[2].visible).toBe(true); expect(await steps(page)).toBe(n + 2); expect(await outline(page)).toEqual(before);
});

test('the grip reorders by touch, one undo step, and the arrow keys do the same', async ({ page }) => {
  await boot(page); await button(page, 'Layers').tap(); const n = await steps(page), client = await page.context().newCDPSession(page);
  const grip = await button(page, 'Move body').boundingBox(), top = await button(page, 'Move tail').boundingBox(), x = grip.x + 22, touch = (type, y) => client.send('Input.dispatchTouchEvent', { type, touchPoints: y == null ? [] : [{ x, y }] });
  await touch('touchStart', grip.y + 22); await touch('touchMove', grip.y - 20); await touch('touchMove', top.y + 4); await expect(page.locator('[data-drop]')).toHaveCount(1); await touch('touchEnd');
  expect(await rows(page)).toEqual(['body', 'tail', 'hole']); expect((await layers(page)).map(l => l.id)).toEqual(['b', 'c', 'a']); expect(await steps(page)).toBe(n + 1);
  await button(page, 'Move body').focus(); await page.keyboard.press('ArrowDown'); expect(await rows(page)).toEqual(['tail', 'body', 'hole']); await expect(button(page, 'Move body')).toBeFocused(); await page.keyboard.press('ArrowUp'); expect(await rows(page)).toEqual(['body', 'tail', 'hole']);
});

test('grouping several shapes changes nothing on the canvas, and a tap on one picks them all', async ({ page }) => {
  await boot(page); const before = await outline(page), n = await steps(page); await button(page, 'Layers').tap(); await expect(button(page, 'Group')).toBeHidden(); await several(page, 'body', 'hole', 'tail'); await button(page, 'Group').tap();
  expect(await rows(page)).toEqual(['Group', 'tail', 'hole', 'body']); expect(await outline(page)).toEqual(before); expect(await steps(page)).toBe(n + 1); expect((await layers(page)).map(l => l.group)).toEqual(['Group', 'Group', 'Group']);
  await button(page, 'Object').tap(); await page.touchscreen.tap(...await at(page, 2, 21)); expect(await page.evaluate(() => window.__gw.S.sel.length)).toBe(0); await page.touchscreen.tap(...await at(page, 20, 17)); expect(await page.evaluate(() => window.__gw.S.sel.map(s => s.l))).toEqual([0, 1, 2]);
  await button(page, 'Close Group').tap(); expect(await rows(page)).toEqual(['Group']); await button(page, 'More for Group').tap(); await button(page, 'Ungroup').tap(); expect(await rows(page)).toEqual(['tail', 'hole', 'body']); expect(await outline(page)).toEqual(before);
});

test('Boolean on makes the shapes work on each other by position; off gives the same layers back', async ({ page }) => {
  const looks = async () => (await layers(page)).map(({ id, ...look }) => look); await grouped(page); const before = await looks(), plain = await outline(page), n = await steps(page); await button(page, 'More for Group').tap(); const toggle = page.getByRole('switch', { name: 'Boolean' }); await expect(toggle).toHaveAttribute('aria-checked', 'false'); await toggle.tap();
  await expect(toggle).toHaveAttribute('aria-checked', 'true'); expect(await rows(page)).toEqual(['Group', 'tail:Join', 'hole:Cut', 'body:Base']); expect(await steps(page)).toBe(n + 1); const d = await outline(page); expect(d).toHaveLength(1); expect(d[0].match(/M/g)).toHaveLength(2);
  await toggle.tap(); await expect(toggle).toHaveAttribute('aria-checked', 'false'); expect(await looks()).toEqual(before); expect(await outline(page)).toEqual(plain); expect(await rows(page)).toEqual(['Group', 'tail', 'hole', 'body']);
});

test('a tap on the operation steps it, and the drawing and previews follow at once', async ({ page }) => {
  await boolean(page); const n = await steps(page), seen = new Set([(await outline(page))[0]]), preview = page.locator('#drawLight svg').last(); let last = await preview.innerHTML();
  for (const [from, to] of [['Join', 'Cut'], ['Cut', 'Intersect'], ['Intersect', 'Exclude']]) { await button(page, `tail: ${from}`).tap(); await expect(button(page, `tail: ${to}`)).toBeVisible(); seen.add((await outline(page))[0]); expect(await preview.innerHTML()).not.toBe(last); last = await preview.innerHTML(); }
  expect(seen.size).toBe(4); expect(await steps(page)).toBe(n + 3); await expect(button(page, 'body: Base')).toBeDisabled(); await button(page, 'tail: Exclude').tap(); await button(page, 'Undo').tap(); await expect(button(page, 'tail: Exclude')).toBeVisible();
  const saved = await page.evaluate(async () => { await window.__gw.flushSaves(); return window.__gw.S.resolved[0].d; }); await page.reload(); await page.waitForFunction(() => window.__gw?.ready); expect((await outline(page))[0]).toBe(saved);
});

test('the shapes of a selected Boolean group show as dashed outlines, and one can be picked and moved on its own', async ({ page }) => {
  await boolean(page); await button(page, 'Object').tap(); await page.touchscreen.tap(...await at(page, 4, 10)); await expect(page.locator('#gCut path')).toHaveCount(2); await expect(page.locator('#gCut [data-cutter]')).toHaveCount(1); await expect(button(page, 'Select Group')).toHaveAttribute('aria-pressed', 'true');
  await page.touchscreen.tap(...await at(page, 1, 22)); await expect(page.locator('#gCut path')).toHaveCount(0); await button(page, 'Element').tap(); await page.touchscreen.tap(...await at(page, 7, 9)); await expect(button(page, 'Select hole')).toHaveAttribute('aria-pressed', 'true');
});

test('Object draws a box over several shapes and selects every one it touches', async ({ page }) => {
  await boot(page); await button(page, 'Object').tap(); const client = await page.context().newCDPSession(page), [x, y] = await at(page, 1, 22), [u, v] = await at(page, 15, 13), touch = (type, p) => client.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] });
  await touch('touchStart', [x, y]); await touch('touchMove', [(x + u) / 2, (y + v) / 2]); await touch('touchMove', [u, v]); await expect(page.locator('#anchorMarquee')).toHaveCount(1); await touch('touchEnd'); expect(await page.evaluate(() => window.__gw.S.sel.map(s => s.l))).toEqual([0, 2]); await expect(button(page, 'Group')).toBeVisible();
  const n = await steps(page); await button(page, 'Group').tap(); expect((await layers(page)).map(l => [l.id, l.group])).toEqual([['b', undefined], ['a', 'Group'], ['c', 'Group']]); expect(await steps(page)).toBe(n + 1); await expect(button(page, 'Group')).toBeHidden();
});

test('deleting many selected shapes deletes just those', async ({ page }) => {
  const many = Array.from({ length: 13 }, (_, i) => box(`s${i}`, 1 + i, 1 + i, 1)); await boot(page, [layer('a', many)]); await page.evaluate(() => { window.__gw.S.sel = [2, 9, 10, 11].map(i => ({ l: 0, p: [i] })); window.__gw.refresh(true); }); await button(page, 'Delete').tap();
  expect((await layers(page))[0].names).toEqual(['s0', 's1', 's3', 's4', 's5', 's6', 's7', 's8', 's12']);
});

test('a new line does not join a group it is drawn above', async ({ page }) => {
  await grouped(page); await button(page, 'Draw').tap(); for (const p of [[2, 22], [10, 22]]) await page.mouse.click(...await at(page, ...p)); await button(page, 'Finish').tap(); expect((await layers(page)).map(l => l.group)).toEqual(['Group', 'Group', 'Group', undefined]);
});

for (const [name, viewport] of [['landscape', { width: 1194, height: 750 }], ['portrait', { width: 834, height: 1110 }]]) test(`the panel fits, its list scrolls and every control is at least 44 px (${name})`, async ({ page }) => {
  await page.setViewportSize(viewport); await boot(page, [...THREE().map(l => ({ ...l, group: { id: 'g', name: 'A long group name for a narrow row' } })), layer('d', [{ op: 'subtract', name: 'Older ring', children: [box('outer', 1, 1, 9), box('inner', 3, 3, 4)] }]), ...Array.from({ length: 14 }, (_, i) => layer(`x${i}`, [box(`shape ${i}`, 3, 3, 3)]))]);
  const stage = await page.locator('#canvas').boundingBox(); await button(page, 'Layers').tap(); await button(page, 'More for Older ring').scrollIntoViewIfNeeded(); await button(page, 'More for Older ring').tap(); await expect(button(page, 'inner: Cut')).toBeVisible();
  expect(await panel(page).evaluate(e => [...e.querySelectorAll('button')].filter(b => { const r = b.getBoundingClientRect(); return r.width < 43.9 || r.height < 43.9; }).map(b => b.getAttribute('aria-label')))).toEqual([]);
  expect(await page.locator('#drawRows').evaluate(e => [e.scrollHeight > e.clientHeight, e.scrollWidth <= e.clientWidth])).toEqual([true, true]); expect(await page.evaluate(() => [document.documentElement.scrollHeight <= innerHeight, document.documentElement.scrollWidth <= innerWidth])).toEqual([true, true]);
  const art = await page.locator('#canvas').boundingBox(), place = await panel(page).boundingBox(); expect(Math.min(art.width, art.height)).toBeGreaterThanOrEqual(name === 'landscape' ? 560 : 510); // upright, the info bar has a row of its own expect(art.width).toBeLessThanOrEqual(stage.width); expect(name === 'landscape' ? place.x >= art.x + art.width - 1 : place.y >= art.y + art.height - 1).toBe(true);
  await button(page, 'Next icon').tap(); expect(await rows(page)).toEqual(['other']);
});
