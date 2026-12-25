import { test, expect } from '@playwright/test';

// The Mirror strip of the draw layout: direction, and whether points on the mirror line are merged.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const pen = (name, pts) => ({ shape: 'pen', name, closed: false, pts: pts.map(([x, y]) => ({ x, y })) });
const icon = (children, more = {}) => ({ name: 'one', group: 'Shapes', weight: 1.6, layers: [{ id: 'a', name: 'a', paint: 'stroke', node: { op: 'union', children } }], ...more });
const button = (page, name) => page.getByRole('button', { name, exact: true }), strip = page => page.getByRole('group', { name: 'Mirror options' }), says = page => page.locator('#drawMirrorCount'), X = 'X: left and right', Y = 'Y: top and bottom';
async function boot(page, source) {
  await page.addInitScript(() => localStorage.setItem('gw-draw-view', 'true')); // the canvas toolbar is open
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 'm.json', 'replace'); window.__gw.loadGlyph(0); }, source);
}
const holdMirror = async page => { const mirror = button(page, 'Mirror'); await mirror.dispatchEvent('pointerdown', { pointerId: 3 }); await page.waitForTimeout(600); await mirror.dispatchEvent('pointerup', { pointerId: 3 }); await mirror.dispatchEvent('click'); };
const state = page => page.evaluate(() => { const { S } = window.__gw; return { sym: S.glyph.symmetry, d: S.resolved[0].d, undo: S.undo.length, pts: S.glyph.layers[0].node.children.map(n => n.pts.map(p => [p.x, p.y])) }; });
const stroke = (page, points, by = 'pen') => page.evaluate(([points, by]) => { const cv = document.querySelector('#canvas'), m = cv.getScreenCTM(); cv.setPointerCapture = () => {}; const fire = (type, [x, y]) => { const q = new DOMPoint(x, y).matrixTransform(m); cv.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: by, isPrimary: true, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1, clientX: q.x, clientY: q.y })); }; fire('pointerdown', points[0]); for (let i = 1; i < points.length; i++) for (let k = 1; k <= 8; k++) fire('pointermove', points[i].map((v, a) => points[i - 1][a] + (v - points[i - 1][a]) * k / 8)); fire('pointerup', points.at(-1)); }, [points, by]);
const pressed = (page, name, on) => expect(button(page, name)).toHaveAttribute('aria-pressed', String(on));

