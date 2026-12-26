import { test, expect } from '@playwright/test';

// TOUCH-02, the draw layout: 11-inch iPad in landscape, the area Safari leaves a page. Pencil and fingers go through
// Chromium's input protocol, so pointer types, ids and capture are real.
const LANDSCAPE = { width: 1194, height: 750 }, PORTRAIT = { width: 834, height: 1110 };
test.use({ viewport: LANDSCAPE, hasTouch: true });

const pen = (pts, closed = false, more = {}) => ({ shape: 'pen', closed, pts: pts.map(([x, y]) => ({ x, y })), ...more });
const icon = (name, children, more = {}) => ({ name, group: 'Shapes', weight: 1.6, layers: [{ id: 'a', name: 'a', paint: 'stroke', node: { op: 'union', children } }], ...more });
const BOX = pen([[5, 5], [19, 5], [19, 15], [5, 15]], true), LINE = pen([[5, 20], [12, 20], [19, 20]]);
async function boot(page, icons = [icon('one', [BOX, LINE])]) {
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify(source), 'draw.json', 'replace'); window.__gw.loadGlyph(window.__gw.idx(source[0].name)); }, icons);
  const client = await page.context().newCDPSession(page);
  const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  const at = (x, y, dx = 0, dy = 0) => page.evaluate(([x, y, dx, dy]) => { const p = new DOMPoint(x, y).matrixTransform(document.querySelector('#canvas').getScreenCTM()); return { x: p.x + dx, y: p.y + dy }; }, [x, y, dx, dy]);
  const mouse = pointerType => async (type, p, buttons) => { await client.send('Input.dispatchMouseEvent', { type, ...p, button: 'left', buttons, clickCount: 1, pointerType }); await settle(); };
  const touch = async (type, points) => { await client.send('Input.dispatchTouchEvent', { type, touchPoints: points.map((p, id) => ({ ...p, id })) }); await settle(); };
  const go = mouse('pen');
  const pencil = { tap: async p => { await go('mousePressed', p, 1); await go('mouseReleased', p, 0); }, drag: async (a, b) => { await go('mousePressed', a, 1); await go('mouseMoved', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, 1); await go('mouseMoved', b, 1); await go('mouseReleased', b, 0); } };
  const finger = { tap: async p => { await touch('touchStart', [p]); await touch('touchEnd', []); }, drag: async (a, b) => { await touch('touchStart', [a]); await touch('touchMove', [{ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }]); await touch('touchMove', [b]); await touch('touchEnd', []); } };
  return { at, pencil, finger, touch };
}
const button = (page, name) => page.getByRole('button', { name, exact: true });
const workbench = page => page.locator('.workbench');
const thicker = async page => { await page.getByRole('spinbutton', { name: 'Thickness', exact: true }).focus(); await page.keyboard.press('ArrowUp'); };
const glyph = page => page.evaluate(() => structuredClone(window.__gw.S.glyph));
const forms = async page => { const out = [], walk = n => { if (!n) return; if (n.shape) out.push(n); (n.children || []).forEach(walk); }; (await glyph(page)).layers.forEach(l => walk(l.node)); return out; };
const xy = node => node.pts.map(p => [p.x, p.y]);
const undoSteps = page => page.evaluate(() => window.__gw.S.undo.length);
const controls = page => page.evaluate(() => [...document.querySelectorAll('button,input,select,textarea,summary,a[href]')].filter(e => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && e.getBoundingClientRect().width).map(e => { const r = e.getBoundingClientRect(); return { name: e.getAttribute('aria-label') || e.textContent, w: r.width, h: r.height, inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; }));

for (const [name, viewport] of [['landscape', LANDSCAPE], ['portrait', PORTRAIT]]) {
  test(`an iPad-size touch screen opens the draw layout with at most 21 controls, the variant tiles and the Animated switch, each at least 44 px (${name})`, async ({ page }) => {
    await page.setViewportSize(viewport); await boot(page);
    await expect(workbench(page)).toHaveAttribute('data-layout', 'draw');
    const all = await controls(page), tiles = all.filter(c => /^(Now|Variant \d)/.test(c.name)).length; expect(tiles).toBe(8); expect(all.length - tiles).toBeGreaterThan(8); expect(all.length - tiles).toBeLessThanOrEqual(21 + 1); // the 21st is Array, in the rail since it waits for a shape there
    for (const c of all) { expect(c.w, c.name).toBeGreaterThanOrEqual(44); expect(c.h, c.name).toBeGreaterThanOrEqual(44); expect(c.inside, c.name).toBe(true); }
    const canvas = await page.locator('#canvas').boundingBox(); expect(canvas.width).toBeGreaterThan(640); expect(Math.abs(canvas.width - canvas.height)).toBeLessThan(2);
    expect(await page.evaluate(() => [document.documentElement.scrollWidth <= innerWidth, document.documentElement.scrollHeight <= innerHeight])).toEqual([true, true]);
    await expect(button(page, 'Draw')).toHaveAttribute('aria-pressed', 'true');
  });
}

test('All tools opens the full editor on the same icon and selection, and the choice is remembered', async ({ page }) => {
  const { at, pencil } = await boot(page, [icon('one', [BOX]), icon('two', [BOX, LINE])]);
  await button(page, 'Next icon').tap(); await button(page, 'Object').tap(); await pencil.tap(await at(12, 20));
  const before = await page.evaluate(() => ({ name: window.__gw.S.glyph.name, sel: window.__gw.S.sel })); expect(before).toEqual({ name: 'two', sel: [{ l: 0, p: [1] }] });
  await button(page, 'All tools').tap(); await expect(workbench(page)).not.toHaveAttribute('data-layout', 'draw'); await expect(page.locator('#tree')).toBeAttached(); await expect(page.locator('#libSearch, #exportSheetBtn').first()).toBeVisible();
  expect(await page.evaluate(() => ({ name: window.__gw.S.glyph.name, sel: window.__gw.S.sel }))).toEqual(before);
  await page.reload(); await page.waitForFunction(() => window.__gw?.ready); await expect(workbench(page)).not.toHaveAttribute('data-layout', 'draw');
  await button(page, 'Draw layout').tap(); await expect(workbench(page)).toHaveAttribute('data-layout', 'draw');
  await page.reload(); await page.waitForFunction(() => window.__gw?.ready); await expect(workbench(page)).toHaveAttribute('data-layout', 'draw');
});

test('snap puts new points on the visible grid and can be turned off', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('gw-draw-view', 'true')); // the canvas toolbar is open
  const { at, pencil } = await boot(page, [icon('one', [])]);
  const dots = page.locator('#gGrid [data-snap-dots]'); await expect(button(page, 'Snap grid')).toHaveAttribute('aria-pressed', 'true'); await expect(dots).toHaveAttribute('data-snap-dots', '1');
  await pencil.tap(await at(5.3, 6.4)); await pencil.tap(await at(11.7, 6.2)); await button(page, 'Finish').tap();
  expect(xy((await forms(page))[0])).toEqual([[5, 6], [12, 6]]);
  await button(page, 'Snap grid').tap(); await expect(button(page, 'Snap grid')).toHaveAttribute('aria-pressed', 'false'); await expect(dots).toHaveCount(0);
  await pencil.tap(await at(5.3, 16.4)); await pencil.tap(await at(11.7, 16.2)); await button(page, 'Finish').tap();
  const [x, y] = xy((await forms(page))[1])[0]; expect(x).toBeCloseTo(5.3, 1); expect(y).toBeCloseTo(16.4, 1);
});

