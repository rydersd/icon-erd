import { test, expect } from '@playwright/test';
import { showPlace } from './helpers.js';

test.use({ viewport: { width: 1376, height: 1032 }, hasTouch: true });
test.beforeEach(({ page }) => page.addInitScript(() => localStorage.setItem('gw-layout', 'full'))); // the full editor; the draw layout has its own tests

const path = pts => ({ name: 'grab', group: 'Shapes', weight: 1.2, layers: [{ id: 'a', name: 'a', paint: 'stroke', node: { op: 'union', children: pts ? [{ shape: 'pen', closed: false, pts }] : [] } }] });
const THREE = [{ x: 5, y: 5 }, { x: 12, y: 8 }, { x: 19, y: 5 }];
async function boot(page, pts) {
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 'grab.json', 'replace'); window.__gw.loadGlyph(window.__gw.idx('grab')); }, path(pts));
  await showPlace(page, 'icon'); await page.evaluate(() => window.__gw.setTool('pen'));
  const client = await page.context().newCDPSession(page);
  const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  // dx and dy are screen pixels, so a press can miss an anchor by a known amount
  const point = (x, y, dx = 0, dy = 0) => page.evaluate(([x, y, dx, dy]) => { const p = new DOMPoint(x, y).matrixTransform(document.querySelector('#canvas').getScreenCTM()); return { x: p.x + dx, y: p.y + dy }; }, [x, y, dx, dy]);
  const send = pointerType => async (type, p, buttons) => { await client.send('Input.dispatchMouseEvent', { type, ...p, button: type === 'mouseMoved' && !buttons ? 'none' : 'left', buttons, clickCount: 1, pointerType }); await settle(); };
  const tool = pointerType => { const go = send(pointerType); return { hover: p => go('mouseMoved', p, 0), down: p => go('mousePressed', p, 1), move: p => go('mouseMoved', p, 1), up: p => go('mouseReleased', p, 0), tap: async p => { await go('mousePressed', p, 1); await go('mouseReleased', p, 0); } }; };
  return { point, pen: tool('pen'), mouse: tool('mouse') };
}
const paths = page => page.evaluate(() => { const out = []; const walk = n => { if (n.pts) out.push(n.pts.map(p => [p.x, p.y])); (n.children || []).forEach(walk); }; window.__gw.S.glyph.layers.forEach(l => walk(l.node)); return out; });
const undoSteps = page => page.evaluate(() => window.__gw.S.undo.length);
const lit = page => page.locator('#gSel [data-grab]');

test('hovering an anchor lights it and pressing grabs it instead of adding one', async ({ page }) => {
  const { point, pen } = await boot(page, THREE), near = await point(12, 8, 7, -7), steps = await undoSteps(page);
  await expect(lit(page)).toHaveCount(0); await pen.hover(near); await expect(lit(page)).toHaveAttribute('data-grab', 'move');
  await pen.tap(near); expect(await paths(page)).toEqual([[[5, 5], [12, 8], [19, 5]]]); expect(await undoSteps(page)).toBe(steps);
  const to = await point(12, 14); await pen.down(near); await pen.move(await point(12, 11)); await pen.move(to); await pen.up(to);
  const [only, ...others] = await paths(page); expect(others).toEqual([]); expect(only).toHaveLength(3);
  expect(only[1][0]).toBeCloseTo(12, 0); expect(only[1][1]).toBeCloseTo(14, 0); expect(await undoSteps(page)).toBe(steps + 1);
  await pen.hover(await point(3, 20)); await expect(lit(page)).toHaveCount(0);
});

test('tapping the last anchor again adds nothing', async ({ page }) => {
  const { point, pen } = await boot(page);
  await pen.tap(await point(5, 18)); await pen.tap(await point(12, 18)); await pen.tap(await point(12, 18, 5, 4)); await pen.tap(await point(12, 18, -6, 3));
  expect(await paths(page)).toEqual([[[5, 18], [12, 18]]]);
  await pen.tap(await point(12, 10)); expect((await paths(page))[0]).toHaveLength(3); // the path still goes on
  const middle = await point(12, 18, 4, 0), to = await point(15, 20); await pen.down(middle); await pen.move(to); await pen.up(to); // an earlier anchor moves
  const [only] = await paths(page); expect(only).toHaveLength(3); expect(only[1][0]).toBeCloseTo(15, 0);
});

