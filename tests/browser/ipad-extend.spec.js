import { test, expect } from '@playwright/test';

// Edge tool: dragging an end of a selected edge makes it longer along its own angle.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const pen = (name, pts, closed = false, more = {}) => ({ shape: 'pen', name, closed, pts: pts.map(([x, y]) => ({ x, y })), ...more });
const HANDLE = pen('handle', [[8, 8], [9, 18], [14, 18], [13, 8]]), BODY = pen('body', [[2, 4], [20, 4]]);
async function boot(page, children = [HANDLE], more = {}) {
  await page.addInitScript(() => localStorage.setItem('gw-draw-snap', JSON.stringify({ step: 1, on: false }))); await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 'e.json', 'replace'); window.__gw.loadGlyph(0); }, { name: 'one', group: 'Shapes', weight: 1.4, layers: [{ id: 'l', name: 'l', paint: 'stroke', node: { op: 'union', children }, ...more }] }); await button(page, 'Edge').tap();
}
const button = (page, name) => page.getByRole('button', { name, exact: true }), pressed = (locator, on) => expect(locator).toHaveAttribute('aria-pressed', String(on)), note = page => page.locator('#drawEdgeNote'), bar = page => page.locator('#drawPoint .point-readout');
const at = (page, [x, y]) => page.evaluate(([x, y]) => { const p = new DOMPoint(x, y).matrixTransform(document.querySelector('#canvas').getScreenCTM()); return [p.x, p.y]; }, [x, y]), tap = async (page, ...p) => page.touchscreen.tap(...await at(page, p));
const drag = async (page, a, b) => { await page.mouse.move(...await at(page, a)); await page.mouse.down(); for (let i = 1; i <= 6; i++) await page.mouse.move(...await at(page, [a[0] + (b[0] - a[0]) * i / 6, a[1] + (b[1] - a[1]) * i / 6])); await page.mouse.up(); };
const state = page => page.evaluate(() => { const { S } = window.__gw; return { edges: S.edges.map(e => e.index), undo: S.undo.length, tool: S.tool, nodes: S.glyph.layers.flatMap(l => l.node.children || [l.node]).map(n => ({ name: n.name, closed: n.closed, pts: n.pts?.map(p => [p.x, p.y]) })) }; });
const way = ([a, b]) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, apart = (a, b) => { const d = Math.abs(way(a) - way(b)) % 180; return Math.min(d, 180 - d); }, side = (pts, i) => [pts[i], pts[(i + 1) % pts.length]];
const angle = (pts, i) => way(side(pts, i)), points = async page => (await state(page)).nodes[0].pts, close = (a, b, by = .15) => { expect(Math.abs(a[0] - b[0])).toBeLessThan(by); expect(Math.abs(a[1] - b[1])).toBeLessThan(by); };

