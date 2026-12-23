import { test, expect } from '@playwright/test';
import { openDisclosures, showPlace } from './helpers.js';

// 13-inch iPad in landscape. Fingers and Pencil go through Chromium's input protocol, so capture and pointer ids are real.
test.use({ viewport: { width: 1376, height: 1032 }, hasTouch: true });
test.beforeEach(({ page }) => page.addInitScript(() => localStorage.setItem('gw-layout', 'full'))); // the full editor; the draw layout has its own tests

const RECT = { name: 'touch-rect', group: 'Shapes', weight: 1.2, layers: [{ id: 'a', name: 'a', paint: 'fill', node: { shape: 'rect', x: 6, y: 6, w: 12, h: 12 } }] };
async function boot(page, icon = RECT) {
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 'touch.json', 'replace'); window.__gw.loadGlyph(window.__gw.idx(source.name)); }, icon);
  await showPlace(page, 'icon'); await page.evaluate(() => window.__gw.flushSaves());
  const client = await page.context().newCDPSession(page);
  // Chromium delivers moves with the next frame, so every step waits for one.
  const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  const send = async (type, touchPoints) => { await client.send('Input.dispatchTouchEvent', { type, touchPoints }); await settle(); };
  const mouse = async (type, p, buttons) => { await client.send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: type === 'mouseMoved' && !buttons ? 'none' : 'left', buttons, clickCount: 1, pointerType: 'pen' }); await settle(); };
  return {
    down: (...points) => send('touchStart', points.map((p, id) => ({ ...p, id }))), move: (...points) => send('touchMove', points.map((p, id) => ({ ...p, id }))),
    start: points => send('touchStart', points), slide: points => send('touchMove', points), up: () => send('touchEnd', []), lift: point => send('touchEnd', [point]), cancel: () => send('touchCancel', []),
    penDown: p => mouse('mousePressed', p, 1), penMove: p => mouse('mouseMoved', p, 1), penUp: p => mouse('mouseReleased', p, 0),
  };
}
const at = (page, x, y) => page.evaluate(([x, y]) => { const p = new DOMPoint(x, y).matrixTransform(document.querySelector('#canvas').getScreenCTM()); return { x: p.x, y: p.y }; }, [x, y]);
const iconPoint = (page, p) => page.evaluate(p => { const q = new DOMPoint(p.x, p.y).matrixTransform(document.querySelector('#canvas').getScreenCTM().inverse()); return { x: q.x, y: q.y }; }, p);
const by = (p, dx, dy = 0) => ({ ...p, x: p.x + dx, y: p.y + dy });
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
/** everything a cancelled gesture must leave alone, including what is stored */
const state = page => page.evaluate(() => {
  const { S } = window.__gw, keep = {};
  for (const key of ['glyph', 'sel', 'anchor', 'selectedAnchors', 'sourceAnchor', 'iso', 'undo', 'redo', 'iconHistories', 'lib']) keep[key] = JSON.parse(JSON.stringify(S[key] ?? null));
  return { ...keep, guidesShown: S.show.guides, pending: localStorage.getItem('gw-open-pending-glyph'), save: document.querySelector('#saveState').dataset.state };
});
const glyph = page => page.evaluate(() => JSON.stringify(window.__gw.S.glyph));
const view = page => page.evaluate(() => ({ ...window.__gw.S.view }));
/** every drawn path, however deep the group it was drawn into */
const drawn = icon => icon.layers.flatMap(function walk(n) { n = n.node || n; return n.children ? n.children.flatMap(walk) : n.pts ? [n] : []; });
const undoSteps = page => page.evaluate(() => window.__gw.S.undo.length);
const tool = (page, name) => page.evaluate(name => window.__gw.setTool(name), name);

test('two fingers zoom around the point between them', async ({ page }) => {
  const t = await boot(page), a = await at(page, 8, 9), b = await at(page, 12, 9), before = await state(page), start = await view(page);
  await t.down(a, b);
  const under = await iconPoint(page, mid(a, b));
  const c = by(a, -60, 25), d = by(b, 100, 25);
  await t.move(by(a, -20, 10), by(b, 30, 10)); await t.move(c, d);
  const after = await iconPoint(page, mid(c, d)), size = (await view(page)).s;
  expect(after.x).toBeCloseTo(under.x, 2); expect(after.y).toBeCloseTo(under.y, 2);
  expect(size / start.s).toBeCloseTo((b.x - a.x) / (d.x - c.x), 3);
  await t.up(); expect(await state(page)).toEqual(before);
});

