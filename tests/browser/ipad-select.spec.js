import { test, expect } from '@playwright/test';

// The area tool of the draw layout, deleting what it caught, the groups of the tool rail, and Mirror for the selected shapes.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const pen = (name, pts, closed = false) => ({ shape: 'pen', name, closed, pts: pts.map(([x, y]) => ({ x, y })) });
const A = pen('a', [[3, 4], [8, 4]]), B = pen('b', [[3, 8], [8, 8], [8, 11]]), C = pen('c', [[4, 18], [9, 18]]);
const icon = children => ({ name: 'one', group: 'Shapes', weight: 1.4, layers: [{ id: 'l', name: 'l', paint: 'stroke', node: { op: 'union', children } }] });
async function boot(page, children = [A, B, C]) {
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 's.json', 'replace'); window.__gw.loadGlyph(0); }, icon(children));
}
const button = (page, name) => page.getByRole('button', { name, exact: true }), area = page => page.locator('[data-draw="area"]'), strip = page => page.locator('#drawMirror'), pressed = (locator, on) => expect(locator).toHaveAttribute('aria-pressed', String(on));
const stroke = (page, points) => page.evaluate(points => { const cv = document.querySelector('#canvas'), m = cv.getScreenCTM(); cv.setPointerCapture = () => {}; const fire = (type, [x, y]) => { const q = new DOMPoint(x, y).matrixTransform(m); cv.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'pen', isPrimary: true, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1, clientX: q.x, clientY: q.y })); }; fire('pointerdown', points[0]); for (let i = 1; i < points.length; i++) for (let k = 1; k <= 8; k++) fire('pointermove', points[i].map((v, a) => points[i - 1][a] + (v - points[i - 1][a]) * k / 8)); fire('pointerup', points.at(-1)); }, points);
const state = page => page.evaluate(() => { const { S } = window.__gw, node = s => s.p.reduce((n, i) => n.children[i], S.glyph.layers[s.l].node); return { names: S.glyph.layers.flatMap(l => l.node.children.map(n => n.name)), sel: S.sel.map(s => node(s).name), points: S.selectedAnchors.length, tool: S.tool, undo: S.undo.length, sym: S.glyph.symmetry, groups: S.glyph.layers.map(l => l.group?.name ?? null), subpaths: S.resolved.reduce((n, l) => n + l.d.split('M').length - 1, 0) }; });

