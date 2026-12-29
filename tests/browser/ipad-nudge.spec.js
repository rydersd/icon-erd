import { test, expect } from '@playwright/test';

// Arrow keys: they move the handle or point that is chosen, by an amount of its own.
test.use({ viewport: { width: 1376, height: 1000 }, hasTouch: true });
const LINE = { shape: 'pen', name: 'line', closed: false, pts: [{ x: 4, y: 12 }, { x: 12, y: 12, in: [-3, 0], out: [3, 0] }, { x: 20, y: 12 }] };
const icon = (...children) => ({ name: 'one', group: 'Shapes', weight: 1.6, layers: children.map((node, i) => ({ id: `l${i}`, name: node.name, paint: 'stroke', node: { op: 'union', children: [node] } })) });
const button = (page, name) => page.getByRole('button', { name, exact: true });
async function boot(page, source = icon(LINE), tool = 'Draw') {
  await page.addInitScript(() => localStorage.setItem('gw-draw-view', 'true')); // the canvas toolbar is open
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 'p.json', 'replace'); window.__gw.loadGlyph(0); }, source); await button(page, tool).tap();
}
const fire = (page, type, [x, y]) => page.evaluate(([type, x, y]) => {
  const cv = document.querySelector('#canvas'); cv.setPointerCapture = () => {}; const q = new DOMPoint(x, y).matrixTransform(cv.getScreenCTM());
  cv.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'pen', isPrimary: true, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1, clientX: q.x, clientY: q.y }));
}, [type, x, y]);
const tap = async (page, at) => { await fire(page, 'pointerdown', at); await fire(page, 'pointerup', at); };
const points = page => page.evaluate(() => window.__gw.S.glyph.layers[0].node.children[0].pts);
const steps = page => page.evaluate(() => window.__gw.S.undo.length);
const press = async (page, ...keys) => { for (const key of keys) await page.keyboard.press(key); };
const field = (page, name) => page.getByRole('group', { name: 'Point', exact: true }).getByRole('textbox', { name, exact: true });
const nudge = page => page.locator('[data-draw="nudge"]');
const [START, , END] = LINE.pts;