test('a tap mirrors and opens the strip, X and Y set the direction, and the button shows it', async ({ page }) => {
  await boot(page, icon([pen('a', [[5, 5], [8, 9]])])); await button(page, 'Mirror').tap(); await expect(strip(page)).toBeVisible(); await pressed(page, X, true); await pressed(page, Y, false); await pressed(page, 'Whole icon', true); await expect(page.locator('#drawMirrorShown')).toHaveText('X');
  const { undo } = await state(page); await button(page, Y).tap(); let now = await state(page); expect(now.sym).toMatchObject({ mirror: 'y', oneSided: 'top' }); expect(now.undo).toBe(undo + 1); expect(now.d.split('M').length - 1).toBe(2); await pressed(page, X, false); await expect(page.locator('#drawMirrorShown')).toHaveText('Y');
  await button(page, 'Done').tap(); await expect(strip(page)).toBeHidden(); await expect(page.locator('#drawMirrorShown')).toHaveText('Y'); await holdMirror(page); await pressed(page, Y, true); expect((await state(page)).undo).toBe(undo + 1);
  await button(page, 'Mirror').tap(); expect((await state(page)).sym.mirror).toBe(null); await expect(strip(page)).toBeHidden(); await pressed(page, 'Mirror', false); await holdMirror(page); await button(page, Y).tap(); expect((await state(page)).sym.mirror).toBe('y'); await button(page, Y).tap(); expect((await state(page)).sym.mirror).toBe(null); await expect(strip(page)).toBeVisible();
});
test('the strip counts merged points and marks them; off keeps the halves apart, on pulls close ends in one step', async ({ page }) => {
  await boot(page, icon([pen('a', [[12, 5], [6, 9], [11.5, 14]])])); await button(page, 'Mirror').tap(); await expect(says(page)).toHaveText('1 merged, 1 close to the line'); await pressed(page, 'Merge points', false); await expect(page.locator('#gSel [data-joint="merged"]')).toHaveCount(1); await expect(page.locator('#gSel [data-joint="apart"]')).toHaveCount(1);
  const { undo } = await state(page); await button(page, 'Merge points').tap(); let now = await state(page); expect(now.pts[0][2]).toEqual([12, 14]); expect(now.undo).toBe(undo + 1); expect(now.d).toMatch(/Z$/); await expect(says(page)).toHaveText('2 points merged'); await pressed(page, 'Merge points', true);
  await button(page, 'Merge points').tap(); now = await state(page); expect(now.sym.join).toBe(false); expect(now.d.split('M').length - 1).toBe(2); expect(now.pts[0][2]).toEqual([12, 14]); await expect(says(page)).toHaveText('2 points not merged'); await expect(page.locator('#gSel [data-joint="apart"]')).toHaveCount(2);
  await button(page, 'Undo').tap(); expect((await state(page)).d).toMatch(/Z$/); await button(page, 'Done').tap(); await expect(page.locator('#gSel [data-joint]')).toHaveCount(0);
});
for (const [way, from, to, end] of [[X, [5, 6], [11.6, 6], [12, 6]], [Y, [6, 5], [6, 11.6], [6, 12]]]) test(`a line drawn close to the line lands on it with merging on and stays put with it off, ${way}`, async ({ page }) => {
  await boot(page, icon([pen('a', way === X ? [[3, 18], [8, 18]] : [[18, 3], [18, 8]])])); await button(page, 'Mirror').tap(); if (way === Y) await button(page, Y).tap(); await button(page, 'Snap grid').tap(); await button(page, 'Draw').tap();
  const last = async () => { const { pts } = await state(page); return pts.at(-1); }; await stroke(page, [from, to]); const joined = await last(); expect(joined.at(-1)).toEqual(end); await button(page, 'Undo').tap(); await button(page, 'Merge points').tap(); await stroke(page, [from, to]); const free = await last(); expect(free.at(-1)[way === X ? 0 : 1]).toBeCloseTo(11.6, 1);
});
test('the lower half of a Y mirror is touched like the real one', async ({ page }) => {
  await boot(page, icon([pen('a', [[5, 6], [19, 6]])])); await button(page, 'Mirror').tap(); await button(page, Y).tap(); await button(page, 'Object').tap(); await stroke(page, [[8, 18], [8, 16]], 'touch'); expect((await state(page)).pts[0]).toEqual([[5, 8], [19, 8]]);
});
test('Copy of shape is chosen without changing the drawing; a selected copy opens its own side', async ({ page }) => {
  await boot(page, icon([pen('a', [[5, 5], [15, 19]])])); await page.evaluate(() => { const w = window.__gw; w.setTool('select'); w.S.sel = [{ l: 0, p: [0] }]; w.refresh(true); }); await holdMirror(page); const { undo } = await state(page); await button(page, 'Copy of shape').tap(); expect((await state(page)).undo).toBe(undo); await pressed(page, X, false); await expect(button(page, 'Merge points')).toBeHidden(); await expect(button(page, 'Detach')).toBeHidden();
  await button(page, Y).tap(); expect(await page.evaluate(() => window.__gw.S.glyph.layers[0].node.children[0].array.axis)).toBe('y'); expect((await state(page)).sym?.mirror ?? null).toBe(null); await expect(button(page, 'Detach')).toBeVisible(); await button(page, 'Done').tap(); await holdMirror(page); await pressed(page, 'Copy of shape', true); await button(page, 'Whole icon').tap(); await pressed(page, Y, false);
});
test('the snap distance decides which ends land on the line, and is remembered', async ({ page }) => {
  await boot(page, icon([pen('a', [[12, 5], [6, 9], [10.8, 14]])])); await button(page, 'Mirror').tap(); const reach = strip(page).getByRole('spinbutton', { name: 'Snap distance' }); await expect(reach).toHaveValue('0.8'); await expect(says(page)).toHaveText('1 point merged'); await reach.tap(); await reach.fill('1.25'); await page.keyboard.press('Enter'); await expect(says(page)).toHaveText('1 merged, 1 close to the line'); await button(page, 'Merge points').tap(); expect((await state(page)).pts[0][2]).toEqual([12, 14]);
  await page.reload(); await page.waitForFunction(() => window.__gw?.ready); await holdMirror(page); await expect(reach).toHaveValue('1.25');
});
test('the line has a handle that turns it, to 45 degrees too, and one that moves it; Straighten puts it back', async ({ page }) => {
  await boot(page, icon([pen('a', [[4, 9], [9, 9]])])); await button(page, 'Mirror').tap(); await expect(page.locator('#gSym [data-mirror-handle]')).toHaveCount(2); const { undo } = await state(page); await stroke(page, [[12, -.3], [19.4, 4]], 'touch'); let now = await state(page); expect(now.sym.axis).toEqual({ x: 12, y: 12, angle: 45 }); expect(now.undo).toBe(undo + 1); expect(now.d).toContain('15 20'); // left at 9 became the bottom at 15
  await expect(button(page, 'Straighten')).toBeVisible(); await button(page, 'Straighten').tap(); expect((await state(page)).sym.axis).toBeUndefined(); await stroke(page, [[12, 24.3], [14, 24.3]]); now = await state(page); expect(now.sym.axis).toMatchObject({ x: 14, angle: 0 }); await button(page, 'Done').tap(); await expect(page.locator('#gSym [data-mirror-handle]')).toHaveCount(0);
});
test('a stroke past the line ends on it, also when an end is dragged past it; older points past it are not shown', async ({ page }) => {
  await boot(page, icon([pen('a', [[4, 6], [17, 6], [17, 9]])])); await button(page, 'Mirror').tap(); await button(page, 'Anchor').tap(); await stroke(page, [[6, 6]], 'touch'); expect(await page.locator('#gSel [data-anchor]').evaluateAll(all => all.map(e => e.dataset.anchor))).toEqual(['0']); expect((await state(page)).pts[0]).toHaveLength(3);
  await button(page, 'Draw').tap(); await stroke(page, [[5, 15], [15, 15]]); let now = await state(page); expect(now.pts[1].at(-1)).toEqual([12, 15]); await button(page, 'Anchor').tap(); await stroke(page, [[5, 15], [5, 19]]); now = await state(page); expect(now.pts[1][0]).toEqual([5, 19]); await stroke(page, [[5, 19], [8, 19]]); await button(page, 'Undo').tap();
});
test('a shape past the line that the reflection does not replace stays, and Mirror this shape says so', async ({ page }) => {
  await boot(page, icon([pen('body', [[4, 5], [18, 5], [18, 8], [4, 8]]), pen('handle', [[9, 14], [9, 21]])])); await button(page, 'Mirror').tap(); await button(page, Y).tap(); const { d } = await state(page); expect(d.split('M')).toHaveLength(4); // the body, its reflection, and the handle once
  await page.evaluate(() => { const w = window.__gw; w.setTool('select'); w.S.sel = [{ l: 0, p: [1] }]; w.refresh(true); }); await pressed(page, 'Mirror this shape', false); await button(page, 'Mirror this shape').tap(); await pressed(page, 'Mirror this shape', true); expect((await state(page)).d.split('M')).toHaveLength(5); await button(page, 'Undo').tap(); expect((await state(page)).d).toBe(d);
});
test('Flatten turns the mirror, a copy and a Boolean into plain shapes that look the same', async ({ page }) => {
  await boot(page, icon([pen('a', [[12, 5], [6, 9], [12, 14]]), pen('b', [[4, 18], [15, 18]])])); await button(page, 'Mirror').tap(); await button(page, 'Flatten').tap(); let now = await state(page); expect(now.sym.mirror).toBe(null); expect(now.pts).toEqual([[[12, 5], [6, 9], [12, 14], [18, 9]], [[4, 18], [20, 18]]]); await expect(strip(page)).toBeHidden(); await button(page, 'Undo').tap(); expect((await state(page)).sym.mirror).toBe('x');
  const rect = (x, more) => ({ shape: 'rect', name: 'r', x, y: 4, w: 8, h: 8, ...more }); await boot(page, icon([{ op: 'union', boolean: true, name: 'g', children: [rect(4), rect(8, { combine: 'cut' })] }])); const before = (await state(page).catch(() => null)); await page.evaluate(() => { const w = window.__gw; w.setTool('select'); w.S.sel = [{ l: 0, p: [0] }]; w.refresh(true); }); await button(page, 'Flatten').tap(); now = await state(page); expect(now.pts[0]).toHaveLength(4); expect(before).toBe(null); await expect(button(page, 'Flatten')).toBeHidden();
  await button(page, 'Undo').tap(); await button(page, 'Layers').tap(); await button(page, 'More for g').tap(); await page.locator('.draw-more').getByRole('button', { name: 'Flatten' }).tap(); expect((await state(page)).pts[0]).toHaveLength(4);
});
test('every control fits and is large enough for a finger, also upright', async ({ page }) => {
  await boot(page, icon([pen('a', [[12, 5], [6, 9], [11.5, 14]])])); for (const width of [1194, 834, 744]) { await page.setViewportSize({ width, height: width === 1194 ? 750 : 1050 }); if (await strip(page).isHidden()) await button(page, 'Mirror').tap(); const bad = await strip(page).evaluate(el => [...el.querySelectorAll('button')].filter(b => b.checkVisibility()).map(b => { const r = b.getBoundingClientRect(), room = el.getBoundingClientRect(); return [b.textContent, r.width >= 44 && r.height >= 44 && r.left >= room.left && r.right <= room.right + .5 && b.scrollWidth <= b.clientWidth + 1]; }).filter(([, ok]) => !ok)); expect(bad, String(width)).toEqual([]); }
});