test('two fingers pan without changing the icon', async ({ page }) => {
  const t = await boot(page), a = await at(page, 10, 10), b = await at(page, 14, 10), before = await state(page), start = await view(page);
  await t.down(a); await t.start([{ ...a, id: 0 }, { ...b, id: 1 }]);
  await t.move(by(a, 40, 30), by(b, 40, 30)); await t.up();
  const end = await view(page);
  expect(end.s).toBeCloseTo(start.s, 6); expect(end.x).toBeLessThan(start.x - 0.5); expect(end.y).toBeLessThan(start.y - 0.5);
  expect(await state(page)).toEqual(before);
});

test('resting fingers move neither the view nor the icon', async ({ page }) => {
  const t = await boot(page), a = await at(page, 10, 10), b = await at(page, 14, 10), before = await state(page), start = await view(page);
  await t.down(a, b); await t.move(by(a, 5, 4), by(b, -5, 3)); expect(await view(page)).toEqual(start);
  await t.move(by(a, 30), by(b, 30)); expect(await view(page)).not.toEqual(start); // the same fingers do move it once they travel
  await t.up(); expect(await state(page)).toEqual(before);
});

test('a second finger cancels a shape drag and leaves the icon and undo unchanged', async ({ page }) => {
  const t = await boot(page), a = await at(page, 12, 12), before = await state(page);
  await t.down(a); await t.move(by(a, 60)); expect(await glyph(page)).not.toBe(JSON.stringify(before.glyph));
  await t.down(by(a, 60), by(a, 160)); expect(await state(page)).toEqual(before);
  await t.up(); expect(await state(page)).toEqual(before);
});

test('a second finger cancels a Pen press and keeps the path as it was', async ({ page }) => {
  const t = await boot(page), points = [await at(page, 2, 2), await at(page, 4, 2), await at(page, 4, 4)];
  await tool(page, 'pen');
  for (const p of points.slice(0, 2)) { await t.down(p); await t.up(); }
  const before = await state(page); expect(drawn(before.glyph).map(n => n.pts.length)).toEqual([2]);
  await t.down(points[2]); await t.move(by(points[2], 30)); expect(await glyph(page)).not.toBe(JSON.stringify(before.glyph));
  await t.down(by(points[2], 30), by(points[2], 120)); await t.up(); expect(await state(page)).toEqual(before);
  await t.down(points[2]); await t.up(); // the path in progress still accepts its next anchor
  const after = await state(page); expect(drawn(after.glyph).map(n => n.pts.length)).toEqual([3]); expect(after.undo.length).toBe(before.undo.length + 1);
});

test('a second finger takes back an anchor inserted by the first', async ({ page }) => {
  const t = await boot(page), edge = await at(page, 12, 6);
  await tool(page, 'pen'); const before = await state(page);
  await t.down(edge); expect((await state(page)).glyph.layers[0].node.shape).toBe('pen');
  await t.down(edge, by(edge, 90)); await t.up(); expect(await state(page)).toEqual(before);
});

test('lifting one of two fingers starts no edit', async ({ page }) => {
  const t = await boot(page), a = await at(page, 12, 12), b = by(a, 90), before = await state(page);
  await t.down(a, b); await t.lift({ ...b, id: 1 }); const start = await view(page);
  await t.slide([{ ...by(a, 60), id: 0 }]); expect(await state(page)).toEqual(before); expect(await view(page)).toEqual(start);
  await t.up(); expect(await state(page)).toEqual(before);
  await t.down(a); await t.move(by(a, 60)); await t.up(); expect(await undoSteps(page)).toBe(before.undo.length + 1); // all up: editing works again
});

test('a cancelled touch restores the icon instead of saving it', async ({ page }) => {
  const t = await boot(page), a = await at(page, 12, 12), before = await state(page);
  await t.down(a); await t.move(by(a, 60)); expect(await glyph(page)).not.toBe(JSON.stringify(before.glyph));
  await t.cancel(); expect(await state(page)).toEqual(before);
});