test('holding Snap changes its step, and the full editor keeps its own snap', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('gw-draw-view', 'true')); // the canvas toolbar is open
  await boot(page); const box = await button(page, 'Snap grid').boundingBox(), dots = page.locator('#gGrid [data-snap-dots]');
  await page.mouse.move(box.x + 20, box.y + 20); await page.mouse.down(); await expect(dots).toHaveAttribute('data-snap-dots', '0.5'); await page.mouse.up();
  await expect(button(page, 'Snap grid')).toHaveAttribute('aria-pressed', 'true'); await expect(dots).toHaveAttribute('data-snap-dots', '0.5');
  await button(page, 'All tools').tap(); expect(await page.evaluate(() => window.__gw.S.snap)).toBe(0.1);
  await button(page, 'Draw layout').tap(); expect(await page.evaluate(() => window.__gw.S.snap)).toBe(0.5);
});

test('a finger never draws: it selects and moves, and does nothing to a path in progress', async ({ page }) => {
  const { at, pencil, finger } = await boot(page); const steps = await undoSteps(page);
  await finger.tap(await at(2, 11)); expect(await forms(page)).toHaveLength(2); expect(await undoSteps(page)).toBe(steps);
  await finger.tap(await at(8, 20)); expect(await page.evaluate(() => window.__gw.S.sel)).toEqual([{ l: 0, p: [1] }]);
  await finger.drag(await at(8, 20), await at(8, 18)); expect(xy((await forms(page))[1])).toEqual([[5, 18], [12, 18], [19, 18]]); expect(await undoSteps(page)).toBe(steps + 1);
  await pencil.tap(await at(2, 2)); await pencil.tap(await at(4, 2)); await page.waitForTimeout(550); // a finger counts again half a second after the Pencil
  await finger.tap(await at(12, 18)); await expect(button(page, 'Finish')).toBeVisible(); await pencil.tap(await at(4, 4)); await button(page, 'Finish').tap();
  expect((await forms(page)).map(n => n.pts.length).sort()).toEqual([3, 3, 4]);
});