test('a box takes every shape it touches, then Object is on and Delete removes them in one step', async ({ page }) => {
  await boot(page); await area(page).tap(); await pressed(area(page), true); await expect(area(page)).toHaveText('Marquee'); await stroke(page, [[2, 2.5], [6, 9]]); let now = await state(page); expect(now.sel).toEqual(['a', 'b']); expect(now.tool).toBe('select'); await pressed(area(page), false);
  await expect(button(page, 'Delete')).toHaveText('Delete'); await button(page, 'Delete').tap(); const after = await state(page); expect(after.names).toEqual(['c']); expect(after.undo).toBe(now.undo + 1); await button(page, 'Undo').tap(); expect((await state(page)).names).toEqual(['a', 'b', 'c']);
});
test('a second tap makes it a lasso, which is remembered; it takes what it goes around and leaves the rest', async ({ page }) => {
  await boot(page); await area(page).tap(); await area(page).tap(); await expect(area(page)).toHaveText('Lasso'); await stroke(page, [[2, 6.5], [10, 6.5], [10, 20], [3, 20], [2, 16], [6, 13], [2, 7]]); expect((await state(page)).sel).toEqual(['b', 'c']);
  await area(page).tap(); await stroke(page, [[15, 4], [20, 4], [20, 9], [15, 9]]); const now = await state(page); expect(now.sel).toEqual([]); expect(now.tool).toBe('area'); await page.reload(); await page.waitForFunction(() => window.__gw?.ready); await expect(area(page)).toHaveText('Lasso');
});
test('after Anchor an area takes points, and Delete removes those', async ({ page }) => {
  await boot(page); await button(page, 'Anchor').tap(); await area(page).tap(); await stroke(page, [[7, 7], [9, 12]]); const now = await state(page); expect(now.points).toBe(2); expect(now.tool).toBe('direct'); await pressed(button(page, 'Anchor'), true);
});
for (const [width, height] of [[1376, 1000], [1194, 750], [834, 1110], [1133, 640]]) test(`the rail has space between its three groups and fits at ${width} by ${height}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await boot(page); const all = await page.locator('.draw-rail button').evaluateAll(all => all.map(b => { const r = b.getBoundingClientRect(); return { name: b.dataset.draw, top: r.top, bottom: r.bottom, h: r.height }; }));
  expect(all.map(b => b.name)).toEqual(['object', 'edge', 'anchor', 'area', 'draw', 'erase', 'paste', 'mirror', 'corners', 'paint']); const gaps = all.slice(1).map((b, i) => b.top - all[i].bottom), inner = Math.max(...gaps.filter((_, i) => i !== 3 && i !== 6)); for (const i of [3, 6]) expect(gaps[i] - inner).toBeGreaterThan(11);
  expect(all[0].top).toBeGreaterThanOrEqual(52); expect(all.at(-1).bottom).toBeLessThanOrEqual(height); expect(all.every(b => b.h >= 44)).toBe(true);
});
test('Mirror with shapes selected mirrors only those, as a group; what is drawn later stays single', async ({ page }) => {
  await boot(page); await area(page).tap(); await stroke(page, [[2, 2.5], [6, 9]]); const before = await state(page); await button(page, 'Mirror').tap(); let now = await state(page); expect(now.sym).toMatchObject({ mirror: 'x', only: true }); expect(now.undo).toBe(before.undo + 1); expect(now.subpaths).toBe(5); expect(now.groups.filter(Boolean)).toEqual(['Mirror']); expect(now.sel).toEqual(['a', 'b']);
  await expect(strip(page).locator('[data-mirror-of="some"]')).toHaveText('2 shapes'); await pressed(strip(page).locator('[data-mirror-of="some"]'), true); await button(page, 'Draw').tap(); await stroke(page, [[4, 14], [16, 14]]); now = await state(page); expect(now.subpaths).toBe(6); expect(now.names).toHaveLength(4);
  await button(page, 'Whole icon').tap(); now = await state(page); expect(now.sym.only).toBeUndefined(); expect(now.subpaths).toBeGreaterThan(6); await button(page, 'Undo').tap(); expect((await state(page)).subpaths).toBe(6); await button(page, 'Layers').tap(); await expect(page.getByRole('group', { name: 'Mirror', exact: true }).filter({ has: page.locator('[data-layer]') })).toContainText('Mirrored');
});
test('with nothing or everything selected Mirror is for the whole icon; Y keeps the chosen shapes, and a shape can be added', async ({ page }) => {
  await boot(page); await button(page, 'Mirror').tap(); let now = await state(page); expect(now.sym.only).toBeUndefined(); expect(now.subpaths).toBe(6); await button(page, 'Mirror').tap();
  await page.evaluate(() => { const w = window.__gw; w.setTool('select'); w.S.sel = [{ l: 0, p: [0] }]; w.refresh(true); }); await button(page, 'Mirror').tap(); expect((await state(page)).subpaths).toBe(4); await button(page, 'Y: top and bottom').tap(); now = await state(page); expect(now.sym).toMatchObject({ mirror: 'y', only: true }); expect(now.subpaths).toBe(4);
  await page.evaluate(() => { const w = window.__gw; w.S.sel = [{ l: 0, p: [1] }]; w.refresh(true); }); await pressed(button(page, 'Mirror this shape'), false); await button(page, 'Mirror this shape').tap(); expect((await state(page)).subpaths).toBe(5); await expect(strip(page).locator('[data-mirror-of="some"]')).toHaveText('2 shapes');
});
test('a tap where a single shape would be reflected picks nothing up', async ({ page }) => {
  await boot(page); await page.evaluate(() => { const w = window.__gw; w.setTool('select'); w.S.sel = [{ l: 0, p: [0] }]; w.refresh(true); }); await button(page, 'Mirror').tap(); await stroke(page, [[17, 18], [17, 20]]); expect((await state(page)).sel).toEqual([]); await stroke(page, [[18, 4], [18, 5]]); expect((await state(page)).sel).toEqual(['a']);
});
