import { test, expect } from '@playwright/test';

// Pulses on a line: a pulse runs along the line, and the line is not repeated.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const pen = (name, pts, more = {}) => ({ shape: 'pen', name, closed: false, pts: pts.map(([x, y]) => ({ x, y })), ...more }), LINE = pen('air', [[4, 12], [14, 12]]), DOT = { shape: 'circle', name: 'dot', cx: 4, cy: 18, r: 1 };
const button = (page, name) => page.getByRole('button', { name, exact: true }), strip = page => page.getByRole('group', { name: 'Pulses', exact: true }), arrow = page => page.locator('[data-pulse-way]');
async function boot(page, children = [LINE, DOT]) {
  await page.addInitScript(() => localStorage.setItem('gw-draw-snap', JSON.stringify({ step: 1, on: false }))); await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 'm.json', 'replace'); window.__gw.loadGlyph(0); }, { name: 'one', group: 'Shapes', weight: 1, layers: children.map((node, i) => ({ id: `l${i}`, name: node.name, paint: node.shape === 'circle' ? 'fill' : 'stroke', node: { op: 'union', children: [node] } })) });
}
const pick = (page, l) => page.evaluate(l => { const w = window.__gw; w.setTool('select'); w.S.sel = [{ l, p: [0] }]; w.S.anchor = null; w.S.selectedAnchors = []; w.refresh(true); }, l);
const state = (page, l = 0) => page.evaluate(l => { const { S } = window.__gw; return { pulses: S.glyph.layers[l].node.children[0].pulses ?? null, on: !!S.glyph.animation?.on, undo: S.undo.length, d: S.resolved[l].d }; }, l), preview = page => page.locator('#drawLight').evaluate(e => e.innerHTML);

test('Pulses on a line leaves the line as it is and runs along it in the previews', async ({ page }) => {
  await boot(page); await pick(page, 0); const before = await state(page); await button(page, 'Pulses').tap(); await expect(strip(page)).toBeVisible(); const now = await state(page); expect(now.d).toBe(before.d); expect(now.pulses).toMatchObject({ count: 1, along: true, length: .3 }); expect(now.on).toBe(true); expect(now.undo).toBe(before.undo + 1);
  await expect(page.locator('#status')).toHaveText('The pulse runs along the line. Play shows it here.'); await expect(page.locator('#status')).toBeVisible(); await expect(page.locator('[data-pulse-handle]')).toHaveCount(0); const first = await preview(page); await expect.poll(async () => await preview(page) !== first).toBe(true);
});
test('Count, Speed and Length are steps; Growth is only for other shapes', async ({ page }) => {
  await boot(page); await pick(page, 0); await button(page, 'Pulses').tap(); await expect(button(page, 'More: Growth')).toBeHidden(); for (const name of ['Count', 'Speed', 'Length']) await button(page, `More: ${name}`).tap(); expect((await state(page)).pulses).toMatchObject({ count: 2, runs: 2, length: .4 }); await expect(strip(page).getByLabel('Length', { exact: true })).toHaveText('40%');
  await pick(page, 1); await button(page, 'Pulses').tap(); await expect(button(page, 'More: Growth')).toBeVisible(); await expect(button(page, 'More: Length')).toBeHidden(); const dot = (await state(page, 1)).pulses; expect(dot.count).toBe(3); expect(dot.along).toBeUndefined(); await expect(page.locator('[data-pulse-handle]')).toHaveCount(1);
});
test('an arrowhead shows the direction, and a tap on it turns it around', async ({ page }) => {
  await boot(page); await pick(page, 0); await expect(arrow(page)).toHaveCount(0); await button(page, 'Pulses').tap(); await expect(arrow(page)).toHaveCount(1); const middle = async () => { await page.waitForTimeout(200); const { x, y, width, height } = await arrow(page).boundingBox(); return [x + width / 2, y + height / 2]; }, place = x => page.evaluate(x => { const p = new DOMPoint(x, 12).matrixTransform(document.querySelector('#canvas').getScreenCTM()); return p.x; }, x);
  const right = await middle(); expect(right[0]).toBeGreaterThan(await place(14)); const { undo } = await state(page); await page.touchscreen.tap(...right); let now = await state(page); expect(now.pulses.reverse).toBe(true); expect(now.undo).toBe(undo + 1); await expect(strip(page)).toBeVisible();
  const left = await middle(); expect(left[0]).toBeLessThan(await place(4)); await page.touchscreen.tap(...left); now = await state(page); expect(now.pulses.reverse ?? false).toBe(false); expect(now.d).toBe((await state(page)).d); await button(page, 'Done').tap(); await expect(arrow(page)).toHaveCount(0);
});
test('Pulses that repeated a line before run along it when the strip is opened', async ({ page }) => {
  await boot(page, [{ ...LINE, pulses: { count: 3, runs: 2, grow: .5, x: 6, y: 0 } }]); await pick(page, 0); await button(page, 'Pulses').tap(); const now = await state(page); expect(now.pulses).toMatchObject({ along: true, length: .3, count: 3, runs: 2 }); expect((now.d.match(/M/g) || []).length).toBe(1);
});
test('opened from its row in Layers an older pulse on a line runs along it too', async ({ page }) => {
  await boot(page, [{ ...LINE, pulses: { count: 3, runs: 2, grow: .5, x: 6, y: 0 } }]); await button(page, 'Draw').tap(); await button(page, 'Layers').tap(); await button(page, 'Modifiers of air').tap(); await button(page, 'Pulses of air').tap(); await expect(strip(page)).toBeVisible(); expect((await state(page)).pulses).toMatchObject({ along: true, length: .3, count: 3 });
});
test('Play runs a piece of the line on the canvas, and Stop brings the line back', async ({ page }) => {
  await boot(page); await pick(page, 0); await button(page, 'Pulses').tap(); await strip(page).getByRole('button', { name: 'Play', exact: true }).tap(); const widest = () => page.evaluate(() => Math.max(0, ...[...document.querySelectorAll('#gLayers path')].filter(p => p.getAttribute('stroke') && p.getAttribute('stroke') !== 'none').map(p => p.getBBox().width)));
  await expect.poll(async () => { const width = await widest(); return width > .5 && width < 3.5; }).toBe(true); await strip(page).getByRole('button', { name: 'Stop', exact: true }).tap(); await expect.poll(widest).toBeCloseTo(10, 1);
});
test('the strip fits upright, with targets of 44 px', async ({ page }) => {
  await page.setViewportSize({ width: 834, height: 1110 }); await boot(page); await pick(page, 0); await button(page, 'Pulses').tap(); for (const box of await strip(page).locator('button:visible').evaluateAll(all => all.map(one => { const b = one.getBoundingClientRect(); return { width: b.width, height: b.height, left: b.left, right: b.right }; }))) { expect(box.width).toBeGreaterThanOrEqual(43.9); expect(box.height).toBeGreaterThanOrEqual(43.9); expect(box.left).toBeGreaterThanOrEqual(0); expect(box.right).toBeLessThanOrEqual(834); }
});
