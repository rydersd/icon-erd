import { test, expect } from '@playwright/test';

// Cleanup in the draw layout: Even out for a wavy line, a word after Flatten, and Array links separate copies again.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const wave = (name, y, more = {}) => ({ shape: 'pen', name, closed: false, pts: [[3, 2], [6, 0], [12, 2.3], [15, .3], [21, 2]].map(([x, up]) => ({ x, y: y + up })), ...more }), row = { kind: 'row', count: 3, spacing: 5, angle: 90, sweep: 360, rows: 2, x: 12, y: 12 };
const rect = (name, x, y) => ({ shape: 'rect', name, x, y, w: 3, h: 3 });
async function boot(page, children) {
  await page.addInitScript(() => localStorage.setItem('gw-draw-snap', JSON.stringify({ step: 1, on: false }))); await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 'a.json', 'replace'); window.__gw.loadGlyph(0); }, { name: 'one', group: 'Shapes', weight: 1.4, layers: [{ id: 'l', name: 'l', paint: 'stroke', node: { op: 'union', children } }] });
}
const button = (page, name) => page.getByRole('button', { name, exact: true }), said = page => page.locator('#status');
const pick = (page, list) => page.evaluate(list => { const w = window.__gw; w.S.sel = list.map(i => ({ l: 0, p: [i] })); w.S.selectedAnchors = []; w.refresh(true); }, list);
const points = (page, i, list) => page.evaluate(([i, list]) => { const w = window.__gw; w.S.sel = [{ l: 0, p: [i] }]; w.S.selectedAnchors = list.map(index => ({ selection: { l: 0, p: [i] }, index })); w.refresh(true); }, [i, list]);
const nodes = page => page.evaluate(() => structuredClone(window.__gw.S.glyph.layers[0].node.children)), steps = page => page.evaluate(() => window.__gw.S.undo.length), xs = node => node.pts.map(p => p.x);
const lines = page => page.evaluate(() => window.__gw.core.evalNode(window.__gw.S.glyph.layers[0].node).open.map(path => path.bounds.y).sort((a, b) => a - b));