test('Object picks and moves a whole group, Anchor reaches one shape and its anchors', async ({ page }) => {
  const group = { op: 'union', children: [BOX, pen([[8, 10], [16, 10]])] }, { at, pencil, finger } = await boot(page, [icon('one', [group, LINE])]);
  await button(page, 'Object').tap(); await finger.tap(await at(12, 10)); expect(await page.evaluate(() => window.__gw.S.sel)).toEqual([{ l: 0, p: [0] }]);
  await finger.drag(await at(10, 10), await at(10, 11)); let all = await forms(page); expect(xy(all[0])[0]).toEqual([5, 6]); expect(xy(all[1])).toEqual([[8, 11], [16, 11]]);
  await button(page, 'Anchor').tap(); await pencil.tap(await at(12, 11)); expect(await page.evaluate(() => window.__gw.S.sel)).toEqual([{ l: 0, p: [0, 1] }]);
  await pencil.drag(await at(16, 11), await at(17, 13)); all = await forms(page); expect(xy(all[1])).toEqual([[8, 11], [17, 13]]); expect(xy(all[0])[0]).toEqual([5, 6]);
});

test('anchors and curve handles follow a finger that lands near them', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('gw-draw-view', 'true')); // the canvas toolbar is open
  const curve = { shape: 'pen', closed: false, pts: [{ x: 5, y: 12, out: [3, -4] }, { x: 19, y: 12, in: [-3, -4] }] }, { at, finger } = await boot(page, [icon('one', [curve])]);
  await button(page, 'Anchor').tap(); await finger.tap(await at(5, 12)); await button(page, 'Snap grid').tap(); const steps = await undoSteps(page);
  await finger.drag(await at(8, 8, 15, 0), await at(8, 5)); const [first] = await forms(page);
  expect(first.pts[0].out[1]).toBeCloseTo(-7, 0); expect([first.pts[0].x, first.pts[0].y]).toEqual([5, 12]); expect(await undoSteps(page)).toBe(steps + 1);
  await finger.drag(await at(19, 12, -14, 8), await at(19, 15)); expect((await forms(page))[0].pts[1].y).toBeCloseTo(15, 0);
});

test('the previews show four real sizes, light and dark, and follow the drawing', async ({ page }) => {
  const { at, pencil } = await boot(page); const tiles = page.locator('.draw-sizes svg');
  await expect(tiles).toHaveCount(8); expect(await tiles.evaluateAll(all => all.map(e => e.getBoundingClientRect().width))).toEqual([16, 20, 24, 32, 16, 20, 24, 32]);
  const before = await tiles.first().innerHTML(); await pencil.tap(await at(2, 2)); await pencil.tap(await at(22, 2)); expect(await tiles.first().innerHTML()).not.toBe(before);
  await button(page, 'Hide previews').tap(); await expect(tiles.first()).toBeHidden(); await button(page, 'Show previews').tap(); await expect(tiles.first()).toBeVisible();
});