test('an end is dragged further along the angle of its edge, in one step, and Undo brings it back', async ({ page }) => {
  await boot(page); await tap(page, 8.5, 13); await expect(page.locator('#gSel [data-edge-end]')).toHaveCount(2); const before = await state(page), was = angle(before.nodes[0].pts, 0); await drag(page, [8, 8], [9.5, 5.9]); const now = await state(page), { pts } = now.nodes[0];
  expect(pts[0][1]).toBeLessThan(6.4); expect(Math.abs(angle(pts, 0) - was)).toBeLessThan(.01); expect(pts.slice(1)).toEqual([[9, 18], [14, 18], [13, 8]]); expect(now.undo).toBe(before.undo + 1); expect(now.edges).toEqual([0]); await button(page, 'Undo').tap(); expect(await points(page)).toEqual(before.nodes[0].pts);
});
test('both sides of a handle go into the body together, and the end stays square', async ({ page }) => {
  await boot(page); await tap(page, 8.5, 13); await tap(page, 13.5, 13); await page.mouse.move(...await at(page, [13, 8])); await page.mouse.down(); await page.mouse.move(...await at(page, [12.9, 7])); await page.mouse.move(...await at(page, [12.8, 6])); await expect(page.locator('#gSel [data-extend]')).toHaveCount(1); await expect(bar(page)).toContainText('Longer 2.0'); await page.mouse.up(); await expect(page.locator('#gSel [data-extend]')).toHaveCount(0);
  let pts = await points(page); close(pts[0], [7.8, 6]); close(pts[3], [12.8, 6]); expect(pts.slice(1, 3)).toEqual([[9, 18], [14, 18]]); await drag(page, [9, 18], [9.2, 20]); pts = await points(page); close(pts[1], [9.2, 20]); close(pts[2], [14.2, 20]); expect(Math.abs(angle(pts, 1))).toBeLessThan(.01);
});
test('the end holds where its line crosses another shape, and can go past it', async ({ page }) => {
  await boot(page, [HANDLE, BODY]); await tap(page, 8.5, 13); await page.mouse.move(...await at(page, [8, 8])); await page.mouse.down(); await page.mouse.move(...await at(page, [7.8, 6])); await page.mouse.move(...await at(page, [7.6, 4.12])); await expect(page.locator('#gSel [data-extend-stop]')).toHaveCount(1); await page.mouse.up(); close((await points(page))[0], [7.6, 4], .002);
  await drag(page, [7.6, 4], [7.5, 2.5]); close((await points(page))[0], [7.45, 2.5]);
});
test('it also holds at the reflected half of a shape', async ({ page }) => {
  await boot(page, [{ ...HANDLE, pts: [[8, 20], [9, 14], [14, 14], [13, 20]].map(([x, y]) => ({ x, y })), unmirrored: true }, BODY]); await page.evaluate(() => { const w = window.__gw; w.S.glyph.symmetry = { mirror: 'y', rotate: 1, oneSided: 'top' }; w.commit(); w.refresh(true); });
  await tap(page, 8.5, 17); await drag(page, [8, 20], [8, 20.9]); let pts = await points(page); expect(pts[0][1]).toBeGreaterThan(20.6); await drag(page, pts[0], [pts[0][0], 20.1]); close((await points(page))[0], [8, 20], .002);
});
test('with Snap on the end stops at the lines of the grid and keeps the angle', async ({ page }) => {
  await boot(page); await page.evaluate(() => { window.__gw.S.snap = 1; }); await tap(page, 8.5, 13); await drag(page, [8, 8], [7.8, 5.8]); const pts = await points(page); expect(pts[0]).toEqual([7.8, 6]);
});
test('a tap on a grip is a tap on the edge, a short edge moves by its middle, and an unselected edge has no grips', async ({ page }) => {
  await boot(page, [pen('short', [[6, 10], [7.5, 10], [7.5, 16]])]); await tap(page, 6.75, 10); await drag(page, [6.75, 10], [6.75, 8]); let pts = await points(page); close(pts[0], [6, 8]); close(pts[1], [7.5, 8]); await tap(page, 6.05, 8); expect((await state(page)).edges).toEqual([]); expect(await points(page)).toEqual(pts);
  await drag(page, [7.5, 15.5], [9.5, 15.5]); pts = await points(page); close(pts[2], [9.5, 16]); close(pts[1], [9.5, 8]);
});
test('shorter, but never turned over', async ({ page }) => {
  await boot(page); await tap(page, 8.5, 13); await drag(page, [8, 8], [10, 23]); const pts = await points(page); expect(pts[0][1]).toBeLessThan(18); expect(pts[0][1]).toBeGreaterThan(17.8);
});
test('each move of the end is drawn within 60 ms', async ({ page }) => {
  await boot(page, [HANDLE, BODY]); await tap(page, 8.5, 13); await tap(page, 13.5, 13); const [from, to] = [await at(page, [8, 8]), await at(page, [7.5, 3])];
  const slowest = await page.evaluate(([from, to]) => { const cv = document.querySelector('#canvas'), send = (type, [x, y]) => { const t = performance.now(); cv.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType: 'mouse', isPrimary: true, button: type === 'pointermove' ? -1 : 0, buttons: 1, clientX: x, clientY: y })); return performance.now() - t; }; cv.setPointerCapture = () => {}; const times = [send('pointerdown', from)]; for (let i = 1; i <= 8; i++) times.push(send('pointermove', from.map((v, k) => v + (to[k] - v) * i / 8))); times.push(send('pointerup', to)); return Math.max(...times); }, [from, to]); expect(slowest).toBeLessThan(60); expect((await points(page))[0][1]).toBeLessThan(4);
});
