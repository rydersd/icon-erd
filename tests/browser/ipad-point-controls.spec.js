import { test, expect } from '@playwright/test';

// The info bar, corner and smooth points, curve handles, a double tap on a point, and Undo in the draw layout.
test.use({ viewport: { width: 1376, height: 1000 }, hasTouch: true });
const LINE = { shape: 'pen', name: 'line', closed: false, pts: [{ x: 4, y: 12 }, { x: 12, y: 12, in: [-3, 0], out: [3, 0] }, { x: 20, y: 12 }] };
const BOX = { shape: 'pen', name: 'box', closed: true, pts: [[4, 4], [20, 4], [20, 20], [4, 20]].map(([x, y]) => ({ x, y })) };
const icon = (children, more = {}) => ({ name: 'one', group: 'Shapes', weight: 1.6, layers: children.map((node, i) => ({ id: `l${i}`, name: node.name, paint: 'stroke', node: { op: 'union', children: [node] } })), ...more });
const button = (page, name) => page.getByRole('button', { name, exact: true });
async function boot(page, source = icon([LINE]), tool = 'Draw') {
  await page.addInitScript(() => localStorage.setItem('gw-draw-view', 'true')); // the canvas toolbar is open
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 'p.json', 'replace'); window.__gw.loadGlyph(0); }, source); if (tool) await button(page, tool).tap();
}
const fire = (page, type, [x, y], { dx = 0, dy = 0, by = 'pen' } = {}) => page.evaluate(([type, x, y, dx, dy, by]) => {
  const cv = document.querySelector('#canvas'); cv.setPointerCapture = () => {}; const q = new DOMPoint(x, y).matrixTransform(cv.getScreenCTM());
  cv.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: by === 'pen' ? 7 : 9, pointerType: by, isPrimary: true, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1, clientX: q.x + dx, clientY: q.y + dy }));
}, [type, x, y, dx, dy, by]);
const tap = async (page, at, more) => { await fire(page, 'pointerdown', at, more); await fire(page, 'pointerup', at, more); };
const pull = async (page, from, ...to) => { await fire(page, 'pointerdown', from); for (const at of to) await fire(page, 'pointermove', at); await fire(page, 'pointerup', to.at(-1)); };
const point = (page, i = 1, l = 0) => page.evaluate(([i, l]) => window.__gw.S.glyph.layers[l].node.children[0].pts[i], [i, l]);
const steps = page => page.evaluate(() => window.__gw.S.undo.length);
const bar = page => page.getByRole('group', { name: 'Point', exact: true });
const field = (page, name) => bar(page).getByRole('textbox', { name, exact: true });
const values = async page => Promise.all(['X', 'Y', 'In angle', 'In length', 'Out angle', 'Out length'].map(name => field(page, name).inputValue()));
const type = async (page, name, value) => { await field(page, name).fill(value); await page.keyboard.press('Enter'); };
const palm = page => page.waitForTimeout(550); // fingers are ignored for half a second after the Pencil

