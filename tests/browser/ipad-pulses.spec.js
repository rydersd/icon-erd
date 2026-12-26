import { test, expect } from '@playwright/test';

// Pulses: a layer streams out along a straight path, worked out from the time in the loop.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const pen = (name, pts, more = {}) => ({ shape: 'pen', name, closed: false, pts: pts.map(([x, y]) => ({ x, y })), ...more });
const icon = (children, more = {}) => ({ name: 'one', group: 'Shapes', weight: 1, layers: children.map((node, i) => ({ id: `l${i}`, name: node.name, paint: 'stroke', node: { op: 'union', children: [node] } })), ...more });
const AIR = { shape: 'circle', name: 'air', cx: 4, cy: 12, r: 1 }, BODY = pen('body', [[2, 20], [8, 20]]), PULSES = { count: 4, runs: 1, grow: 0, x: 8, y: 0 };
const button = (page, name) => page.getByRole('button', { name, exact: true }), strip = page => page.getByRole('group', { name: 'Pulses', exact: true });
async function boot(page, source = icon([AIR, BODY])) {
  await page.addInitScript(() => localStorage.setItem('gw-draw-snap', JSON.stringify({ step: 1, on: false }))); await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 'm.json', 'replace'); window.__gw.loadGlyph(0); }, source);
}
const pick = (page, ...layers) => page.evaluate(layers => { const w = window.__gw; w.setTool('select'); w.S.sel = layers.map(l => ({ l, p: [0] })); w.S.anchor = null; w.S.selectedAnchors = []; w.refresh(true); }, layers);
const state = page => page.evaluate(() => { const { S } = window.__gw; return { pulses: S.glyph.layers[0].node.children[0].pulses ?? null, animation: S.glyph.animation ?? null, undo: S.undo.length, drawn: S.resolved.map(({ d }) => (d.match(/M/g) || []).length) }; });
const drag = (page, from, to) => page.evaluate(([from, to]) => { const cv = document.querySelector('#canvas'), m = cv.getScreenCTM(); cv.setPointerCapture = () => {}; const fire = (type, [x, y]) => { const q = new DOMPoint(x, y).matrixTransform(m); cv.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 9, pointerType: 'touch', isPrimary: true, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1, clientX: q.x, clientY: q.y })); }; fire('pointerdown', from); for (let k = 1; k <= 8; k++) fire('pointermove', from.map((v, i) => v + (to[i] - v) * k / 8)); fire('pointerup', to); }, [from, to]);
const preview = page => page.locator('#drawLight').evaluate(e => e.innerHTML);

