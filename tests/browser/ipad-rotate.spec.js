import { test, expect } from '@playwright/test';

// Rotating an object: a finger on the canvas gives steps of 5 degrees, and the angle shows. Fingers and Pencil go through Chromium's input protocol.
test.use({ viewport: { width: 1194, height: 834 }, hasTouch: true });
const node = (more = {}) => ({ shape: 'rect', name: 'box', x: 9, y: 9, w: 6, h: 6, ...more });
async function boot(page, child = node()) {
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async source => { const w = window.__gw; await w.importLibraryText(JSON.stringify([source]), 'r.json', 'replace'); w.loadGlyph(0); w.setTool('select'); w.S.sel = [{ l: 0, p: [0] }]; w.S.hmode = 'transform'; w.refresh(true); }, { name: 'one', group: 'Shapes', weight: 1.6, layers: [{ id: 'a', name: 'a', paint: 'stroke', node: { op: 'union', children: [child] } }] });
  const client = await page.context().newCDPSession(page), settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  const touch = async (type, ...points) => { await client.send('Input.dispatchTouchEvent', { type, touchPoints: points }); await settle(); }, pen = async (type, p, buttons) => { await client.send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: type === 'mouseMoved' && !buttons ? 'none' : 'left', buttons, clickCount: 1, pointerType: 'pen' }); await settle(); };
  return { down: (...p) => touch('touchStart', ...p), move: (...p) => touch('touchMove', ...p), lift: (...p) => touch('touchEnd', ...p), penDown: p => pen('mousePressed', p, 1), penMove: p => pen('mouseMoved', p, 1), penUp: p => pen('mouseReleased', p, 0) };
}
const onScreen = (page, x, y) => page.evaluate(([x, y]) => { const p = new DOMPoint(x, y).matrixTransform(document.querySelector('#canvas').getScreenCTM()); return { x: p.x, y: p.y }; }, [x, y]);
/** the rotate handle, 22 px above the box, and the place it goes to for a turn by `degrees` from there */
async function knob(page, degrees = 0, id = 1) { const c = await onScreen(page, 12, 12), top = await onScreen(page, 12, 9), r = c.y - top.y + 22, a = degrees * Math.PI / 180; return { x: c.x + r * Math.sin(a), y: c.y - r * Math.cos(a), id }; }
const state = page => page.evaluate(() => { const { S } = window.__gw; return { rotate: S.glyph.layers[0].node.children[0].transform?.rotate ?? 0, undo: S.undo.length, view: { ...S.view }, sel: S.sel }; }), label = page => page.locator('#canvas [data-rotation]'), bar = page => page.locator('#drawPoint');

test('a finger on the canvas turns on steps of 5 degrees while it rests there', async ({ page }) => {
  const t = await boot(page), before = await state(page), helper = { ...await onScreen(page, 3, 21), id: 2 }; await t.down(await knob(page)); await t.move(await knob(page, 10)); await t.move(await knob(page, 22)); expect((await state(page)).rotate).toBeCloseTo(22, 0); expect((await state(page)).rotate % 5).not.toBe(0);
  await t.down(await knob(page, 22), helper); expect((await state(page)).rotate, 'it snaps at once').toBe(20); await t.move(await knob(page, 33.4), helper); expect((await state(page)).rotate).toBe(35); await t.move(await knob(page, 41.8), { ...helper, x: helper.x + 14 }); expect((await state(page)).rotate).toBe(40); expect((await state(page)).view).toEqual(before.view);
  await t.lift(await knob(page, 41.8)); await t.move(await knob(page, 57)); expect((await state(page)).rotate, 'free again').toBeCloseTo(57, 0); expect((await state(page)).rotate % 5).not.toBe(0); await t.lift(); const now = await state(page); expect(now.undo).toBe(before.undo + 1); expect(now.sel).toEqual(before.sel);
});
test('lifting both fingers keeps the step, whichever goes first, and undoes nothing', async ({ page }) => {
  for (const first of ['helper', 'handle']) {
    const t = await boot(page), { undo } = await state(page), helper = { ...await onScreen(page, 3, 21), id: 2 }, end = await knob(page, 28.2); await t.down(await knob(page)); await t.down(await knob(page), helper); await t.move(await knob(page, 15), helper); await t.move(end, helper); expect((await state(page)).rotate).toBe(30);
    if (first === 'helper') { await t.lift(end); await t.move({ ...end, x: end.x + 2 }); } else await t.lift(helper); await t.lift(); const now = await state(page); expect(now.rotate, first).toBe(30); expect(now.undo, first).toBe(undo + 1);
    const a = await onScreen(page, 4, 4), b = await onScreen(page, 8, 4), view = now.view.s; await t.down({ ...a, id: 5 }, { ...b, id: 6 }); await t.move({ ...a, x: a.x - 40, id: 5 }, { ...b, x: b.x + 40, id: 6 }); await t.lift(); expect((await state(page)).view.s, 'two fingers zoom again').toBeLessThan(view);
  }
});
test('with the Pencil on the handle a finger does the same; one that was there before does not', async ({ page }) => {
  const t = await boot(page), helper = { ...await onScreen(page, 3, 21), id: 2 }; await t.penDown(await knob(page)); await t.penMove(await knob(page, 12)); await t.down(helper); await t.penMove(await knob(page, 47.9)); expect((await state(page)).rotate).toBe(50); await t.lift(); await t.penMove(await knob(page, 63)); expect((await state(page)).rotate).toBeCloseTo(63, 0); await t.penUp(await knob(page, 63)); expect((await state(page)).rotate % 5).not.toBe(0);
  const again = await boot(page); await page.waitForTimeout(600); await again.down(helper); await again.penDown(await knob(page)); await again.penMove(await knob(page, 10)); await again.penMove(await knob(page, 23)); expect((await state(page)).rotate).toBeCloseTo(23, 0); expect((await state(page)).rotate % 5).not.toBe(0);
});
test('steps count from upright for an object that was turned before', async ({ page }) => {
  const t = await boot(page, node({ transform: { origin: [12, 12], rotate: 7.3 } })), helper = { ...await onScreen(page, 3, 21), id: 2 }; await t.down(await knob(page, 7.3)); await t.down(await knob(page, 7.3), helper); expect((await state(page)).rotate).toBe(5); await t.move(await knob(page, 12), helper); await t.move(await knob(page, 18), helper); expect((await state(page)).rotate).toBe(20);
});
test('the angle shows beside the handle and in the bar while rotating only', async ({ page }) => {
  const t = await boot(page); await expect(label(page)).toHaveCount(0); await t.down(await knob(page)); await t.move(await knob(page, 10)); await t.move(await knob(page, 32)); const { rotate } = await state(page), shown = `${rotate.toFixed(1)}°`; await expect(label(page)).toHaveText(shown); await expect(bar(page)).toContainText('Rotation'); await expect(bar(page)).toContainText(shown);
  const at = await label(page).boundingBox(), finger = await knob(page, 32), canvas = await page.locator('#canvas').boundingBox(); expect(Math.hypot(at.x + at.width / 2 - finger.x, at.y + at.height / 2 - finger.y), 'not under the finger').toBeGreaterThan(34); expect(at.y).toBeGreaterThanOrEqual(canvas.y - 1);
  await t.move(await knob(page, -40)); await expect(label(page)).toHaveText(/^−4\d\.\d°$|^−3\d\.\d°$/); await t.lift(); await expect(label(page)).toHaveCount(0); await expect(bar(page)).not.toContainText('Rotation');
});