for (const tool of ['Draw', 'Anchor']) {
  test(`${tool}: arrows move the chosen point by 0.1, ten times that with Shift, and leave the rest of the line`, async ({ page }) => {
    await boot(page, undefined, tool); await tap(page, [12, 12]); const n = await steps(page); expect(await page.evaluate(() => window.__gw.S.snap)).toBe(1);
    await press(page, 'ArrowUp'); expect(await points(page)).toEqual([START, { x: 12, y: 11.9, in: [-3, 0], out: [3, 0] }, END]); await expect(field(page, 'Y')).toHaveValue('11.9');
    await press(page, 'ArrowRight', 'Shift+ArrowDown', 'ArrowLeft', 'ArrowLeft'); expect(await points(page)).toEqual([START, { x: 11.9, y: 12.9, in: [-3, 0], out: [3, 0] }, END]); expect(await steps(page)).toBe(n + 5);
    await button(page, 'Undo').tap(); expect((await points(page))[1].x).toBe(12);
  });
  test(`${tool}: arrows move the chosen handle; the other one of a smooth point stays in line, and a tap on the point gives the arrows back to it`, async ({ page }) => {
    await boot(page, undefined, tool); await tap(page, [12, 12]); await tap(page, [15, 12]); const n = await steps(page); await press(page, 'ArrowRight'); expect(await points(page)).toEqual([START, { x: 12, y: 12, in: [-3, 0], out: [3.1, 0] }, END]);
    await press(page, 'Shift+ArrowUp'); const [, now] = await points(page); expect(now).toMatchObject({ x: 12, y: 12, out: [3.1, -1] }); expect(Math.hypot(...now.in)).toBeCloseTo(3, 3); expect(Math.abs(now.in[0] * now.out[1] - now.in[1] * now.out[0])).toBeLessThan(.01); expect(now.in[0]).toBeLessThan(0); expect(await steps(page)).toBe(n + 2);
    await page.waitForTimeout(450); await tap(page, [12, 12]); await press(page, 'ArrowDown'); expect((await points(page))[1]).toEqual({ ...now, y: 12.1 });
  });
}
test('a broken handle moves alone', async ({ page }) => {
  await boot(page, icon({ ...LINE, pts: [START, { x: 12, y: 12, in: [-3, 0], out: [3, 0], broken: true }, END] })); await tap(page, [12, 12]); await tap(page, [9, 12]); await press(page, 'ArrowUp'); expect((await points(page))[1]).toEqual({ x: 12, y: 12, in: [-3, -.1], out: [3, 0], broken: true });
});
test('arrows stop a handle at its point and do not remove it', async ({ page }) => {
  await boot(page, icon({ ...LINE, pts: [START, { x: 12, y: 12, in: [-3, 0], out: [2, 0] }, END] })); await tap(page, [12, 12]); await tap(page, [14, 12]); await press(page, 'Shift+ArrowLeft'); const n = await steps(page);
  await press(page, 'Shift+ArrowLeft', 'Shift+ArrowLeft'); expect((await points(page))[1]).toEqual({ x: 12, y: 12, in: [-3, 0], out: [1, 0] }); expect(await steps(page)).toBe(n);
});
test('several points move together, and up is up on the canvas for a turned shape', async ({ page }) => {
  await boot(page, icon({ ...LINE, transform: { rotate: 90, origin: [12, 12] } }), 'Anchor'); await tap(page, [12, 12]);
  await page.evaluate(() => { const { S, refresh } = window.__gw, selection = S.sel[0]; S.anchor = null; S.selectedAnchors = [1, 2].map(index => ({ selection, index })); refresh(true); }); const n = await steps(page);
  await press(page, 'ArrowUp'); const now = await points(page); expect(now.map(({ x, y }) => [x, y])).toEqual([[4, 12], [11.9, 12], [19.9, 12]]); expect(await steps(page)).toBe(n + 1);
  await tap(page, [12, 14.9]); await press(page, 'ArrowRight'); expect((await points(page))[1].out).toEqual([3, -.1]);
});
test('Object moves the whole shape by the same amount', async ({ page }) => {
  await boot(page, undefined, 'Object'); await tap(page, [4, 12]); await press(page, 'ArrowUp'); expect((await points(page)).map(({ x, y }) => [x, y])).toEqual([[4, 11.9], [12, 11.9], [20, 11.9]]);
});
test('a held key is one step to undo, and the next press another', async ({ page }) => {
  await boot(page); await tap(page, [12, 12]); const n = await steps(page); for (let i = 0; i < 5; i++) await page.keyboard.down('ArrowUp'); await page.keyboard.up('ArrowUp'); expect((await points(page))[1].y).toBe(11.5); expect(await steps(page)).toBe(n + 1);
  await press(page, 'ArrowUp'); expect(await steps(page)).toBe(n + 2); await button(page, 'Undo').tap(); expect((await points(page))[1].y).toBe(11.5); await button(page, 'Undo').tap(); expect((await points(page))[1].y).toBe(12); await button(page, 'Redo').tap(); expect((await points(page))[1].y).toBe(11.5);
});
test('a held key that could not move anything at first does not join the step before it', async ({ page }) => {
  await boot(page, icon({ ...LINE, pts: [START, { x: 12, y: 12, in: [-3, 0], out: [2, 0] }, END] })); await tap(page, [12, 12]); await tap(page, [14, 12]); await press(page, 'Shift+ArrowLeft'); const n = await steps(page);
  await page.keyboard.down('Shift'); await page.keyboard.down('ArrowLeft'); await page.keyboard.up('Shift'); for (let i = 0; i < 3; i++) await page.keyboard.down('ArrowLeft'); await page.keyboard.up('ArrowLeft');
  expect((await points(page))[1].out).toEqual([.7, 0]); expect(await steps(page)).toBe(n + 1); await button(page, 'Undo').tap(); expect((await points(page))[1].out).toEqual([1, 0]);
});
test('arrows in a number field stay there; after Enter they move the point', async ({ page }) => {
  await boot(page); await tap(page, [12, 12]); await field(page, 'X').tap(); await press(page, 'ArrowUp', 'ArrowRight'); expect(await points(page)).toEqual(LINE.pts); await field(page, 'X').fill('11'); await press(page, 'Enter', 'ArrowUp'); expect((await points(page))[1]).toMatchObject({ x: 11, y: 11.9 });
});
test('arrows move nothing behind the icon list or in the menu under Draw', async ({ page }) => {
  await boot(page); await tap(page, [12, 12]); await button(page, 'Icon list').tap(); await expect(page.locator('#drawList')).toBeVisible(); await page.evaluate(() => document.activeElement.blur()); await press(page, 'ArrowUp'); expect(await points(page)).toEqual(LINE.pts);
});
test('Nudge steps through its amounts, apart from Snap grid, and is remembered', async ({ page }) => {
  await boot(page); await expect(nudge(page)).toHaveAccessibleName('Nudge step, 0.1'); await tap(page, [12, 12]);
  for (const [amount, y] of [[.25, 11.75], [.5, 11.25], [1, 10.25], [.1, 10.15], [.25, 9.9]]) { await nudge(page).tap(); await expect(nudge(page)).toHaveAccessibleName(`Nudge step, ${amount}`); await press(page, 'ArrowUp'); expect((await points(page))[1].y).toBe(y); }
  expect(await page.evaluate(() => window.__gw.S.snap)).toBe(1); await page.reload(); await page.waitForFunction(() => window.__gw?.ready); await expect(nudge(page)).toHaveAccessibleName('Nudge step, 0.25');
});
for (const [width, height] of [[1376, 1000], [744, 1050], [1000, 610]]) test(`the canvas options fit at ${width} by ${height}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await boot(page); const stage = await page.locator('.col-centre').boundingBox(), box = await page.locator('#drawView').boundingBox(), own = await nudge(page).boundingBox();
  expect(box.x + box.width).toBeLessThanOrEqual(stage.x + stage.width); expect(box.y + box.height).toBeLessThanOrEqual(stage.y + stage.height); expect(Math.min(own.width, own.height)).toBeGreaterThanOrEqual(44);
});
test('in All tools the arrows move the chosen handle too, by the Snap step', async ({ page }) => {
  await boot(page); await button(page, 'All tools').tap(); await page.locator('#canvas').focus(); await press(page, 'a'); const at = async (x, y) => page.evaluate(([x, y]) => { const q = new DOMPoint(x, y).matrixTransform(document.querySelector('#canvas').getScreenCTM()); return [q.x, q.y]; }, [x, y]);
  await page.mouse.click(...await at(12, 12)); await page.mouse.click(...await at(15, 12)); const step = await page.evaluate(() => window.__gw.S.snap || .1); await press(page, 'ArrowRight'); const [, now] = await points(page); expect(now).toMatchObject({ x: 12, y: 12, in: [-3, 0] }); expect(now.out[0]).toBeCloseTo(3 + step, 4);
});
const HALF = { ...LINE, pts: [{ x: 5, y: 6 }, { x: 8, y: 9 }, { x: 11.8, y: 12 }] }, MIRRORED = { ...icon(HALF), symmetry: { mirror: 'x', rotate: 1, oneSided: 'left', axis: { x: 12, y: 12, angle: 0 } } };
const holdKey = async (page, key, times) => { for (let i = 0; i < times; i++) await page.keyboard.down(key); await page.keyboard.up(key); };
for (const tool of ['Draw', 'Anchor']) {
  test(`${tool}: an end stops at the mirror line and stays chosen, also with a held key`, async ({ page }) => {
    await boot(page, MIRRORED, tool); await tap(page, [11.8, 12]); const n = await steps(page); await holdKey(page, 'ArrowRight', 5); expect(await points(page)).toEqual([...HALF.pts.slice(0, 2), { x: 12, y: 12 }]); expect(await steps(page)).toBe(n + 1);
    await press(page, 'ArrowRight', 'Shift+ArrowRight'); expect(await points(page)).toEqual([...HALF.pts.slice(0, 2), { x: 12, y: 12 }]); expect(await steps(page)).toBe(n + 1); await press(page, 'ArrowUp', 'ArrowLeft'); expect(await points(page)).toEqual([...HALF.pts.slice(0, 2), { x: 11.9, y: 11.9 }]);
    await button(page, 'Undo').tap(); await button(page, 'Undo').tap(); await button(page, 'Undo').tap(); expect(await points(page)).toEqual(HALF.pts);
  });
  test(`${tool}: after Undo and Redo the same point stays chosen`, async ({ page }) => {
    await boot(page, undefined, tool); await tap(page, [12, 12]); await press(page, 'ArrowUp'); await button(page, 'Undo').tap(); expect(await points(page)).toEqual(LINE.pts); await press(page, 'ArrowDown'); expect(await points(page)).toEqual([START, { ...LINE.pts[1], y: 12.1 }, END]);
    await button(page, 'Undo').tap(); await button(page, 'Redo').tap(); await press(page, 'ArrowDown'); expect(await points(page)).toEqual([START, { ...LINE.pts[1], y: 12.2 }, END]);
  });
  test(`${tool}: after Undo and Redo the same handle stays chosen`, async ({ page }) => {
    await boot(page, undefined, tool); await tap(page, [12, 12]); await tap(page, [15, 12]); await press(page, 'ArrowRight'); await button(page, 'Undo').tap(); await press(page, 'ArrowRight', 'ArrowRight'); expect(await points(page)).toEqual([START, { ...LINE.pts[1], out: [3.2, 0] }, END]);
    await button(page, 'Undo').tap(); await button(page, 'Redo').tap(); await press(page, 'ArrowLeft'); expect(await points(page)).toEqual([START, { ...LINE.pts[1], out: [3.1, 0] }, END]);
  });
}
test('several points stop at the mirror line together', async ({ page }) => {
  await boot(page, MIRRORED, 'Anchor'); await tap(page, [11.8, 12]); await page.evaluate(() => { const { S, refresh } = window.__gw, selection = S.sel[0]; S.anchor = null; S.selectedAnchors = [1, 2].map(index => ({ selection, index })); refresh(true); });
  await press(page, 'Shift+ArrowRight'); expect(await points(page)).toEqual([HALF.pts[0], { x: 8.2, y: 9 }, { x: 12, y: 12 }]);
});
test('when Undo takes the chosen point away, the arrows wait for a new choice', async ({ page }) => {
  await boot(page); for (const at of [[4, 4], [8, 4], [8, 8]]) { await tap(page, at); await page.waitForTimeout(450); } const drawn = () => page.evaluate(() => window.__gw.S.glyph.layers.map(layer => layer.node.children.map(({ pts }) => pts.map(({ x, y }) => [x, y]))));
  await press(page, 'ArrowDown'); await button(page, 'Undo').tap(); await button(page, 'Undo').tap(); const left = await drawn(); expect(left.flat().at(-1)).toEqual([[4, 4], [8, 4]]); await press(page, 'ArrowDown'); expect(await drawn()).toEqual(left);
  await button(page, 'Object').tap(); await press(page, 'ArrowDown'); expect((await drawn()).flat().at(-1)).toEqual([[4, 4.1], [8, 4.1]]);
});
test('a step past its point does not turn a handle over', async ({ page }) => {
  await boot(page, icon({ ...LINE, pts: [START, { x: 12, y: 12, in: [-3, 0], out: [1.5, 0] }, END] })); await tap(page, [12, 12]); await tap(page, [13.5, 12]); await press(page, 'Shift+ArrowLeft', 'Shift+ArrowLeft'); expect((await points(page))[1]).toEqual({ x: 12, y: 12, in: [-3, 0], out: [.5, 0] });
  await press(page, 'Shift+ArrowUp', 'Shift+ArrowLeft'); expect((await points(page))[1].out).toEqual([-.5, -1]);
});