test('an end point lights up and the path continues from it, from either end', async ({ page }) => {
  const { point, pen } = await boot(page, THREE), end = await point(19, 5, 6, 0), start = await point(5, 5, -6, 0);
  await pen.hover(end); await expect(lit(page)).toHaveAttribute('data-grab', 'continue');
  await pen.tap(end); await pen.tap(await point(19, 12)); await page.keyboard.press('Enter'); await page.evaluate(() => window.__gw.setTool('pen'));
  expect(await paths(page)).toEqual([[[5, 5], [12, 8], [19, 5], [19, 12]]]);
  await pen.hover(start); await expect(lit(page)).toHaveAttribute('data-grab', 'continue');
  await pen.tap(start); await pen.tap(await point(5, 12));
  const all = await paths(page); expect(all).toHaveLength(1); expect(all[0]).toHaveLength(5);
  expect(all[0].map(String).sort()).toEqual([[5, 5], [12, 8], [19, 5], [19, 12], [5, 12]].map(String).sort()); expect(all[0].at(-1)).toEqual([5, 12]); expect(all[0].at(-2)).toEqual([5, 5]);
});

test('continuing from the first anchor keeps the drawn curve and its rounding', async ({ page }) => {
  const curve = [{ x: 5, y: 5, out: [2, 3] }, { x: 12, y: 8, in: [-2, 0], out: [3, 0] }, { x: 19, y: 5, in: [0, 3] }];
  const { point, pen } = await boot(page, curve); await page.evaluate(() => { window.__gw.S.glyph.layers[0].node.children[0].roundingAnchors = [0]; });
  await pen.tap(await point(5, 5));
  const node = await page.evaluate(() => window.__gw.S.glyph.layers[0].node.children[0]);
  expect(node.pts).toEqual([{ x: 19, y: 5, out: [0, 3] }, { x: 12, y: 8, in: [3, 0], out: [-2, 0] }, { x: 5, y: 5, in: [2, 3] }]); expect(node.roundingAnchors).toEqual([2]);
});

test('drawing away from an end point adds one anchor where the Pencil lifts', async ({ page }) => {
  const { point, pen } = await boot(page, THREE), to = await point(19, 15), steps = await undoSteps(page);
  await pen.down(await point(19, 5, 5, 0)); await pen.move(await point(19, 9)); await pen.move(await point(20, 12)); await pen.move(to); await pen.up(to);
  const [only, ...others] = await paths(page); expect(others).toEqual([]); expect(only).toHaveLength(4); expect(only[2]).toEqual([19, 5]);
  expect(only[3][0]).toBeCloseTo(19, 0); expect(only[3][1]).toBeCloseTo(15, 0); expect(await undoSteps(page)).toBe(steps + 1);
});

test('the first anchor of the path in progress still closes it', async ({ page }) => {
  const { point, pen } = await boot(page);
  for (const p of [[5, 18], [12, 6], [19, 18]]) await pen.tap(await point(...p));
  const first = await point(5, 18, 8, 6); await pen.hover(first); await expect(page.locator('#gSel [data-close-preview]')).toHaveCount(1); await expect(lit(page)).toHaveCount(0);
  await pen.tap(first); expect(await page.evaluate(() => window.__gw.S.glyph.layers[0].node.children[0].closed)).toBe(true); expect((await paths(page))[0]).toHaveLength(3);
});

test('a mouse keeps its smaller target size', async ({ page }) => {
  const { point, mouse, pen } = await boot(page, THREE), away = await point(19, 5, 10, 0);
  await mouse.hover(away); await expect(lit(page)).toHaveCount(0);
  await pen.hover(away); await expect(lit(page)).toHaveCount(1);
  await mouse.tap(away); expect(await paths(page)).toHaveLength(2);
});

test('touching an end point and stopping leaves the path and undo as they were', async ({ page }) => {
  const { point, pen } = await boot(page, THREE), steps = await undoSteps(page), before = await paths(page);
  for (const [x, y] of [[5, 5], [19, 5]]) {
    await page.evaluate(() => window.__gw.setTool('pen')); await pen.tap(await point(x, y)); await page.keyboard.press('Escape');
    expect(await paths(page)).toEqual(before); expect(await undoSteps(page)).toBe(steps);
  }
});
