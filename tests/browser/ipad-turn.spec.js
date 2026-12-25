import { test, expect } from '@playwright/test';

// Turning the canvas with two fingers in the draw layout. Fingers go through Chromium's input protocol.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const LINE = { shape: 'pen', name: 'line', closed: false, pts: [{ x: 4, y: 8 }, { x: 12, y: 8 }, { x: 20, y: 8 }] };
async function boot(page) {
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async node => { await window.__gw.importLibraryText(JSON.stringify([{ name: 'one', group: 'Shapes', weight: 1.6, layers: [{ id: 'a', name: 'a', paint: 'stroke', node: { op: 'union', children: [node] } }] }]), 't.json', 'replace'); window.__gw.loadGlyph(0); }, LINE);
  const client = await page.context().newCDPSession(page), send = async (type, points) => { await client.send('Input.dispatchTouchEvent', { type, touchPoints: points.map((p, id) => ({ ...p, id })) }); await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))); };
  const c = await at(page, 12, 12), pair = (degrees, r = 120) => [0, 180].map(side => { const a = (degrees + side) * Math.PI / 180; return { x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) }; });
  return { pair, down: points => send('touchStart', points), move: points => send('touchMove', points), up: () => send('touchEnd', []) };
}
const button = (page, name) => page.getByRole('button', { name, exact: true });
const at = (page, x, y) => page.evaluate(([x, y]) => { const p = new DOMPoint(x, y).matrixTransform(document.querySelector('#canvas').getScreenCTM()); return { x: p.x, y: p.y }; }, [x, y]);
const view = page => page.evaluate(() => ({ ...window.__gw.S.view }));
const twist = async (page, t, to) => { await t.down(t.pair(0)); for (let k = 1; k <= 6; k++) await t.move(t.pair(to * k / 6)); };

test('two turning fingers turn the canvas, the top bar shows the angle, and Fit sets it upright', async ({ page }) => {
  const t = await boot(page), start = await at(page, 20, 12), icon = await page.evaluate(() => JSON.stringify(window.__gw.S.glyph)); await twist(page, t, 40); const now = await view(page); expect(now.r).toBeCloseTo(30, 0); expect(now.s).toBeCloseTo(26, 3); await expect(page.locator('.draw-top .point-readout')).toHaveText('Canvas 30°'); // the first 10° only start it
  const c = await at(page, 12, 12), end = await at(page, 20, 12); expect(Math.atan2(end.y - c.y, end.x - c.x) * 180 / Math.PI).toBeCloseTo(30, 0); expect(Math.hypot(end.x - c.x, end.y - c.y)).toBeCloseTo(start.x - c.x, 0);
  await t.up(); await expect(page.locator('.draw-top .point-readout')).toBeHidden(); expect(await page.evaluate(() => [JSON.stringify(window.__gw.S.glyph), window.__gw.S.undo.length])).toEqual([icon, 0]);
  await button(page, 'Fit').tap(); expect(await view(page)).toEqual({ x: -1, y: -1, s: 26 }); await expect(button(page, 'Fit')).toBeHidden();
});
test('a pinch that tilts a little only zooms, and a turn settles on 90°', async ({ page }) => {
  const t = await boot(page); await t.down(t.pair(0)); await t.move(t.pair(4, 150)); await t.move(t.pair(8, 200)); await t.up(); const zoomed = await view(page); expect(zoomed.r).toBeUndefined(); expect(zoomed.s).toBeLessThan(20);
  await button(page, 'Fit').tap(); await twist(page, t, 98); await t.up(); expect((await view(page)).r).toBe(90);
});
test('on a turned canvas the Pencil takes hold of a point where it shows, a drag follows it, and a wheel scrolls the way it looks', async ({ page }) => {
  const t = await boot(page); await twist(page, t, 70); await t.up(); expect((await view(page)).r).toBeCloseTo(60, 0); await button(page, 'Draw').tap();
  const from = await at(page, 12, 8), to = await at(page, 12, 14), fire = (type, p) => page.evaluate(([type, p]) => { const cv = document.querySelector('#canvas'); cv.setPointerCapture = () => {}; cv.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'pen', isPrimary: true, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1, clientX: p.x, clientY: p.y })); }, [type, p]);
  await fire('pointerdown', from); await fire('pointerup', from); await page.waitForTimeout(450); await fire('pointerdown', { x: from.x + 6, y: from.y - 6 }); await fire('pointermove', { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }); await fire('pointermove', to); await fire('pointerup', to); expect(await page.evaluate(() => window.__gw.S.glyph.layers[0].node.children[0].pts.map(p => [p.x, p.y]))).toEqual([[4, 8], [12, 14], [20, 8]]);
  const before = await at(page, 12, 12); await page.mouse.move(before.x, before.y); await page.mouse.wheel(0, 50); await expect.poll(async () => { const now = await at(page, 12, 12); return [Math.round(now.x - before.x), Math.round(now.y - before.y)]; }).toEqual([0, -50]);
});
test('the canvas is upright for placing a picture, for the next icon and in the full editor', async ({ page }) => {
  const t = await boot(page); await twist(page, t, 50); await t.up(); await button(page, 'Paste').tap(); expect((await view(page)).r).toBeUndefined(); await button(page, 'Cancel').tap(); await expect(page.locator('#pasteEmpty')).toBeHidden(); // nothing was copied, so the empty box was showing
  await twist(page, t, 50); await t.up(); expect((await view(page)).r).toBeCloseTo(40, 0); await button(page, 'All tools').tap(); expect((await view(page)).r).toBeUndefined(); expect(await page.evaluate(() => document.querySelector('#canvas').style.rotate)).toBe('');
});
