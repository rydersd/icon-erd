import { test, expect } from '@playwright/test';

// TOUCH-02 step 6: drawing by hand in the draw layout, clean shapes by holding, reshaping by drawing over, Booleans by position.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const pen = (name, pts, closed = false) => ({ shape: 'pen', name, closed, pts: pts.map(([x, y]) => ({ x, y })) });
const LINE = pen('line', [[3, 6], [21, 6]]), BOX = pen('box', [[4, 4], [20, 4], [20, 20], [4, 20]], true);
const icon = (children = [], paint = 'stroke', more = {}) => ({ name: 'one', group: 'Shapes', weight: 1.6, layers: [{ id: 'a', name: 'a', paint, node: { op: 'union', children } }], ...more });
async function boot(page, source = icon()) {
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 'c.json', 'replace'); window.__gw.loadGlyph(0); }, source); await button(page, 'Draw').tap();
}
const button = (page, name) => page.getByRole('button', { name, exact: true });
/** the Pencil along points in icon units, many small moves with a little tremor; `up` lifts it, `hold` waits first */
async function draw(page, points, { up = 'pointerup', hold = 0, then = null } = {}) {
  await page.evaluate(async ([points, up, hold, then]) => {
    const cv = document.querySelector('#canvas'), m = cv.getScreenCTM(); cv.setPointerCapture = () => {}; let n = 0;
    const fire = (type, [x, y], shake = 0) => { const q = new DOMPoint(x + Math.sin(n * 2.4) * shake, y + Math.cos(n++ * 1.7) * shake).matrixTransform(m); cv.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'pen', isPrimary: true, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1, clientX: q.x, clientY: q.y })); };
    fire('pointerdown', points[0]);
    for (let i = 1; i < points.length; i++) { const [a, b] = [points[i - 1], points[i]], steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .3)); for (let k = 1; k <= steps; k++) fire('pointermove', [a[0] + (b[0] - a[0]) * k / steps, a[1] + (b[1] - a[1]) * k / steps], .03); }
    let last = points.at(-1); if (hold) await new Promise(done => setTimeout(done, hold)); if (then) { for (let k = 1; k <= 5; k++) fire('pointermove', [last[0] + (then[0] - last[0]) * k / 5, last[1] + (then[1] - last[1]) * k / 5]); last = then; }
    if (up) fire(up, last);
  }, [points, up, hold, then]);
}
const circle = (cx, cy, r, n = 40) => Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.sin(i / n * 2 * Math.PI), cy - r * Math.cos(i / n * 2 * Math.PI)]);
const tap = (page, x, y) => draw(page, [[x, y]]);
const state = page => page.evaluate(() => { const { S } = window.__gw, out = []; const walk = n => { if (n.shape) out.push(n); (n.children || []).forEach(walk); }; S.glyph.layers.forEach(l => walk(l.node)); return { forms: out, groups: S.glyph.layers.flatMap(l => l.node.children || []).filter(n => n.boolean).map(g => g.children.map(c => c.combine || 'base')), layers: S.glyph.layers.length, undo: S.undo.length, sel: S.sel, d: S.resolved.map(r => r.d), json: JSON.stringify(S.glyph) }; });
const xy = node => node.pts.map(p => [p.x, p.y]);

test('a stroke becomes a smooth path with few anchors, in one undo step; nothing is stored before the Pencil lifts', async ({ page }) => {
  await boot(page); const before = await state(page), wave = Array.from({ length: 37 }, (_, i) => [3 + i / 2, 12 - 5 * Math.sin(i / 36 * 2 * Math.PI)]);
  await draw(page, wave, { up: null }); await expect(page.locator('#gStroke [data-stroke="hand"]')).toHaveCount(1); expect((await state(page)).json).toBe(before.json);
  await draw(page, wave, { up: 'pointercancel' }); expect((await state(page)).json).toBe(before.json); await expect(page.locator('#gStroke > *')).toHaveCount(0);
  await draw(page, wave); const now = await state(page); expect(now.forms).toHaveLength(1); expect(now.forms[0].pts.length).toBeLessThanOrEqual(5); expect(now.forms[0].closed).toBe(false); expect(now.undo).toBe(before.undo + 1); expect(now.sel).toHaveLength(1);
  await button(page, 'Undo').tap(); expect((await state(page)).json).toBe(before.json);
});