test('a palm that lands before, during or just after a Pencil stroke changes nothing', async ({ page }) => {
  const t = await boot(page), palm = await at(page, 12, 12), from = await at(page, 8, 16), to = by(from, 60), start = await view(page);
  const stroke = async withPalm => {
    await page.waitForTimeout(550); // a second press on the same spot within 400 ms is a double-click
    const steps = await undoSteps(page);
    if (withPalm) { await t.down(palm); await t.move(by(palm, 20)); }
    await t.penDown(from); if (withPalm) await t.down(by(palm, 20), by(palm, 140, 60)); await t.penMove(by(from, 30));
    if (withPalm) await t.move(by(palm, 80), by(palm, 200, 60));
    await t.penMove(to); await t.penUp(to);
    if (withPalm) { await t.up(); await t.down(palm); await t.move(by(palm, 60)); await t.up(); }
    expect(await undoSteps(page)).toBe(steps + 1);
    const result = JSON.stringify((await state(page)).glyph.layers); await page.evaluate(() => document.querySelector('#undoBtn').click()); return result;
  };
  const untouched = await glyph(page), withPalm = await stroke(true);
  expect(await glyph(page)).toBe(untouched); expect(await view(page)).toEqual(start);
  expect(withPalm).toBe(await stroke(false));
});

test('Pencil only appears after the first Pencil press and one finger then does nothing', async ({ page }) => {
  const t = await boot(page), button = page.locator('#pencilOnlyBtn'), a = await at(page, 12, 12), empty = await at(page, 2, 2);
  await expect(button).toBeHidden();
  await t.penDown(empty); await t.penUp(empty);
  await expect(button).toBeVisible(); await expect(button).toHaveAttribute('aria-pressed', 'true');
  expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(32);
  await page.waitForTimeout(550); const before = await state(page), start = await view(page);
  await t.down(a); await t.move(by(a, 60)); await t.up(); expect(await state(page)).toEqual(before);
  const ruler = await page.locator('#rulerTop').boundingBox(), r = { x: ruler.x + 200, y: ruler.y + 10 };
  await t.down(r); await t.move(by(r, 0, 90)); await t.up(); expect(await state(page)).toEqual(before);
  await t.down(a, by(a, 90)); await t.move(by(a, 40), by(a, 130)); await t.up();
  expect(await view(page)).not.toEqual(start); expect(await state(page)).toEqual(before);
});

test('turning Pencil only off lets one finger edit again', async ({ page }) => {
  const t = await boot(page), button = page.locator('#pencilOnlyBtn'), a = await at(page, 12, 12), empty = await at(page, 2, 2);
  await t.penDown(empty); await t.penUp(empty); await button.focus(); await page.keyboard.press('Enter');
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await t.penDown(empty); await t.penUp(empty); await expect(button).toHaveAttribute('aria-pressed', 'false'); // the Pencil does not turn it back on
  await page.waitForTimeout(550); const steps = await undoSteps(page);
  await t.down(a); await t.move(by(a, 60)); await t.up(); expect(await undoSteps(page)).toBe(steps + 1);
});

test('a mouse drag still commits one undo step', async ({ page }) => {
  await boot(page); const a = await at(page, 12, 12), steps = await undoSteps(page);
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x + 60, a.y, { steps: 3 }); await page.mouse.up();
  expect(await undoSteps(page)).toBe(steps + 1);
});

test('a second finger takes back a guide pulled from a ruler', async ({ page }) => {
  const t = await boot(page); await page.evaluate(() => { window.__gw.S.show.guides = false; });
  const ruler = await page.locator('#rulerTop').boundingBox(), r = { x: ruler.x + 200, y: ruler.y + 10 }, before = await state(page);
  await t.down(r); await t.move(by(r, 0, 120)); expect((await state(page)).glyph.guides).toHaveLength(1);
  await t.down(by(r, 0, 120), by(r, 120, 200)); await t.up(); expect(await state(page)).toEqual(before);
  await t.down(r); await t.move(by(r, 0, 120)); await t.up(); expect((await state(page)).glyph.guides).toHaveLength(1);
});

test('a cancelled gesture queues no save and survives a reload unchanged', async ({ page }) => {
  const t = await boot(page), a = await at(page, 12, 12); await tool(page, 'pen');
  const before = await state(page), edge = await at(page, 12, 6);
  await t.down(edge); await t.move(by(edge, 40, 20)); await page.waitForTimeout(400); // past the save delay while the finger is still down
  expect((await state(page)).pending).toBe(before.pending); expect((await state(page)).save).toBe(before.save);
  await t.cancel(); await page.waitForTimeout(400); expect(await state(page)).toEqual(before);
  await page.reload(); await page.waitForFunction(() => window.__gw?.ready);
  expect(await page.evaluate(() => JSON.stringify(window.__gw.S.lib.find(g => g.name === 'touch-rect').layers))).toBe(JSON.stringify(before.glyph.layers));
});