test('a handle dragged onto its point goes away and leaves the other one; dragging out again keeps it', async ({ page }) => {
  await boot(page); await tap(page, [12, 12]); const n = await steps(page);
  await fire(page, 'pointerdown', [15, 12]); await fire(page, 'pointermove', [14, 10]); await fire(page, 'pointermove', [12, 12], { dx: 6, dy: 4 }); expect(await point(page)).toEqual({ x: 12, y: 12, in: [-3, 0] }); await expect(page.locator('#gSel [data-snap-in]')).toHaveCount(1);
  await fire(page, 'pointermove', [12, 9]); expect(await point(page)).toEqual({ x: 12, y: 12, in: [0, 3], out: [0, -3] });
  await fire(page, 'pointermove', [12, 12], { dx: 6, dy: 4 }); await fire(page, 'pointerup', [12, 12], { dx: 6, dy: 4 }); expect(await point(page)).toEqual({ x: 12, y: 12, in: [-3, 0] }); expect(await steps(page)).toBe(n + 1);
  await expect(bar(page).getByRole('button', { name: 'Corner point' })).toHaveAttribute('aria-pressed', 'true'); await button(page, 'Undo').tap(); expect((await point(page)).out).toEqual([3, 0]);
});
test('holding a handle breaks it: it moves alone from then on, also with a finger, and Smooth joins the two again', async ({ page }) => {
  await boot(page); await tap(page, [12, 12]); await pull(page, [15, 12], [12, 9]); expect((await point(page)).in).toEqual([0, 3]);
  const n = await steps(page), finger = { by: 'touch' }; await palm(page); await fire(page, 'pointerdown', [12, 9], finger); await page.waitForTimeout(600); await fire(page, 'pointerup', [12, 9], finger); expect((await point(page)).broken).toBe(true); expect(await steps(page)).toBe(n + 1); await expect(page.locator('#gSel [data-broken]')).toHaveCount(2); await expect(page.locator('#iconSheet')).toBeHidden();
  await pull(page, [12, 9], [15, 9]); expect(await point(page)).toMatchObject({ in: [0, 3], out: [3, -3] });
  await bar(page).getByRole('button', { name: 'Smooth point' }).tap(); const { in: a, out: b, broken } = await point(page); expect(broken).toBeUndefined(); expect(Math.abs(a[0] * b[1] - a[1] * b[0])).toBeLessThan(.01); expect(await steps(page)).toBe(n + 3);
});
test('the info bar shows the numbers of a point, follows a drag, and takes typed ones', async ({ page }) => {
  await boot(page); await expect(field(page, 'X')).toBeHidden(); const canvas = await page.locator('#canvas').boundingBox(); await tap(page, [12, 12]); expect(await values(page)).toEqual(['12', '12', '180', '3', '0', '3']); expect(await page.locator('#canvas').boundingBox()).toEqual(canvas);
  await fire(page, 'pointerdown', [12, 12]); await fire(page, 'pointermove', [13, 10]); expect((await values(page)).slice(0, 2)).toEqual(['13', '10']); await fire(page, 'pointerup', [13, 10]);
  const n = await steps(page); await type(page, 'X', '11.35'); expect((await point(page)).x).toBe(11.35); await type(page, 'Y', '9,5'); expect((await point(page)).y).toBe(9.5); await type(page, 'Out angle', '90'); expect(await point(page)).toMatchObject({ in: [0, 3], out: [0, -3] });
  await type(page, 'In length', '1.5'); expect(await point(page)).toMatchObject({ in: [0, 1.5], out: [0, -3] }); await type(page, 'Out length', '0'); expect((await point(page)).out).toBeUndefined(); expect(await steps(page)).toBe(n + 5); expect((await values(page)).slice(4)).toEqual(['', '']);
  await field(page, 'X').fill('abc'); await page.keyboard.press('Enter'); await field(page, 'Y').fill('3'); await page.keyboard.press('Escape'); expect(await values(page)).toEqual(['11.35', '9.5', '270', '1.5', '', '']); expect(await steps(page)).toBe(n + 5);
  await button(page, 'Undo').tap(); expect((await point(page)).out).toEqual([0, -3]);
});
test('a number that was typed is kept when the next tap is on the canvas', async ({ page }) => {
  await boot(page); await tap(page, [12, 12]); await field(page, 'Y').tap(); await field(page, 'Y').fill('8'); await tap(page, [20, 12]); expect((await point(page)).y).toBe(8); expect((await values(page)).slice(0, 2)).toEqual(['20', '12']);
});
test('numbers are places on the canvas, also for a turned shape', async ({ page }) => {
  await boot(page, icon([{ ...LINE, transform: { rotate: 90, origin: [12, 12] } }])); await tap(page, [12, 12]); expect(await values(page)).toEqual(['12', '12', '90', '3', '270', '3']); await type(page, 'X', '14'); await type(page, 'Out angle', '0'); expect(await values(page)).toEqual(['14', '12', '180', '3', '0', '3']);
});
test('Corner and Smooth work on one point and on several', async ({ page }) => {
  await boot(page, icon([BOX]), 'Anchor'); await tap(page, [20, 4]); const kind = name => bar(page).getByRole('button', { name: `${name} point` }); await expect(kind('Corner')).toHaveAttribute('aria-pressed', 'true'); await kind('Smooth').tap(); expect((await point(page)).in).toHaveLength(2); await expect(kind('Smooth')).toHaveAttribute('aria-pressed', 'true');
  await kind('Corner').tap(); expect(await point(page)).toEqual({ x: 20, y: 4 });
  await page.evaluate(() => { const { S, refresh } = window.__gw, selection = S.sel[0]; S.selectedAnchors = [{ selection, index: 0 }, { selection, index: 2 }]; refresh(true); }); await expect(bar(page)).toContainText('2 points'); await expect(field(page, 'X')).toBeHidden(); const n = await steps(page); await kind('Smooth').tap(); expect([(await point(page, 0)).in, (await point(page, 2)).out].every(Array.isArray)).toBe(true); expect((await point(page, 1)).in).toBeUndefined(); expect(await steps(page)).toBe(n + 1);
});
test('Snap 0.1 rounds the point, sets the step for dragging, and gives the old step back', async ({ page }) => {
  await boot(page, icon([{ ...LINE, pts: [{ x: 4, y: 12 }, { x: 12.34, y: 11.96, in: [-3.02, 0], out: [3.02, 0] }, { x: 20, y: 12 }] }])); await tap(page, [12.34, 11.96]); const snap = page.getByRole('checkbox', { name: 'Snap 0.1' }); await snap.tap(); expect(await point(page)).toEqual({ x: 12.3, y: 12, in: [-3, 0], out: [3, 0] });
  expect(await page.evaluate(() => window.__gw.S.snap)).toBe(.1); await expect(button(page, 'Snap grid')).toHaveAttribute('aria-pressed', 'true'); await pull(page, [12.3, 12], [13.17, 10.44]); expect(await point(page)).toMatchObject({ x: 13.2, y: 10.4 });
  await pull(page, [16.2, 10.4], [15.43, 8.11]); const out = (await point(page)).out, tenth = v => Math.abs(v * 10 - Math.round(v * 10)); expect(tenth(Math.hypot(...out))).toBeLessThan(.02); expect((await values(page)).slice(4)).toEqual([expect.stringMatching(/^\d+(\.\d)?$/), expect.stringMatching(/^\d+(\.\d)?$/)]);
  await snap.tap(); expect(await page.evaluate(() => window.__gw.S.snap)).toBe(1); await expect(snap).not.toBeChecked(); await snap.tap(); await button(page, 'Snap grid').tap(); await expect(snap).not.toBeChecked();
});
test('a double tap on a point retracts its handles, and another brings them back, with Draw and with Anchor', async ({ page }) => {
  await boot(page); const had = await point(page), n = await steps(page), twice = async (at, more) => { await tap(page, at, more); await tap(page, at, more); await page.waitForTimeout(450); }; await twice([12, 12]); expect(await point(page)).toEqual({ x: 12, y: 12 }); expect(await steps(page)).toBe(n + 1); await expect(button(page, 'Draw')).toHaveAttribute('aria-pressed', 'true');
  await twice([12, 12]); expect(await point(page)).toEqual(had); expect(await steps(page)).toBe(n + 2); await button(page, 'Undo').tap(); expect(await point(page)).toEqual({ x: 12, y: 12 }); await button(page, 'Undo').tap(); expect(await point(page)).toEqual(had);
  await button(page, 'Anchor').tap(); const finger = { by: 'touch' }; await palm(page); await twice([12, 12], finger); expect(await point(page)).toEqual({ x: 12, y: 12 }); await pull(page, [12, 12], [12, 9]); await page.waitForTimeout(450); await twice([12, 9]); expect(await point(page), 'they come along when the point was moved').toEqual({ ...had, y: 9 });
});
test('uneven or broken handles come back as they were, and the corner setting stays', async ({ page }) => {
  const own = { x: 12, y: 12, in: [-1, 2], out: [3, 1], broken: true, corner: { style: 'round', size: 1 } }; await boot(page, icon([{ ...LINE, pts: [LINE.pts[0], own, LINE.pts[2]] }])); const twice = async at => { await tap(page, at); await tap(page, at); await page.waitForTimeout(450); };
  await twice([12, 12]); const now = await point(page); expect([now.in, now.out]).toEqual([undefined, undefined]); expect(now.corner).toEqual(own.corner); await twice([12, 12]); expect(await point(page)).toEqual(own);
});
test('a point that never had handles becomes smooth; the settings of a corner are in the dock', async ({ page }) => {
  await boot(page, icon([BOX])); await tap(page, [20, 4]); await tap(page, [20, 4]); const now = await point(page); expect(now.in).toHaveLength(2); expect(now.out).toHaveLength(2); await expect(bar(page).getByRole('button', { name: 'Smooth point' })).toHaveAttribute('aria-pressed', 'true'); await page.waitForTimeout(450); await tap(page, [20, 4]); await tap(page, [20, 4]); expect(await point(page)).toEqual({ x: 20, y: 4 });
  await button(page, 'Corner rounding').tap(); await expect(page.locator('#drawCorners')).toBeVisible(); await expect(page.getByRole('dialog', { name: 'Point options' })).toHaveCount(0);
});
test('another shape in the same place does not get handles that were retracted before; its corner setting stays', async ({ page }) => {
  const other = { ...LINE, pts: [{ x: 5, y: 5 }, { x: 12, y: 12, corner: { style: 'round', size: 1 } }, { x: 17, y: 4 }] }; await boot(page); const twice = async at => { await tap(page, at); await tap(page, at); await page.waitForTimeout(450); }; await twice([12, 12]); await page.evaluate(other => { const w = window.__gw; w.S.glyph.layers[0].node.children = [other]; w.commit(); w.refresh(true); }, other); await twice([12, 12]); const now = await point(page); expect(now.out).toHaveLength(2); expect(now.out).not.toEqual([3, 0]); expect(now.corner).toEqual({ style: 'round', size: 1 });
});
test('two slow taps and a tap followed by a drag leave the handles, and in a mirrored half the double tap works too', async ({ page }) => {
  await boot(page); const had = await point(page); await tap(page, [12, 12]); await page.waitForTimeout(450); await tap(page, [12, 12]); expect(await point(page)).toEqual(had); await page.waitForTimeout(450); await tap(page, [12, 12]); await pull(page, [12, 12], [12, 10]); expect(await point(page)).toEqual({ ...had, y: 10 });
  await boot(page, icon([{ ...LINE, pts: [{ x: 3, y: 4 }, { x: 6, y: 8, in: [0, -2], out: [0, 2] }, { x: 3, y: 14 }] }], { symmetry: { mirror: 'x', rotate: 1, axis: { x: 12, y: 12, angle: 0 } } })); await button(page, 'Anchor').tap(); await page.evaluate(() => { const w = window.__gw; w.S.sel = [{ l: 0, p: [0] }]; w.refresh(true); }); await tap(page, [18, 8]); await tap(page, [18, 8]); expect(await point(page)).toEqual({ x: 6, y: 8 });
});
test('placing points with quick taps still draws a path', async ({ page }) => {
  await boot(page, icon([LINE])); for (const at of [[4, 4], [8, 4], [8, 8]]) await tap(page, at); expect(await page.evaluate(() => window.__gw.S.glyph.layers.at(-1).node.children.at(-1).pts.length)).toBe(3);
});
test('Undo and Redo are named, and two and three fingers tapped together do the same', async ({ page }) => {
  await boot(page); for (const name of ['Undo', 'Redo']) await expect(button(page, name).locator('span')).toHaveText(name); await tap(page, [12, 12]); await type(page, 'Y', '8');
  const client = await page.context().newCDPSession(page), send = (type, at) => client.send('Input.dispatchTouchEvent', { type, touchPoints: at.map(([x, y], id) => ({ x, y, id })) }), spots = [[600, 500], [700, 480], [800, 520]];
  await palm(page); await send('touchStart', spots.slice(0, 2)); await send('touchEnd', []); await expect.poll(async () => (await point(page)).y).toBe(12); await send('touchStart', spots); await send('touchEnd', []); await expect.poll(async () => (await point(page)).y).toBe(8);
  await send('touchStart', spots.slice(0, 2)); await send('touchMove', [[580, 500], [730, 480]]); await send('touchEnd', []); await page.waitForTimeout(50); expect((await point(page)).y).toBe(8);
});
for (const [width, height] of [[1376, 1000], [1194, 750], [1032, 1300], [834, 1100], [744, 1050]]) test(`everything in the top bar fits at ${width} wide and is easy to hit`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await boot(page, icon([LINE], { name: 'a very long icon name that needs a lot of room' })); const canvas = await page.locator('#canvas').boundingBox(); await tap(page, [12, 12]); expect(await page.locator('#canvas').boundingBox()).toEqual(canvas);
  const found = await page.evaluate(() => { const top = document.querySelector('.draw-top'), box = top.getBoundingClientRect(), all = [...top.querySelectorAll('button, input, label')].filter(e => e.offsetWidth && e.type !== 'checkbox').map(e => ({ name: e.getAttribute('aria-label') || e.textContent, r: e.getBoundingClientRect(), leaf: e.tagName !== 'LABEL' || !!e.querySelector('[type=checkbox]') }));
    const out = all.filter(({ r }) => r.left < box.left - .5 || r.right > box.right + .5 || r.bottom > box.bottom + .5).map(e => e.name), leaves = all.filter(e => e.leaf), over = leaves.flatMap((a, i) => leaves.slice(i + 1).filter(b => a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 1 && b.r.top < a.r.bottom - 1).map(b => `${a.name}/${b.name}`)), low = leaves.filter(e => e.r.height < 40).map(e => e.name);
    return { out, over, low, canvas: document.querySelector('.col-centre').getBoundingClientRect().top >= box.bottom - 1, title: document.querySelector('.draw-title').offsetWidth >= 100 }; }); expect(found).toEqual({ out: [], over: [], low: [], canvas: true, title: true });
});
