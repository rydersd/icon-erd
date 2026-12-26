import { test, expect } from '@playwright/test';

// The Edge tool of the draw layout: picking the lines between points, Parallel and Right angle.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const pen = (name, pts, closed = false, more = {}) => ({ shape: 'pen', name, closed, pts: pts.map(([x, y]) => ({ x, y })), ...more });
const HANDLE = pen('handle', [[8, 6], [9.5, 18], [15, 19.5], [13, 6]]), BOX = pen('box', [[4, 4], [10, 4], [10, 10], [4, 10]], true);
async function boot(page, children = [HANDLE], more = {}) {
  await page.addInitScript(() => localStorage.setItem('gw-draw-snap', JSON.stringify({ step: 1, on: false }))); await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 'e.json', 'replace'); window.__gw.loadGlyph(0); }, { name: 'one', group: 'Shapes', weight: 1.4, layers: [{ id: 'l', name: 'l', paint: 'stroke', node: { op: 'union', children }, ...more }] }); await button(page, 'Edge').tap();
}
const button = (page, name) => page.getByRole('button', { name, exact: true }), pressed = (locator, on) => expect(locator).toHaveAttribute('aria-pressed', String(on)), note = page => page.locator('#drawEdgeNote'), bar = page => page.locator('#drawPoint .point-readout');
const at = (page, [x, y]) => page.evaluate(([x, y]) => { const p = new DOMPoint(x, y).matrixTransform(document.querySelector('#canvas').getScreenCTM()); return [p.x, p.y]; }, [x, y]), tap = async (page, ...p) => page.touchscreen.tap(...await at(page, p));
const drag = async (page, a, b) => { await page.mouse.move(...await at(page, a)); await page.mouse.down(); for (let i = 1; i <= 6; i++) await page.mouse.move(...await at(page, [a[0] + (b[0] - a[0]) * i / 6, a[1] + (b[1] - a[1]) * i / 6])); await page.mouse.up(); };
const state = page => page.evaluate(() => { const { S } = window.__gw; return { edges: S.edges.map(e => e.index), undo: S.undo.length, tool: S.tool, nodes: S.glyph.layers.flatMap(l => l.node.children || [l.node]).map(n => ({ name: n.name, closed: n.closed, pts: n.pts?.map(p => [p.x, p.y]) })) }; });
const way = ([a, b]) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, apart = (a, b) => { const d = Math.abs(way(a) - way(b)) % 180; return Math.min(d, 180 - d); }, side = (pts, i) => [pts[i], pts[(i + 1) % pts.length]];