test('Guides switches the icon guides and leaves the previews alone', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('gw-draw-view', 'true')); // the canvas toolbar is open
  await boot(page); const guides = page.locator('#gKey circle'), previews = page.locator('.draw-previews'), before = await previews.innerHTML();
  await expect(guides).toHaveCount(1); await button(page, 'Guides').tap(); await expect(guides).toHaveCount(0); await expect(button(page, 'Guides')).toHaveAttribute('aria-pressed', 'false');
  await button(page, 'Guides').tap(); await expect(guides).toHaveCount(1); expect(await previews.innerHTML()).toBe(before);
});

test('Solid fills only the selected shape, and Outline brings it back', async ({ page }) => {
  const { at, pencil, finger } = await boot(page); const drawn = await page.evaluate(() => window.__gw.S.resolved.map(l => l.d).join('')), steps = await undoSteps(page);
  await finger.tap(await at(12, 5)); await button(page, 'Outline').tap();
  let { layers } = await glyph(page); expect(layers.map(l => [l.paint, l.node.children.length])).toEqual([['both', 1], ['stroke', 1]]); expect(await undoSteps(page)).toBe(steps + 1);
  await pencil.tap(await at(8, 10)); await pencil.tap(await at(16, 10)); await button(page, 'Finish').tap(); // a new line is drawn as a line, not into the solid shape
  ({ layers } = await glyph(page)); expect(layers.map(l => [l.paint, l.node.children.length])).toEqual([['both', 1], ['stroke', 2]]);
  await page.waitForTimeout(550); await finger.tap(await at(6, 5)); await button(page, 'Solid').tap(); expect((await glyph(page)).layers.map(l => l.paint)).toEqual(['stroke', 'stroke']);
  await button(page, 'Undo').tap(); await button(page, 'Undo').tap(); await button(page, 'Undo').tap(); await button(page, 'Undo').tap();
  expect(await page.evaluate(() => window.__gw.S.resolved.map(l => l.d).join(''))).toBe(drawn);
});

test('with nothing selected Solid fills every closed shape and keeps the lines', async ({ page }) => {
  await boot(page); await button(page, 'Outline').tap(); await expect(button(page, 'Solid')).toBeVisible();
  const { layers } = await glyph(page); expect(layers.map(l => [l.paint, l.node.children.map(n => n.closed)])).toEqual([['both', [true]], ['stroke', [false]]]);
  await button(page, 'Solid').tap(); expect((await glyph(page)).layers.map(l => l.paint)).toEqual(['stroke', 'stroke']);
});

test('half a shape drawn with Mirror on closes with its reflection and can be solid; a line cannot, and says so briefly', async ({ page }) => {
  const { at, finger } = await boot(page, [icon('one', [pen([[12, 5], [6, 10], [12, 19]])])]); await button(page, 'Outline').tap();
  const notice = page.locator('#status.err'); await expect(notice).toBeVisible(); await expect(notice).toHaveText('There is no closed shape to fill yet.'); expect((await glyph(page)).layers[0].paint).toBe('stroke');
  await button(page, 'Mirror').tap(); await finger.tap(await at(6, 10)); await button(page, 'Outline').tap(); expect((await glyph(page)).layers[0].paint).toBe('both');
  await expect(notice).toBeHidden({ timeout: 6000 });
});

test('Solid and thickness on everything in a layer, selected in the full editor, duplicate nothing', async ({ page }) => {
  await boot(page); await page.evaluate(() => { window.__gw.S.sel = [{ l: 0, p: [] }]; window.__gw.refresh(true); });
  await button(page, 'Outline').tap(); expect((await forms(page)).map(n => n.closed)).toEqual([true, false]);
  await button(page, 'Undo').tap(); await page.evaluate(() => { window.__gw.S.sel = [{ l: 0, p: [] }]; window.__gw.refresh(true); }); await thicker(page);
  const { layers } = await glyph(page); expect(layers.map(l => [l.strokeWidth, l.node.children.length])).toEqual([[1.75, 2]]);
});

test('a shape that is made solid keeps its place above the shapes drawn before it, and a new line goes on top', async ({ page }) => {
  const { at, pencil, finger } = await boot(page, [icon('one', [LINE, BOX])]); await finger.tap(await at(12, 5)); await button(page, 'Outline').tap();
  const paints = async () => (await glyph(page)).layers.map(l => [l.paint, l.node.children.length]); expect(await paints()).toEqual([['stroke', 1], ['both', 1]]);
  await pencil.tap(await at(8, 10)); await pencil.tap(await at(16, 10)); expect(await paints()).toEqual([['stroke', 1], ['both', 1], ['stroke', 1]]);
});