test('Even out is in Align only for a wave, and evens it in one step', async ({ page }) => {
  await boot(page, [wave('air', 5), rect('box', 3, 15)]); await button(page, 'Object').tap(); await pick(page, [1]); await button(page, 'Align').tap(); await expect(button(page, 'Even out')).toBeHidden();
  await pick(page, [0]); await expect(button(page, 'Even out')).toBeVisible(); const had = await nodes(page), before = await steps(page); await button(page, 'Even out').tap(); const now = await nodes(page);
  expect(xs(now[0])).toEqual([3, 7.5, 12, 16.5, 21]); expect(now[0].pts[1].y).toBe(now[0].pts[3].y); expect(new Set([0, 2, 4].map(i => now[0].pts[i].y)).size).toBe(1); expect(now[1]).toEqual(had[1]); expect(await steps(page)).toBe(before + 1);
  await button(page, 'Even out').tap(); expect(await steps(page), 'a second tap changes nothing').toBe(before + 1); await button(page, 'Undo').tap(); expect((await nodes(page))[0]).toEqual(had[0]);
});
test('it works from some of the points, on a shape that is scaled, on several lines, and the copies follow', async ({ page }) => {
  await boot(page, [wave('air', 5, { array: row }), wave('b', 1, { transform: { origin: [12, 2], rotate: 0, scaleX: .8, scaleY: .8, flipX: false, flipY: false } })]); await button(page, 'Anchor').tap(); await points(page, 0, [1, 2]); await button(page, 'Align').tap(); await button(page, 'Even out').tap();
  let now = await nodes(page); expect(xs(now[0])).toEqual([3, 7.5, 12, 16.5, 21]); expect(now[0].array).toEqual(row); const drawn = (await lines(page)).slice(1); expect(drawn[1] - drawn[0]).toBeCloseTo(5, 3); expect(drawn[2] - drawn[1]).toBeCloseTo(5, 3); expect(await page.evaluate(() => window.__gw.S.selectedAnchors.length), 'the points stay selected').toBe(2);
  await button(page, 'Undo').tap(); await button(page, 'Object').tap(); await pick(page, [0, 1]); await button(page, 'Even out').tap(); now = await nodes(page); for (const node of now) { const gaps = xs(node).slice(1).map((x, i) => x - xs(node)[i]); for (const gap of gaps) expect(gap).toBeCloseTo(4.5, 2); }
});
test('Even out answers within 60 ms', async ({ page }) => {
  await boot(page, [wave('air', 5, { array: row })]); await button(page, 'Object').tap(); await pick(page, [0]); await button(page, 'Align').tap(); await expect(button(page, 'Even out')).toBeVisible();
  const took = await page.evaluate(() => { const all = [...document.querySelectorAll('#drawAlign button')].find(b => b.textContent.trim() === 'Even out'), undo = document.querySelector('#undoBtn'), times = []; for (let i = 0; i < 5; i++) { const t = performance.now(); all.click(); times.push(performance.now() - t); undo.click(); } return times.sort((a, b) => a - b)[2]; }); expect(took).toBeLessThan(60);
});
test('aligning the points of a live Array moves every copy', async ({ page }) => {
  await boot(page, [wave('air', 5, { array: row })]); await button(page, 'Anchor').tap(); await points(page, 0, [0, 1, 2, 3, 4]); await button(page, 'Align').tap(); await button(page, 'Align middle').tap();
  const flat = await lines(page); expect(flat).toHaveLength(3); expect(flat[1] - flat[0]).toBeCloseTo(5, 3); expect(flat[2] - flat[1]).toBeCloseTo(5, 3); expect(new Set((await nodes(page))[0].pts.map(p => p.y)).size).toBe(1);
});
test('Flatten says that the copies are separate now, and Array links them again', async ({ page }) => {
  await boot(page, [wave('air', 5, { array: row })]); await button(page, 'Object').tap(); await pick(page, [0]); const drawn = await lines(page); await expect(button(page, 'Flatten')).toHaveAttribute('title', 'Turns the 3 copies into separate shapes');
  await button(page, 'Flatten').tap(); await expect(said(page)).toHaveText('Array flattened. 3 separate shapes.'); await expect(said(page)).toBeVisible(); expect((await nodes(page)).map(n => n.name)).toEqual(['air', 'air 2', 'air 3']);
  const before = await steps(page); await button(page, 'Array').tap(); const now = await nodes(page); expect(now).toHaveLength(1); expect(now[0]).toMatchObject({ name: 'air', array: { kind: 'row', count: 3, spacing: 5, angle: 90 } }); expect(await lines(page)).toEqual(drawn); expect(await steps(page)).toBe(before + 1);
  await expect(said(page)).toHaveText('Linked again: 3 copies of air.'); await expect(page.locator('#drawArray')).toBeVisible(); await expect(button(page, 'Vertical')).toHaveAttribute('aria-pressed', 'true'); expect(await page.evaluate(() => window.__gw.S.sel)).toEqual([{ l: 0, p: [0] }]);
  await button(page, 'Undo').tap(); expect((await nodes(page)).map(n => n.name)).toEqual(['air', 'air 2', 'air 3']);
});
test('copies that were changed are replaced by the first, and the notice says so; a shape in between keeps its place', async ({ page }) => {
  const flat = wave('air', 5); flat.pts = flat.pts.map(({ x }) => ({ x, y: 6 })); await boot(page, [rect('under', 1, 1), flat, wave('air 2', 10), rect('between', 18, 18), wave('air 3', 15)]); await button(page, 'Object').tap(); await pick(page, [1, 2, 4]); await button(page, 'Array').tap();
  const now = await nodes(page); expect(now.map(n => n.name)).toEqual(['under', 'air', 'between']); expect(now[1].array).toMatchObject({ kind: 'row', count: 3, spacing: 5, angle: 90 }); expect(now[1].pts.map(p => p.y)).toEqual([6, 6, 6, 6, 6]); await expect(said(page)).toHaveText('Linked again: 3 copies of air. The others were replaced.');
});
test('shapes that are not alike each get their own Array, as before', async ({ page }) => {
  await boot(page, [rect('a', 3, 3), wave('b', 12)]); await button(page, 'Object').tap(); await pick(page, [0, 1]); await button(page, 'Array').tap(); const now = await nodes(page); expect(now).toHaveLength(2); expect(now.every(n => n.array)).toBe(true);
});
