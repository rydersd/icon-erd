import { test, expect } from '@playwright/test';

// Snap lines: dragged points stay on the lines beside them and land on other lines, apart from Snap grid.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const pen = (name, pts, closed = false, more = {}) => ({ shape: 'pen', name, closed, pts: pts.map(([x, y]) => ({ x, y })), ...more });
const HANDLE = pen('handle', [[7, 6], [9, 16], [15, 16], [17, 6]]), BODY = pen('body', [[2, 4], [20, 4]]);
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

const only = (page, grid, lines) => page.evaluate(([grid, lines]) => { window.__gw.S.snap = grid; window.__gw.S.lines = lines; }, [grid, lines]), pull = async (page, a, b) => { await page.mouse.move(...await at(page, a)); await page.mouse.down(); for (let i = 1; i <= 6; i++) await page.mouse.move(...await at(page, [a[0] + (b[0] - a[0]) * i / 6, a[1] + (b[1] - a[1]) * i / 6])); };
const both = async page => { await button(page, 'Anchor').tap(); await button(page, 'Marquee').tap(); await drag(page, [6, 14], [18, 18]); expect(await page.evaluate(() => window.__gw.S.selectedAnchors.map(a => a.index).sort())).toEqual([1, 2]); };

test('the bottom of a handle goes along its sides, as two points and as an edge', async ({ page }) => {
  await boot(page); await both(page); const was = await points(page); await pull(page, [9, 16], [9.6, 18.5]); await expect(page.locator('#gSel [data-extend]')).toHaveCount(1); await page.mouse.up(); await expect(page.locator('#gSel [data-extend]')).toHaveCount(0); let pts = await points(page);
  for (const i of [0, 2]) expect(Math.abs(angle(pts, i) - angle(was, i))).toBeLessThan(.02); expect(pts[1][1]).toBeGreaterThan(18); expect(Math.abs(pts[1][1] - pts[2][1])).toBeLessThan(.001); expect([pts[0], pts[3]]).toEqual([was[0], was[3]]);
  await button(page, 'Edge').tap(); await tap(page, 12, pts[1][1]); await drag(page, [12, pts[1][1]], [12.2, 14]); pts = await points(page); for (const i of [0, 2]) expect(Math.abs(angle(pts, i) - angle(was, i))).toBeLessThan(.02); expect(pts[1][1]).toBeLessThan(14.6);
});
test('across the line, or with Snap lines off, points go where the Pencil goes', async ({ page }) => {
  await boot(page); await both(page); await drag(page, [9, 16], [12, 16.5]); let pts = await points(page); close(pts[1], [12, 16.5]); close(pts[2], [18, 16.5]); await button(page, 'Undo').tap(); await only(page, 0, false); await both(page); await drag(page, [9, 16], [9, 18.5]); pts = await points(page); close(pts[1], [9, 18.5], .05); close(pts[2], [15, 18.5], .05);
});
test('the grid and the lines are apart: each alone, and both together', async ({ page }) => {
  await boot(page, [pen('slant', [[4, 4], [7, 13.3]])]); const start = await points(page), reset = () => button(page, 'Undo').tap(), go = async () => { await button(page, 'Anchor').tap(); await tap(page, 5.5, 8.65); await drag(page, [7, 13.3], [7.9, 15.9]); return points(page); };
  await only(page, 1, false); let pts = await go(); expect([pts[1][0] - 7, +(pts[1][1] - 13.3).toFixed(4)]).toEqual([1, 3]); await reset(); expect(await points(page)).toEqual(start);
  await only(page, 1, true); pts = await go(); expect(pts[1][1]).toBe(16); expect(Math.abs(angle(pts, 0) - angle(start, 0))).toBeLessThan(.01); await reset();
  await only(page, 0, true); pts = await go(); expect(pts[1][1] % 1).not.toBe(0); expect(Math.abs(angle(pts, 0) - angle(start, 0))).toBeLessThan(.01);
});
test('it holds where the line crosses another shape, and a free point lands on another line; not with Snap lines off', async ({ page }) => {
  const slant = pen('slant', [[14, 14], [14, 10]]), go = async (a, b) => { await button(page, 'Anchor').tap(); await tap(page, 14, 13); await drag(page, a, b); return (await points(page))[1]; };
  await boot(page, [slant, BODY]); close(await go([14, 10], [14.05, 4.15]), [14, 4], .001); await button(page, 'Undo').tap(); close(await go([14, 10], [6, 4.15]), [6, 4], .02); expect((await points(page))[1][1]).toBe(4); await button(page, 'Undo').tap();
  await only(page, 0, false); const [, y] = await go([14, 10], [6, 4.15]); expect(Math.abs(y - 4.15)).toBeLessThan(.05); await button(page, 'Undo').tap(); await button(page, 'Edge').tap(); await tap(page, 14, 12); await drag(page, [14, 10], [14, 4.15]); expect((await points(page))[1][1]).not.toBe(4);
});
test('in Draw one point of the selected path goes along its line too', async ({ page }) => {
  await boot(page); await button(page, 'Draw').tap(); await tap(page, 8, 11); await drag(page, [9, 16], [9.6, 18]); const pts = await points(page); expect(Math.abs(angle(pts, 0) - way([[7, 6], [9, 16]]))).toBeLessThan(.02); expect(pts[1][1]).toBeGreaterThan(17.5); expect(pts[2]).toEqual([15, 16]);
});
test('the two switches are apart and remembered', async ({ page }) => {
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready); await page.locator('[data-draw="view"]').tap(); await pressed(button(page, 'Snap grid'), true); await pressed(button(page, 'Snap lines'), true);
  await button(page, 'Snap grid').tap(); await pressed(button(page, 'Snap grid'), false); await pressed(button(page, 'Snap lines'), true); await button(page, 'Snap lines').tap(); await button(page, 'Snap grid').tap(); await pressed(button(page, 'Snap grid'), true); await pressed(button(page, 'Snap lines'), false);
  await page.reload(); await page.waitForFunction(() => window.__gw?.ready); await pressed(button(page, 'Snap grid'), true); await pressed(button(page, 'Snap lines'), false);
});
test('each move along a line is drawn within 60 ms', async ({ page }) => {
  await boot(page, [HANDLE, BODY]); await both(page); const [from, to] = [await at(page, [9, 16]), await at(page, [9.8, 20])];
  const slowest = await page.evaluate(([from, to]) => { const cv = document.querySelector('#canvas'), send = (type, [x, y]) => { const t = performance.now(); cv.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType: 'mouse', isPrimary: true, button: type === 'pointermove' ? -1 : 0, buttons: 1, clientX: x, clientY: y })); return performance.now() - t; }; cv.setPointerCapture = () => {}; const times = [send('pointerdown', from)]; for (let i = 1; i <= 8; i++) times.push(send('pointermove', from.map((v, k) => v + (to[k] - v) * i / 8))); times.push(send('pointerup', to)); return Math.max(...times); }, [from, to]); expect(slowest).toBeLessThan(60); expect((await points(page))[1][1]).toBeGreaterThan(19);
});