// Mirror acts on what is selected and leaves the mirror of other shapes alone.
const BODY = pen('body', [[4, 4], [10, 4], [10, 10]]), HANDLE = pen('handle', [[6, 14], [8, 20]]);
const pick = (page, i) => page.evaluate(i => { const w = window.__gw; w.S.sel = i == null ? [] : [{ l: 0, p: [i] }]; w.S.anchor = null; w.S.selectedAnchors = []; w.refresh(true); }, i);
const mirrors = page => page.evaluate(() => { const { S } = window.__gw, [body, handle] = S.glyph.layers[0].node.children; return { way: S.glyph.symmetry?.mirror ?? null, only: !!S.glyph.symmetry?.only, body: !!body.mirrored, handle: !!handle.mirrored, copy: handle.array?.kind === 'mirror' ? handle.array.axis : null, bodyCopy: body.array?.axis ?? null }; });
test('Mirror on another shape gives that shape its own mirror; the first one keeps its', async ({ page }) => {
  await boot(page, icon([BODY, HANDLE])); await pick(page, 0); await button(page, 'Mirror').tap(); const first = { way: 'x', only: true, body: true, handle: false, copy: null, bodyCopy: null }; expect(await mirrors(page)).toEqual(first);
  await pick(page, 1); await expect(button(page, 'Mirror')).toHaveAttribute('aria-pressed', 'false'); await button(page, 'Mirror').tap(); expect(await mirrors(page)).toEqual({ ...first, copy: 'x' }); await expect(button(page, 'Copy of shape')).toHaveAttribute('aria-pressed', 'true'); await expect(button(page, 'Mirror')).toHaveAttribute('aria-pressed', 'true');
  await button(page, Y).tap(); expect(await mirrors(page)).toEqual({ ...first, copy: 'y' }); await button(page, 'Mirror').tap(); expect(await mirrors(page)).toEqual(first); await expect(strip(page)).toBeHidden();
  await pick(page, 0); await expect(button(page, 'Mirror')).toHaveAttribute('aria-pressed', 'true'); await button(page, 'Mirror').tap(); expect(await mirrors(page)).toMatchObject({ way: null, body: false, handle: false, copy: null });
});
test('Selected shapes adds to the mirror, and Mirror takes only the selected shape out again', async ({ page }) => {
  await boot(page, icon([BODY, HANDLE])); await pick(page, 0); await button(page, 'Mirror').tap(); await button(page, 'Done').tap(); await pick(page, 1); await holdMirror(page); await expect(button(page, 'Copy of shape')).toHaveAttribute('aria-pressed', 'true'); expect((await mirrors(page)).copy).toBe(null);
  await page.locator('[data-mirror-of="some"]').tap(); expect(await mirrors(page)).toEqual({ way: 'x', only: true, body: true, handle: true, copy: null, bodyCopy: null }); await expect(button(page, '2 shapes')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Done').tap(); await button(page, 'Mirror').tap(); expect(await mirrors(page)).toEqual({ way: 'x', only: true, body: true, handle: false, copy: null, bodyCopy: null });
});
test('while the strip is open, selecting another shape makes the strip about that shape', async ({ page }) => {
  await boot(page, icon([BODY, HANDLE])); await pick(page, 0); await button(page, 'Mirror').tap(); await expect(button(page, '1 shape')).toHaveAttribute('aria-pressed', 'true'); await pick(page, 1); await expect(button(page, 'Copy of shape')).toHaveAttribute('aria-pressed', 'true');
  await button(page, Y).tap(); expect(await mirrors(page)).toEqual({ way: 'x', only: true, body: true, handle: false, copy: 'y', bodyCopy: null }); await pick(page, 0); await expect(button(page, '1 shape')).toHaveAttribute('aria-pressed', 'true');
  await pick(page, null); await button(page, 'Done').tap(); await button(page, 'Mirror').tap(); expect(await mirrors(page)).toMatchObject({ way: null, copy: 'y' }); // nothing selected: the mirror of the icon, and the copy is the handle's own
});