test('corners land on the grid with Snap on, and a stroke back to its start closes', async ({ page }) => {
  await boot(page); await draw(page, [[4.2, 17.9], [12.1, 5.2], [19.8, 18.1], [4.4, 18.2]]); const { forms } = await state(page); expect(forms).toHaveLength(1); expect(forms[0].closed).toBe(true); expect(xy(forms[0]).map(String).sort()).toEqual([[4, 18], [12, 5], [20, 18]].map(String).sort());
});

test('tapping still places points, and a stroke afterwards is a path of its own', async ({ page }) => {
  await boot(page); for (const p of [[4, 4], [10, 4], [10, 10]]) await tap(page, ...p); await expect(button(page, 'Finish')).toBeVisible(); await draw(page, [[4, 20], [20, 20]]); const { forms } = await state(page); expect(forms.map(xy)).toEqual([[[4, 4], [10, 4], [10, 10]], [[4, 20], [20, 20]]]);
  await tap(page, 15, 8); await draw(page, [[14, 14], [20, 14]]); expect((await state(page)).forms).toHaveLength(3); // one stray point is not kept
});

test('holding still at the end makes a clean shape, and dragging on sizes it', async ({ page }) => {
  await boot(page); await draw(page, circle(12, 12, 5.8), { hold: 650, up: null }); await expect(page.locator('#gStroke [data-stroke="circle"]')).toHaveCount(1); await draw(page, circle(12, 12, 5.8), { up: 'pointercancel' }); expect((await state(page)).forms).toHaveLength(0);
  await draw(page, circle(12, 12, 5.8), { hold: 650, then: [12, 4.2] }); let now = await state(page); expect(now.forms).toHaveLength(1); expect(now.forms[0]).toMatchObject({ shape: 'circle', cx: 12, cy: 12, r: 8 });
  await button(page, 'Undo').tap(); await draw(page, [[5.1, 5], [19, 5.2], [18.9, 14], [5, 14.1], [5, 5.3]], { hold: 650 }); now = await state(page); expect(now.forms[0]).toMatchObject({ shape: 'rect', x: 5, y: 5, w: 14, h: 9 });
  await button(page, 'Undo').tap(); await draw(page, [[4, 12.1], [12, 11.8], [20, 12.2]], { hold: 650, then: [20, 16] }); now = await state(page); expect(xy(now.forms[0])).toEqual([[4, 12], [20, 16]]);
});

test('drawing away from an end point continues that path, and back to its other end closes it', async ({ page }) => {
  await boot(page, icon([LINE])); await tap(page, 12, 6); await draw(page, [[21, 6], [21, 18], [12, 18]]); let now = await state(page); expect(now.forms.map(xy)).toEqual([[[3, 6], [21, 6], [21, 18], [12, 18]]]);
  await draw(page, [[12, 18], [3, 18], [3, 6]]); now = await state(page); expect(now.forms).toHaveLength(1); expect(now.forms[0].closed).toBe(true); expect(xy(now.forms[0])).toHaveLength(6 - 1);
});

test('drawing over the line of the selected shape reshapes it instead of adding a path', async ({ page }) => {
  await boot(page, icon([LINE])); await tap(page, 12, 6); const arch = Array.from({ length: 21 }, (_, i) => [8 + i * .4, 6 + 6 * Math.sin(i / 20 * Math.PI)]); await draw(page, arch.slice(0, 8), { up: null }); await draw(page, arch, { up: 'pointercancel' }); const before = await state(page); await draw(page, arch); const now = await state(page);
  expect(now.forms).toHaveLength(1); expect(xy(now.forms[0])[0]).toEqual([3, 6]); expect(xy(now.forms[0]).at(-1)).toEqual([21, 6]); expect(Math.max(...xy(now.forms[0]).map(p => p[1]))).toBeGreaterThan(11); expect(now.undo).toBe(before.undo + 1);
});