test('two sides become parallel, then the end square to them: the case it was made for', async ({ page }) => {
  await boot(page); await pressed(button(page, 'Edge'), true); await tap(page, 8.75, 12); await expect(bar(page)).toContainText('Length'); await expect(button(page, 'Parallel')).toBeDisabled(); await tap(page, 14, 12.75); expect((await state(page)).edges).toEqual([0, 2]); await expect(bar(page)).toContainText('Between 1.'); await expect(page.locator('#gSel [data-edge]')).toHaveCount(2); await expect(page.locator('#gSel [data-edge-stays]')).toHaveCount(2);
  const n = (await state(page)).undo; await button(page, 'Parallel').tap(); let now = await state(page), { pts } = now.nodes[0]; expect(apart(side(pts, 0), side(pts, 2))).toBeLessThan(.01); expect(pts[0]).toEqual([8, 6]); expect(pts[3]).toEqual([13, 6]); expect(now.undo).toBe(n + 1); await expect(bar(page)).toContainText('Between 0.0°');
  await tap(page, (pts[1][0] + pts[2][0]) / 2, (pts[1][1] + pts[2][1]) / 2); expect((await state(page)).edges).toEqual([1]); await button(page, 'Right angle').tap(); now = await state(page); ({ pts } = now.nodes[0]); for (const i of [0, 2]) expect(apart(side(pts, 1), side(pts, i))).toBeGreaterThan(89.99); expect(apart(side(pts, 0), side(pts, 2))).toBeLessThan(.02); expect(pts[0]).toEqual([8, 6]); expect(pts[3]).toEqual([13, 6]); expect(now.undo).toBe(n + 2);
  await button(page, 'Undo').tap(); await button(page, 'Undo').tap(); expect((await state(page)).nodes[0].pts).toEqual([[8, 6], [9.5, 18], [15, 19.5], [13, 6]]);
});
test('a tap adds an edge and takes it back, empty canvas lets go, and Object and Anchor stay what they are', async ({ page }) => {
  await boot(page, [BOX, pen('line', [[14, 14], [20, 14], [20, 20]])]); await tap(page, 7, 4); await tap(page, 17, 14); expect(await page.evaluate(() => window.__gw.S.sel.length)).toBe(2); await tap(page, 7, 4); expect((await state(page)).edges).toEqual([0]); expect(await page.evaluate(() => window.__gw.S.sel)).toEqual([{ l: 0, p: [1] }]); expect((await state(page)).undo).toBe(0);
  await tap(page, 4, 20); expect((await state(page)).edges).toEqual([]); await expect(page.locator('#drawSelection')).toBeHidden(); await tap(page, 7, 4); await button(page, 'Anchor').tap(); await expect(page.locator('#gSel [data-edge]')).toHaveCount(0); await expect(page.locator('#drawEdges')).toBeHidden(); await button(page, 'Object').tap(); await pressed(button(page, 'Edge'), false);
});
test('without parallel sides one end is square and the note says so; a lone line asks for a second edge', async ({ page }) => {
  await boot(page, [pen('v', [[4, 4], [6, 16], [14, 17], [20, 5]]), pen('lone', [[3, 21], [20, 22]])]); await tap(page, 10, 16.5); await button(page, 'Right angle').tap(); await expect(note(page)).toHaveText('Square at one end: the sides are not parallel.'); await tap(page, 11.5, 21.5); const { undo } = await state(page); await button(page, 'Right angle').tap(); await expect(note(page)).toContainText('Select a second one'); expect((await state(page)).undo).toBe(undo);
});
test('dragging an edge moves both its points and nothing else, in one step', async ({ page }) => {
  await boot(page, [BOX]); await tap(page, 7, 10); await drag(page, [7, 4], [7, 2]); let now = await state(page); expect(now.nodes[0].pts.map(([x, y]) => [Math.round(x), Math.round(y)])).toEqual([[4, 2], [10, 2], [10, 10], [4, 10]]); expect(now.undo).toBe(1); expect(now.edges).toEqual([0]);
  await tap(page, 7, 10); expect((await state(page)).edges).toEqual([0, 2]); await drag(page, [7, 10], [9, 10]); now = await state(page); expect(now.nodes[0].pts.map(([x]) => Math.round(x))).toEqual([6, 12, 12, 6]);
});
test('Delete opens a closed line and divides an open one; a solid says why not', async ({ page }) => {
  await boot(page, [BOX, pen('line', [[4, 14], [10, 14], [16, 14], [20, 18]])]); await tap(page, 7, 4); await expect(button(page, 'Delete edge')).toBeVisible(); await button(page, 'Delete edge').tap(); let { nodes, undo } = await state(page); expect(nodes[0]).toEqual({ name: 'box', closed: false, pts: [[10, 4], [10, 10], [4, 10], [4, 4]] }); expect(undo).toBe(1);
  await tap(page, 13, 14); await button(page, 'Delete edge').tap(); expect((await state(page)).nodes.map(n => [n.name, n.pts.length])).toEqual([['box', 4], ['line 1', 2], ['line 2', 2]]); await tap(page, 7, 14); await button(page, 'Delete edge').tap(); expect((await state(page)).nodes.map(n => n.name)).toEqual(['box', 'line 2']);
  await boot(page, [BOX], { paint: 'both' }); await tap(page, 7, 4); await button(page, 'Delete edge').tap(); await expect(note(page)).toContainText('outline first'); expect((await state(page)).nodes[0].closed).toBe(true);
});
test('a shape that is not a path yet, edges of two shapes, and an area after Edge', async ({ page }) => {
  await boot(page, [{ shape: 'rect', name: 'rect', x: 4, y: 4, w: 6, h: 6 }, pen('slant', [[14, 5], [16, 18]], false, { transform: { rotate: 10 } })]); await tap(page, 4, 7); const { edges, nodes } = await state(page); expect(edges).toHaveLength(1); expect(nodes[0].pts).toHaveLength(4); await tap(page, 15, 11.5); expect((await state(page)).edges).toHaveLength(2); await button(page, 'Parallel').tap(); await expect(bar(page)).toContainText('Between 0.0°');
  await button(page, 'Marquee').tap(); await drag(page, [3, 3], [7, 7]); expect((await state(page)).tool).toBe('edge'); expect((await state(page)).edges).toHaveLength(2); await drag(page, [12, 1], [22, 22]); expect((await state(page)).edges).toEqual([0]);
});
test('with the mirror on, an edge on the reflected half is that of the original', async ({ page }) => {
  await boot(page, [pen('line', [[4, 6], [8, 6], [9, 16]])]); await page.evaluate(() => { const w = window.__gw; w.S.glyph.symmetry = { mirror: 'x', rotate: 1, oneSided: 'left' }; w.commit(); w.refresh(true); }); await tap(page, 18, 6); expect((await state(page)).edges).toEqual([0]); await tap(page, 15.5, 11); expect((await state(page)).edges).toEqual([0, 1]); await button(page, 'Right angle').tap(); const { pts } = (await state(page)).nodes[0]; expect(apart(side(pts, 0), side(pts, 1))).toBeGreaterThan(89.99);
});
test('the mouse and the Pencil show the edge they would take', async ({ page }) => {
  await boot(page, [BOX]); await page.mouse.move(...await at(page, [7, 4.1])); await expect(page.locator('#gSel [data-edge-hover]')).toHaveCount(1); await page.mouse.move(...await at(page, [18, 18])); await expect(page.locator('#gSel [data-edge-hover]')).toHaveCount(0);
});
for (const [width, height] of [[1376, 1000], [1194, 750], [1032, 1300], [834, 1110]]) test(`the edge buttons fit at ${width} wide`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await boot(page); await tap(page, 8.75, 12); await tap(page, 14, 12.75); const bad = await page.evaluate(() => { const el = document.querySelector('#drawSelection'), room = el.getBoundingClientRect(), dock = document.querySelector('.draw-dock').getBoundingClientRect(); return [...[...el.querySelectorAll('button, .slider, p')].filter(b => b.checkVisibility()).filter(b => { const r = b.getBoundingClientRect(); return b.scrollWidth > b.clientWidth + 1 || r.left < room.left - .5 || r.right > room.right + .5 || r.bottom > room.bottom + .5 || b.tagName === 'BUTTON' && (r.width < 43.9 || r.height < 43.9); }).map(b => b.textContent), ...(room.bottom > dock.bottom + .5 ? ['dock'] : [])]; }); expect(bad).toEqual([]);
});
test('one of Object, Edge and Anchor is always on, and Marquee selects what it says', async ({ page }) => {
  const on = () => page.getByRole('group', { name: 'Select', exact: true }).locator('button').evaluateAll(all => all.filter(b => b.hasAttribute('data-level')).map(b => b.dataset.draw));
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready); expect(await on()).toEqual(['object']); await boot(page, [BOX]); expect(await on()).toEqual(['edge']); await button(page, 'Draw').tap(); await pressed(button(page, 'Edge'), false); expect(await on()).toEqual(['edge']);
  await button(page, 'Marquee').tap(); expect(await on()).toEqual(['edge']); await drag(page, [3, 3], [7, 7]); expect((await state(page)).edges).toHaveLength(2); await button(page, 'Erase').tap(); await button(page, 'Anchor').tap(); expect(await on()).toEqual(['anchor']); await button(page, 'Object').tap(); expect(await on()).toEqual(['object']);
});