test('a cancelled gesture during guided repair leaves the repair draft unchanged', async ({ page }) => {
  const t = await boot(page, { ...RECT, name: 'disc', layers: [{ id: 'disc', paint: 'fill', node: { shape: 'circle', cx: 12, cy: 12, r: 5 } }] });
  await openDisclosures(page, '[data-collapse="libraryActions"]'); await showPlace(page, 'library', 'organize');
  await page.locator('#insetReviewBtn').click(); await page.getByRole('button', { name: 'Repair on canvas', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Guided outline repair' })).toBeVisible();
  await tool(page, 'pen'); const p = await at(page, 4, 4), draft = () => page.evaluate(() => localStorage.getItem('gw-reconstruction-draft-v1'));
  const before = await glyph(page), saved = await draft();
  await t.down(p); await t.move(by(p, 30)); expect(await glyph(page)).not.toBe(before); expect(await draft()).toBe(saved);
  await t.cancel(); expect(await glyph(page)).toBe(before); expect(await draft()).toBe(saved);
  await t.down(p); await t.up(); expect(await draft()).not.toBe(saved); // a finished press is still recorded
});

const eye = page => page.evaluate(() => { const b = document.querySelector('.col-right [aria-label^="Hide"], .col-right [title^="Hide"], .col-right .eye').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
const hidden = page => page.evaluate(() => { const l = window.__gw.S.glyph.layers[0]; return l.visible === false || !!l.node.hidden; });
const left = page => page.evaluate(() => window.__gw.S.glyph.layers[0].node.x);

test('a palm on a side panel neither presses it nor stops the Pencil stroke', async ({ page }) => {
  const t = await boot(page), a = await at(page, 12, 12), panel = await eye(page), steps = await undoSteps(page);
  await t.penDown(a); await t.penMove(by(a, 30)); await t.down(panel); await t.up(); await t.penMove(by(a, 60)); await t.penUp(by(a, 60));
  expect(await hidden(page)).toBe(false); expect(await left(page)).toBeGreaterThan(6); expect(await undoSteps(page)).toBe(steps + 1);
  await t.down(panel); await t.up(); expect(await hidden(page)).toBe(true); // the panel answers again once the Pencil is up
});

test('touching a side panel cancels a finger drag and the panel works on the next tap', async ({ page }) => {
  const t = await boot(page), a = await at(page, 12, 12), panel = await eye(page), steps = await undoSteps(page);
  await t.down(a); await t.move(by(a, 60)); expect(await left(page)).toBeGreaterThan(6);
  await t.start([{ ...by(a, 60), id: 0 }, { ...panel, id: 1 }]); expect(await left(page)).toBe(6);
  await t.lift({ ...panel, id: 1 }); await t.up(); // browsers send no click for a second finger, so this touch only cancels
  expect(await hidden(page)).toBe(false); expect(await undoSteps(page)).toBe(steps);
  await t.down(panel); await t.up(); expect(await hidden(page)).toBe(true); expect(await left(page)).toBe(6); expect(await undoSteps(page)).toBe(steps + 1);
});

test('a key pressed during a finger drag cancels the drag and keeps the key edit', async ({ page }) => {
  const t = await boot(page), a = await at(page, 12, 12); await t.down(a); await t.up(); const steps = await undoSteps(page);
  await page.waitForTimeout(450); await t.down(a); await t.move(by(a, 60)); await page.keyboard.press('ArrowRight');
  const nudged = await left(page); expect(nudged).toBeGreaterThan(6); expect(nudged).toBeLessThan(6.6); expect(await undoSteps(page)).toBe(steps + 1);
  await t.cancel(); expect(await left(page)).toBe(nudged); expect(await undoSteps(page)).toBe(steps + 1);
});

test('undo during a mouse drag keeps the drag going', async ({ page }) => {
  await boot(page); const a = await at(page, 12, 12), steps = await undoSteps(page);
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x, a.y + 60, { steps: 3 }); await page.mouse.up();
  await page.waitForTimeout(450); await page.mouse.down(); await page.mouse.move(a.x + 30, a.y + 60); await page.keyboard.press('ControlOrMeta+z');
  await page.mouse.move(a.x + 60, a.y + 60); await page.mouse.up();
  expect(await left(page)).toBeGreaterThan(6); expect(await undoSteps(page)).toBe(steps + 1);
});
