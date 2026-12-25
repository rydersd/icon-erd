import { test, expect } from '@playwright/test';

// Draw changes only what is selected; anything else it draws is a new object. A tap on a selected layer lets go of it.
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

const row = (page, name) => page.locator('#drawRows').getByRole('button', { name: `Select ${name}`, exact: true }), sel = async page => (await state(page)).sel;

test('with nothing selected a stroke from a line, an anchor or an end point is a new object', async ({ page }) => {
  await boot(page, icon([LINE, BOX])); const before = await state(page), old = before.forms.map(xy); expect(before.sel).toEqual([]);
  await draw(page, [[12, 6], [12, 12]]); let now = await state(page); expect(now.forms).toHaveLength(3); expect(now.forms.slice(0, 2).map(xy)).toEqual(old); expect(now.undo).toBe(before.undo + 1); expect(now.sel).toEqual([{ l: 0, p: [2] }]);
  await draw(page, [[21, 6], [21, 12]]); await draw(page, [[4, 20], [9, 15]]); now = await state(page); expect(now.forms).toHaveLength(5); expect(now.forms.slice(0, 2).map(xy)).toEqual(old);
  await button(page, 'Undo').tap(); await button(page, 'Undo').tap(); await button(page, 'Undo').tap(); expect((await state(page)).json).toBe(before.json);
});
test('the selected shape is still reshaped, and one that is not selected is left alone', async ({ page }) => {
  await boot(page, icon([LINE, pen('other', [[3, 16], [21, 16]])])); await tap(page, 12, 6); expect(await sel(page)).toEqual([{ l: 0, p: [0] }]); await draw(page, [[8, 6], [12, 10], [16, 6]]); let now = await state(page); expect(now.forms).toHaveLength(2); expect(xy(now.forms[0]).length).toBeGreaterThan(2);
  await draw(page, [[12, 16], [12, 20]]); now = await state(page); expect(now.forms).toHaveLength(3); expect(xy(now.forms.find(f => f.name === 'other'))).toEqual([[3, 16], [21, 16]]);
});
test('the Pencil lights up only what a stroke would take', async ({ page }) => {
  await boot(page, icon([LINE])); const at = await page.evaluate(() => { const p = new DOMPoint(21, 6).matrixTransform(document.querySelector('#canvas').getScreenCTM()); return [p.x, p.y]; }), shot = () => page.locator('#gSel').evaluate(g => g.childElementCount);
  await page.mouse.move(at[0], at[1] + 200); const none = await shot(); await page.mouse.move(...at); expect(await shot()).toBe(none); await tap(page, 12, 6); await page.mouse.move(at[0], at[1] + 200); const some = await shot(); await page.mouse.move(...at); expect(await shot()).toBeGreaterThan(some);
});
test('a tap on an end point of another shape selects that shape and changes nothing', async ({ page }) => {
  await boot(page, icon([LINE])); const { json } = await state(page); await tap(page, 21, 6); const now = await state(page); expect(now.sel).toEqual([{ l: 0, p: [0] }]); expect(now.json).toBe(json); await expect(button(page, 'Finish')).toHaveCount(0);
});
test('in Layers a second tap lets go of the layer, and the next stroke is a new object', async ({ page }) => {
  await boot(page, icon([LINE, BOX])); await button(page, 'Layers').tap(); await row(page, 'line').tap(); expect(await sel(page)).toEqual([{ l: 0, p: [0] }]); await expect(row(page, 'line')).toHaveAttribute('aria-pressed', 'true');
  await row(page, 'line').tap(); expect(await sel(page)).toEqual([]); await expect(row(page, 'line')).toHaveAttribute('aria-pressed', 'false'); await expect(page.locator('#drawSelection')).toBeHidden(); await draw(page, [[12, 6], [12, 12]]); expect((await state(page)).forms).toHaveLength(3);
  await button(page, 'Select').tap(); await row(page, 'line').tap(); await row(page, 'box').tap(); await button(page, 'Select').tap(); await row(page, 'box').tap(); expect(await sel(page)).toEqual([{ l: 0, p: [1] }]); await row(page, 'box').tap(); expect(await sel(page)).toEqual([]);
});
test('holding still on a shape that is not selected changes nothing in Draw', async ({ page }) => {
  await boot(page, icon([LINE])); const { json } = await state(page); await draw(page, [[12, 6]], { hold: 650 }); const now = await state(page); expect(now.json).toBe(json); expect(now.sel).toEqual([{ l: 0, p: [0] }]); await draw(page, [[12, 6]], { hold: 650 }); expect(xy((await state(page)).forms[0])).toHaveLength(3);
});