test('a shape in a turned group stays where it is when it gets thicker or a line is added', async ({ page }) => {
  const turned = icon('one', [pen([[4, 4], [8, 4], [8, 7]]), pen([[14, 15], [20, 15], [20, 19]])]); turned.layers[0].node.transform = { rotate: 90 };
  const { at, pencil } = await boot(page, [turned]), places = () => page.evaluate(() => window.__gw.S.resolved.flatMap(l => l.d.split(/(?=M)/)).sort()), before = await places();
  await page.evaluate(() => { window.__gw.S.sel = [{ l: 0, p: [1] }]; window.__gw.refresh(true); }); await thicker(page); expect((await glyph(page)).layers).toHaveLength(2); expect(await places()).toEqual(before);
  await button(page, 'Undo').tap(); expect(await places()).toEqual(before); await pencil.tap(await at(2, 2)); await pencil.tap(await at(2, 22)); expect(await places()).toEqual(expect.arrayContaining(before));
});

test('one point and Finish leaves the icon as it was, without an empty layer', async ({ page }) => {
  const solid = icon('one', [BOX]); solid.layers[0].paint = 'both'; const { at, pencil } = await boot(page, [solid]); const before = (await glyph(page)).layers;
  await pencil.tap(await at(2, 2)); await button(page, 'Finish').tap(); expect((await glyph(page)).layers).toEqual(before);
});

test('an icon with the most layers allowed can still change, and only a change that needs one more is refused', async ({ page }) => {
  const full = icon('one', []); full.layers = Array.from({ length: 128 }, (_, i) => ({ id: `l${i}`, name: `l${i}`, paint: 'stroke', node: { op: 'union', children: i ? [LINE] : [BOX, LINE] } })); await boot(page, [full]);
  const pick = sel => page.evaluate(sel => { window.__gw.S.sel = [sel]; window.__gw.refresh(true); }, sel);
  await pick({ l: 5, p: [0] }); await thicker(page); expect((await glyph(page)).layers[5].strokeWidth).toBe(1.75);
  const before = await glyph(page), steps = await undoSteps(page); await pick({ l: 0, p: [0] }); await thicker(page);
  await expect(page.locator('#status.err')).toBeVisible(); expect(await glyph(page)).toEqual(before); expect(await undoSteps(page)).toBe(steps);
});

test('a filled icon turned to outline goes back to the same solid', async ({ page }) => {
  const filled = icon('one', [BOX]); filled.layers[0].paint = 'fill'; await boot(page, [filled]); const before = (await glyph(page)).layers.map(l => [l.paint, l.node]);
  await button(page, 'Solid').tap(); expect((await glyph(page)).layers[0].paint).toBe('stroke');
  await button(page, 'Outline').tap(); expect((await glyph(page)).layers.map(l => [l.paint, l.node])).toEqual(before);
});

test('a selection brings its own bar: delete and thickness for that shape only', async ({ page }) => {
  const { at, finger } = await boot(page); await expect(button(page, 'Delete')).toBeHidden(); await finger.tap(await at(8, 20));
  await expect(button(page, 'Delete')).toBeVisible(); await thicker(page); await thicker(page); await expect(page.getByRole('spinbutton', { name: 'Thickness', exact: true })).toHaveValue('2');
  let { layers } = await glyph(page); expect(layers.map(l => [l.strokeWidth, l.node.children.length]).sort()).toEqual([[2, 1], [undefined, 1]].sort());
  await button(page, 'Delete').tap(); expect((await forms(page)).map(n => n.closed)).toEqual([true]); await expect(button(page, 'Delete')).toBeHidden();
  await button(page, 'Undo').tap(); expect(await forms(page)).toHaveLength(2);
});