test('a closed shape is reshaped when the stroke comes back to its line; otherwise nothing changes and it says why', async ({ page }) => {
  await boot(page, icon([BOX])); await tap(page, 4, 12); const before = await state(page); await draw(page, [[4, 12], [8, 12]]); expect((await state(page)).json).toBe(before.json); await expect(page.locator('#status.err')).toHaveText('End the stroke on the line to reshape a closed shape.');
  await draw(page, [[4, 8], [9, 12], [4, 16]]); const now = await state(page); expect(now.forms).toHaveLength(1); expect(now.forms[0].closed).toBe(true); expect(xy(now.forms[0])).toContainEqual([9, 12]); expect(xy(now.forms[0])).toHaveLength(7);
});

test('with Mirror on, the reflected line is reshaped like the real one', async ({ page }) => {
  await boot(page, icon([pen('side', [[4, 4], [4, 20]])])); await tap(page, 4, 12); await button(page, 'Mirror').tap(); await draw(page, [[20, 8], [16, 12], [20, 16]]); const { forms } = await state(page); expect(forms).toHaveLength(1); expect(xy(forms[0])).toContainEqual([8, 12]);
});

test('a tap on a line selects it, a second tap adds an anchor', async ({ page }) => {
  await boot(page, icon([LINE])); await tap(page, 12, 6); let now = await state(page); expect(now.sel).toEqual([{ l: 0, p: [0] }]); expect(xy(now.forms[0])).toHaveLength(2); await tap(page, 12, 6); now = await state(page); expect(xy(now.forms[0])).toHaveLength(3); expect(now.forms).toHaveLength(1);
});

test('a closed shape drawn inside a solid cuts it; the chip turns that into Join or Apart and back', async ({ page }) => {
  await boot(page, icon([BOX], 'fill')); const chip = page.locator('#drawChip'), before = await state(page); await draw(page, circle(12, 12, 3)); let now = await state(page); expect(now.groups).toEqual([['base', 'cut']]); expect(now.undo).toBe(before.undo + 1); await expect(chip).toBeVisible(); await expect(button(page, 'Cut')).toHaveAttribute('aria-pressed', 'true');
  expect(await chip.locator('button').evaluateAll(all => all.every(b => b.offsetWidth >= 44 && b.offsetHeight >= 44))).toBe(true); const cut = now.d;
  await button(page, 'Join').tap(); expect((await state(page)).groups).toEqual([['base', 'join']]); await button(page, 'Apart').tap(); now = await state(page); expect(now.groups).toEqual([]); expect(now.layers).toBe(2); expect(now.d[0]).toBe(before.d[0]); await expect(button(page, 'Apart')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Cut').tap(); expect((await state(page)).d).toEqual(cut); await button(page, 'Object').tap(); await page.waitForTimeout(600); /* a finger right after the Pencil is taken for a palm */ await page.touchscreen.tap(...await page.evaluate(() => { const p = new DOMPoint(23, 23).matrixTransform(document.querySelector('#canvas').getScreenCTM()); return [p.x, p.y]; })); await expect(chip).toBeHidden();
});

test('a closed shape over the edge of a solid joins it; beside it, or on an outline, it stays on its own', async ({ page }) => {
  await boot(page, icon([pen('small', [[4, 4], [12, 4], [12, 12], [4, 12]], true)], 'fill')); await draw(page, circle(14, 8, 3)); expect((await state(page)).groups).toEqual([['base', 'join']]); await draw(page, circle(18, 18, 2.500)); const now = await state(page); expect(now.groups).toHaveLength(1); expect(now.layers).toBe(2); await expect(page.locator('#drawChip')).toBeHidden();
  await boot(page, icon([BOX])); await draw(page, circle(12, 12, 3)); expect((await state(page)).groups).toEqual([]);
});

test('drawing right after a shape does not take hold of its curve handles', async ({ page }) => {
  await boot(page); await page.evaluate(() => { window.__gw.S.snap = 0; }); await draw(page, circle(12, 12, 6)); const first = await state(page), [px, py] = first.forms[0].pts.map(p => [p.x + p.out[0], p.y + p.out[1]])[0]; await draw(page, [[px, py - .1], [px + 2, py - 3]]); const now = await state(page); expect(now.forms).toHaveLength(2); expect(now.forms[0].pts).toEqual(first.forms[0].pts);
});