test('Pulses makes the selected layer stream out, turns the animation on, and is one undo step', async ({ page }) => {
  await boot(page); await pick(page, 0, 1); await expect(page.locator('[data-draw="pulses"]')).toBeHidden(); await pick(page, 0); const { undo } = await state(page); await button(page, 'Pulses').tap(); await expect(strip(page)).toBeVisible();
  let now = await state(page); expect(now.pulses).toMatchObject({ count: 3, runs: 1, x: 10, y: 0 }); expect(now.drawn).toEqual([3, 1]); expect(now.animation.on).toBe(true); expect(now.undo).toBe(undo + 1); const first = await preview(page); await expect.poll(async () => await preview(page) !== first).toBe(true);
  await button(page, 'Undo').tap(); now = await state(page); expect([now.pulses, now.animation, now.drawn]).toEqual([null, null, [1, 1]]);
});
test('the end of the path is dragged on the canvas to set length and direction', async ({ page }) => {
  await boot(page, icon([{ ...AIR, pulses: PULSES }, BODY])); await pick(page, 0); await button(page, 'Pulses').tap(); await expect(page.locator('[data-pulse-handle]')).toHaveCount(1); const { undo } = await state(page); await drag(page, [12, 12], [10, 6]); const now = await state(page); expect(now.pulses).toMatchObject({ ...PULSES, x: 6, y: -6 }); expect(now.undo).toBe(undo + 1);
});
test('count, speed and growth are steps, and Remove takes Pulses away', async ({ page }) => {
  await boot(page, icon([{ ...AIR, pulses: PULSES }, BODY])); await pick(page, 0); await button(page, 'Pulses').tap(); for (const name of ['Count', 'Speed', 'Growth']) await button(page, `More: ${name}`).tap(); let now = await state(page); expect([now.pulses.count, now.pulses.runs]).toEqual([5, 2]); expect(now.pulses.grow).toBeGreaterThan(0); expect(now.drawn).toEqual([5, 1]);
  await strip(page).getByRole('button', { name: 'Remove', exact: true }).tap(); await expect(strip(page)).toBeHidden(); now = await state(page); expect([now.pulses, now.drawn]).toEqual([null, [1, 1]]);
});
test('Play shows the pulses moving on the canvas, and the drawing is back afterwards', async ({ page }) => {
  await boot(page, icon([{ ...AIR, pulses: PULSES }, BODY])); await pick(page, 0); await button(page, 'Pulses').tap(); const before = await state(page), canvas = () => page.locator('#canvas').evaluate(e => e.innerHTML); await strip(page).getByRole('button', { name: 'Play', exact: true }).tap(); const one = await canvas(); await expect.poll(async () => await canvas() !== one).toBe(true); expect(await page.locator('#canvas [opacity]').count()).toBeGreaterThan(0);
  await strip(page).getByRole('button', { name: 'Stop', exact: true }).tap(); await expect(strip(page).getByRole('button', { name: 'Play', exact: true })).toBeVisible(); await page.waitForTimeout(150); const still = await canvas(); await page.waitForTimeout(150); expect(await canvas()).toBe(still); expect((await state(page)).drawn).toEqual(before.drawn); expect((await state(page)).pulses).toEqual(PULSES);
});
test('Layers shows Pulses after Mirror and Array, with an eye', async ({ page }) => {
  await boot(page, icon([{ ...AIR, array: { kind: 'row', count: 2, rows: 1, spacing: 3, angle: 90, sweep: 360, x: 12, y: 12 }, pulses: PULSES }, BODY])); await button(page, 'Layers').tap(); await expect(button(page, 'Modifiers of air')).toContainText('Array, Pulses'); await button(page, 'Modifiers of air').tap(); await button(page, 'Hide Pulses of air').tap(); let now = await state(page); expect(now.pulses).toEqual({ ...PULSES, off: true }); expect(now.drawn).toEqual([2, 1]);
  await button(page, 'Show Pulses of air').tap(); now = await state(page); expect(now.pulses).toEqual(PULSES); expect(now.drawn).toEqual([8, 1]); await button(page, 'Pulses of air').tap(); await expect(strip(page)).toBeVisible();
});
test('moving the layer keeps its path, and a reload keeps Pulses', async ({ page }) => {
  await boot(page, icon([{ ...AIR, pulses: PULSES }, BODY])); await pick(page, 0); await drag(page, [5, 12], [7, 14]); expect((await state(page)).pulses).toEqual(PULSES); await page.waitForTimeout(900); await page.reload(); await page.waitForFunction(() => window.__gw?.ready); const now = await state(page); expect([now.pulses, now.drawn]).toEqual([PULSES, [4, 1]]);
});
test.describe('Reduce Motion', () => { test.use({ contextOptions: { reducedMotion: 'reduce' } }); test('the pulses stand still at full strength', async ({ page }) => {
  await boot(page, icon([{ ...AIR, pulses: PULSES }, BODY], { animation: { on: true, seconds: .5, repeat: 'loop', ease: 'smooth', at: 0, frames: ['a'] } })); const first = await preview(page); await page.waitForTimeout(400); expect(await preview(page)).toBe(first); expect(first).not.toContain('opacity="0');
}); });
for (const [name, viewport] of [['landscape', { width: 1194, height: 750 }], ['portrait', { width: 834, height: 1110 }]]) test(`the strip and its row fit, ${name}`, async ({ page }) => {
  await page.setViewportSize(viewport); await boot(page); await pick(page, 0); await button(page, 'Pulses').tap(); const wrong = await page.evaluate(() => [...document.querySelectorAll('#drawPulses button, .draw-dock button')].filter(e => e.offsetParent).map(e => [e.getAttribute('aria-label') || e.textContent, e.getBoundingClientRect()]).filter(([, r]) => r.left < -.5 || r.right > innerWidth + .5 || r.bottom > innerHeight + .5 || r.top < -.5 || r.height < 43.5).map(([label]) => label)); expect(wrong).toEqual([]);
});
test('Pulses on a shape in the mirror of the icon, and on a whole Boolean group, keep the drawing', async ({ page }) => {
  await boot(page, icon([AIR, BODY], { symmetry: { mirror: 'x', rotate: 1, oneSided: 'left', settled: true } })); await pick(page, 0); expect((await state(page)).drawn).toEqual([2, 2]); await button(page, 'Pulses').tap(); expect((await state(page)).drawn).toEqual([6, 2]); await button(page, 'Undo').tap(); expect((await state(page)).drawn).toEqual([2, 2]);
  const both = { op: 'union', name: 'puff', children: [AIR, pen('low', [[4, 15], [4, 17]])], symmetry: { mirror: 'x', rotate: 1, half: true, axis: { x: 6, y: 12, angle: 0 } } }; await boot(page, { ...icon([BODY]), layers: [{ id: 'l0', name: 'puff', paint: 'stroke', node: both }] }); await page.evaluate(() => { const w = window.__gw; w.setTool('select'); w.S.sel = [{ l: 0, p: [] }]; w.refresh(true); }); await button(page, 'Pulses').tap(); expect((await state(page)).drawn).toEqual([12]); await expect(strip(page)).toBeVisible();
});
test('an animated icon without Pulses and with one keyframe does not redraw its previews', async ({ page }) => {
  await boot(page, icon([AIR, BODY], { animation: { on: true, seconds: .5, repeat: 'loop', ease: 'smooth', at: 0, frames: ['a'] } })); const count = await page.evaluate(() => new Promise(done => { let n = 0; const seen = new MutationObserver(list => { n += list.length; }); seen.observe(document.querySelector('#drawLight'), { childList: true, subtree: true }); setTimeout(() => done(n), 500); })); expect(count).toBe(0);
});
test('the strip reads well, and near the edge the path is short enough to hold its end', async ({ page }) => {
  await boot(page, icon([{ shape: 'circle', name: 'air', cx: 20, cy: 12, r: 1 }, BODY])); await pick(page, 0); await button(page, 'Pulses').tap(); expect(await strip(page).locator('output:visible').allTextContents()).toEqual(['3', '1×', '0%']); expect((await state(page)).pulses).toMatchObject({ x: 3, y: 0 });
  const inside = () => page.evaluate(() => { const b = document.querySelector('[data-pulse-handle]').getBoundingClientRect(), c = document.querySelector('#canvas').getBoundingClientRect(); return b.left >= c.left && b.right <= c.right && b.top >= c.top && b.bottom <= c.bottom; }); expect(await inside()).toBe(true);
  await page.evaluate(() => { const w = window.__gw; w.S.glyph.layers[0].node.children[0].pulses.x = 30; w.refresh(true); }); expect(await inside()).toBe(true);
});
test('a shape that joins a group keeps its Pulses within reach', async ({ page }) => {
  await boot(page, icon([{ ...AIR, pulses: PULSES }, BODY])); await pick(page, 0, 1); await button(page, 'Layers').tap(); await button(page, 'New group').tap(); await button(page, 'More for Group').tap(); await page.getByRole('switch', { name: 'Boolean' }).tap(); await button(page, 'Modifiers of air').tap(); await button(page, 'Pulses of air').tap(); await expect(strip(page)).toBeVisible();
  await strip(page).getByRole('button', { name: 'Remove', exact: true }).tap(); expect((await state(page)).drawn).toEqual([2]);
  await boot(page, icon([{ ...AIR, pulses: PULSES }])); await pick(page, 0); await page.evaluate(() => window.__gw.group('union')); const node = await page.evaluate(() => window.__gw.S.glyph.layers[0].node.children[0]); expect(node.pulses).toEqual(PULSES); expect(node.children[0].pulses).toBeUndefined();
});
test('Pulses takes no room from Layers: it shares a row with the color', async ({ page }) => {
  await boot(page); await pick(page, 0); const [a, b] = await Promise.all(['color', 'pulses'].map(name => page.locator(`.draw-dock [data-draw="${name}"]`).boundingBox())); expect(Math.abs(a.y - b.y)).toBeLessThan(1); expect(Math.min(a.width, b.width)).toBeGreaterThanOrEqual(60); expect(await page.locator('#drawColorName').evaluate(e => e.scrollWidth <= e.clientWidth)).toBe(true);
});