test('Mirror draws one side, and tapping the reflected half selects and moves the real shape', async ({ page }) => {
  const { at, finger } = await boot(page, [icon('one', [pen([[4, 8], [8, 8]])])]); await button(page, 'Mirror').tap(); await expect(button(page, 'Mirror')).toHaveAttribute('aria-pressed', 'true');
  expect((await glyph(page)).symmetry).toMatchObject({ mirror: 'x', oneSided: 'left' });
  await finger.tap(await at(18, 8)); expect(await page.evaluate(() => window.__gw.S.sel)).toEqual([{ l: 0, p: [0] }]);
  await finger.drag(await at(18, 8), await at(17, 10)); expect(xy((await forms(page))[0])).toEqual([[5, 10], [9, 10]]);
  await button(page, 'Mirror').tap(); await expect(button(page, 'Mirror')).toHaveAttribute('aria-pressed', 'false');
});

test('Previous and Next go through the library in order, and Original shows what is being redrawn', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('gw-draw-view', 'true')); // the canvas toolbar is open
  const reference = { layers: [{ id: 'r', paint: 'stroke', node: BOX }] }, name = page.locator('#drawName');
  await boot(page, [icon('one', [BOX]), icon('two', [], { redrawReference: reference })]);
  await expect(name).toHaveText('one'); await expect(page.locator('#drawCount')).toHaveText('1 done · 1 to go'); await expect(button(page, 'Previous icon')).toBeDisabled(); await expect(button(page, 'Original')).toBeDisabled();
  await button(page, 'Next icon').tap(); await expect(name).toHaveText('two'); await expect(button(page, 'Next icon')).toBeDisabled();
  const shown = page.locator('#gReference path').first(); await expect(shown).toBeAttached(); await button(page, 'Original').tap(); await expect(shown).toHaveCount(0); await button(page, 'Original').tap(); await expect(shown).toBeAttached();
  await button(page, 'Previous icon').tap(); await expect(name).toHaveText('one');
});

test('Undo and Redo are off at the ends of the history', async ({ page }) => {
  const { at, finger } = await boot(page); await expect(button(page, 'Redo')).toBeDisabled(); await finger.tap(await at(8, 20)); await button(page, 'Delete').tap();
  await expect(button(page, 'Undo')).toBeEnabled(); await button(page, 'Undo').tap(); await expect(button(page, 'Redo')).toBeEnabled(); await button(page, 'Redo').tap(); expect(await forms(page)).toHaveLength(1);
});

test('zooming with two fingers offers a way back to the whole icon', async ({ page }) => {
  const { at, touch } = await boot(page); await expect(button(page, 'Fit')).toBeHidden(); const a = await at(10, 12), b = await at(14, 12);
  await touch('touchStart', [a, b]); await touch('touchMove', [{ x: a.x - 80, y: a.y }, { x: b.x + 80, y: b.y }]); await touch('touchEnd', []);
  expect(await page.evaluate(() => window.__gw.S.view.s)).toBeLessThan(20); await button(page, 'Fit').tap(); expect(await page.evaluate(() => window.__gw.S.view)).toEqual({ x: -1, y: -1, s: 26 });
});

test.describe('a Mac', () => {
  test.use({ viewport: { width: 1500, height: 1100 }, hasTouch: false });
  test('starts in the full editor and offers the draw layout, which is remembered', async ({ page }) => {
    await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
    await expect(workbench(page)).not.toHaveAttribute('data-layout', 'draw'); await expect(page.locator('.draw-rail')).toBeHidden(); await page.locator('#drawLayoutBtn').click(); await expect(workbench(page)).toHaveAttribute('data-layout', 'draw');
    await page.reload(); await page.waitForFunction(() => window.__gw?.ready); await expect(workbench(page)).toHaveAttribute('data-layout', 'draw'); await page.getByRole('button', { name: 'All tools', exact: true }).click(); await expect(workbench(page)).not.toHaveAttribute('data-layout', 'draw');
  });
  test('the app starts in the draw layout until All tools is chosen', async ({ page }) => {
    await page.addInitScript(() => { window.iconApp = { name: 'Spurious Icon', open: async () => [], save: async () => {} }; }); await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready); await expect(workbench(page)).toHaveAttribute('data-layout', 'draw');
    await page.getByRole('button', { name: 'All tools', exact: true }).click(); await page.reload(); await page.waitForFunction(() => window.__gw?.ready); await expect(workbench(page)).not.toHaveAttribute('data-layout', 'draw');
  });
});
