import { test, expect } from '@playwright/test';

// TOUCH-02 step 5: Erase and Array in the draw layout.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const pen = (name, pts, closed = false) => ({ shape: 'pen', name, closed, pts: pts.map(([x, y]) => ({ x, y })) });
const LINE = pen('line', [[3, 6], [21, 6]]), BOX = pen('box', [[5, 10], [19, 10], [19, 20], [5, 20]], true), DOT = { shape: 'circle', name: 'dot', cx: 5, cy: 5, r: 1.5 };
const icon = (children, more = {}, paints = []) => ({ name: 'one', group: 'Shapes', weight: 1.6, layers: children.map((node, i) => ({ id: `l${i}`, name: node.name, paint: paints[i] || 'stroke', node: { op: 'union', children: [node] } })), ...more });
async function boot(page, source = icon([LINE, BOX])) {
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 'c.json', 'replace'); window.__gw.loadGlyph(0); }, source);
}
const button = (page, name) => page.getByRole('button', { name, exact: true });
const at = (page, x, y) => page.evaluate(([x, y]) => { const p = new DOMPoint(x, y).matrixTransform(document.querySelector('#canvas').getScreenCTM()); return [p.x, p.y]; }, [x, y]);
const tap = async (page, x, y) => page.touchscreen.tap(...await at(page, x, y));
/** a stroke through points in icon units; end: 'pointerup', 'pointercancel' or null to stay down */
async function stroke(page, type, points, end = 'pointerup') {
  const path = []; for (const [i, p] of points.entries()) { if (i) for (let k = 1; k < 5; k++) path.push([0, 1].map(j => points[i - 1][j] + (p[j] - points[i - 1][j]) * k / 5)); path.push(p); }
  const screen = []; for (const p of path) screen.push(await at(page, ...p));
  await page.evaluate(([type, screen, end]) => {
    const cv = document.querySelector('#canvas'), fire = (name, [x, y]) => cv.dispatchEvent(new PointerEvent(name, { bubbles: true, cancelable: true, pointerId: type === 'pen' ? 7 : 9, pointerType: type, isPrimary: true, button: name === 'pointermove' ? -1 : 0, buttons: name === 'pointerup' ? 0 : 1, clientX: x, clientY: y }));
    cv.setPointerCapture = () => {}; fire('pointerdown', screen[0]); for (const p of screen.slice(1)) fire('pointermove', p); if (end) fire(end, screen.at(-1));
  }, [type, screen, end]);
}
const state = page => page.evaluate(() => { const { S } = window.__gw; return { nodes: S.glyph.layers.map(l => l.node.children.map(n => n.name)), arrays: S.glyph.layers.map(l => l.node.children.map(n => n.array ?? null)), first: S.glyph.layers[0].node.children[0], d: S.resolved.map(r => r.d), undo: S.undo.length, sel: S.sel, json: JSON.stringify(S.glyph) }; });

test('the Pencil rubs a gap into a line: red while it is down, one undo step, and undo brings it back', async ({ page }) => {
  await boot(page); await button(page, 'Erase').tap(); await expect(button(page, 'Erase')).toHaveAttribute('aria-pressed', 'true'); const before = await state(page);
  await stroke(page, 'pen', [[12, 4], [12, 8]], null); await expect(page.locator('#gErase [data-erase="line"]')).toHaveCount(1); await expect(page.locator('#gErase [data-erase="size"]')).toHaveCount(1); expect((await state(page)).json).toBe(before.json);
  await page.evaluate(() => document.querySelector('#canvas').dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7, pointerType: 'pen' })));
  const now = await state(page); expect(now.nodes).toEqual([['line 1', 'line 2'], ['box']]); expect(now.undo).toBe(before.undo + 1); await expect(page.locator('#gErase > *')).toHaveCount(0);
  await button(page, 'Undo').tap(); expect((await state(page)).json).toBe(before.json);
});

test('a cancelled rub and a rub over nothing change nothing', async ({ page }) => {
  await boot(page); await button(page, 'Erase').tap(); const before = await state(page);
  await stroke(page, 'pen', [[12, 4], [12, 8]], 'pointercancel'); await stroke(page, 'pen', [[2, 14], [2, 17]]); const now = await state(page); expect(now.json).toBe(before.json); expect(now.undo).toBe(before.undo); await expect(page.locator('#gErase > *')).toHaveCount(0);
});

test('with Erase a finger only selects', async ({ page }) => {
  await boot(page); await button(page, 'Erase').tap(); const before = await state(page); await tap(page, 12, 6); const now = await state(page); expect(now.json).toBe(before.json); expect(now.sel).toEqual([{ l: 0, p: [0] }]);
});

test('rubbing a solid adds a cut that the Layers panel shows and can switch off', async ({ page }) => {
  await boot(page, icon([LINE, BOX], {}, ['stroke', 'fill'])); await button(page, 'Erase').tap(); const before = await state(page); await stroke(page, 'pen', [[10, 15], [14, 15]], null); await expect(page.locator('#gErase [data-erase="area"]')).toHaveCount(1); await page.evaluate(() => document.querySelector('#canvas').dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7, pointerType: 'pen' })));
  expect((await state(page)).nodes[1]).toEqual(['Erased box']); await button(page, 'Layers').tap(); await expect(page.getByRole('button', { name: 'Eraser: Cut' })).toBeVisible(); await button(page, 'Hide Eraser').tap(); expect((await state(page)).d[1]).toBe(before.d[1]);
});

test('erasing in the mirrored half changes the real shape', async ({ page }) => {
  await boot(page, icon([pen('side', [[4, 4], [4, 20]])])); await button(page, 'Mirror').tap(); await button(page, 'Erase').tap(); await stroke(page, 'pen', [[18, 12], [22, 12]]); const now = await state(page); expect(now.nodes).toEqual([['side 1', 'side 2']]); expect(now.d[0].match(/M/g).length).toBe(4);
});

test('Array repeats the selection; the strip changes it, Remove takes it away', async ({ page }) => {
  await boot(page, icon([DOT, BOX])); await button(page, 'Object').tap(); await tap(page, 5, 3.5); const before = await state(page); await button(page, 'Array').tap(); let now = await state(page); expect(now.arrays[0][0]).toMatchObject({ kind: 'row', count: 3, spacing: 4.5, angle: 0 }); expect(now.d[0].match(/M/g).length).toBe(3); expect(now.undo).toBe(before.undo + 1);
  await expect(page.locator('#gSel [data-copy]')).toHaveCount(2); await button(page, 'More: Count').tap(); await button(page, 'Less: Spacing').tap(); now = await state(page); expect(now.arrays[0][0]).toMatchObject({ count: 4, spacing: 4 }); await expect(page.locator('#draw-count')).toHaveText('4');
  await button(page, 'Grid').tap(); await expect(button(page, 'More: Rows')).toBeVisible(); expect((await state(page)).d[0].match(/M/g).length).toBe(8);
  await button(page, 'Around').tap(); await expect(button(page, 'More: Rows')).toBeHidden(); await expect(page.locator('#draw-sweep')).toHaveText('360°'); expect((await state(page)).d[0].match(/M/g).length).toBe(4);
  await button(page, 'Done').tap(); await expect(page.locator('#drawArray')).toBeHidden(); expect((await state(page)).arrays[0][0].kind).toBe('around'); await button(page, 'Array').tap(); await expect(page.locator('#drawArray')).toBeVisible(); await button(page, 'Remove').tap(); expect((await state(page)).d).toEqual(before.d); expect((await state(page)).arrays[0]).toEqual([null]);
});

test('a copy is tapped and dragged like the original, and Erase on it changes them all', async ({ page }) => {
  await boot(page, icon([{ ...DOT, cx: 12, cy: 4, array: { kind: 'around', count: 4, rows: 2, spacing: 4, angle: 0, sweep: 360, x: 12, y: 12 } }])); await button(page, 'Object').tap(); await tap(page, 20, 12); expect((await state(page)).sel).toEqual([{ l: 0, p: [0] }]);
  await stroke(page, 'touch', [[20, 12], [18, 12]]); let now = await state(page); expect([now.first.cx, now.first.cy]).toEqual([12, 6]); // the copy at the right moved in, so the original at the top moved down
  await button(page, 'Anchor').tap(); await tap(page, 12, 18); expect((await state(page)).sel).toEqual([{ l: 0, p: [0] }]);
  await button(page, 'Erase').tap(); await stroke(page, 'pen', [[18, 13.5]]); now = await state(page); expect(now.first.shape).toBe('pen'); expect(now.d[0].match(/M/g).length).toBe(4); expect(now.d[0]).not.toContain('Z');
});

test('the handle of a row sets spacing and direction in one step', async ({ page }) => {
  await boot(page, icon([DOT, BOX])); await button(page, 'Object').tap(); await tap(page, 5, 3.5); await button(page, 'Array').tap(); const { undo } = await state(page); await expect(page.locator('[data-array-handle]')).toHaveCount(1); await stroke(page, 'touch', [[9.5, 5], [5, 11]]); const now = await state(page); expect(now.arrays[0][0]).toMatchObject({ spacing: 6, angle: 90 }); expect(now.undo).toBe(undo + 1); await expect(button(page, 'Vertical')).toHaveAttribute('aria-pressed', 'true');
});

test('the strip closes when something else is selected, and undo keeps it in step', async ({ page }) => {
  await boot(page, icon([DOT, BOX])); await button(page, 'Object').tap(); await tap(page, 5, 3.5); await button(page, 'Array').tap(); await button(page, 'More: Count').tap(); await button(page, 'Undo').tap(); expect((await state(page)).arrays[0][0].count).toBe(3); await tap(page, 5, 15); await expect(page.locator('#drawArray')).toBeHidden(); expect((await state(page)).arrays[1]).toEqual([null]);
});

test('the rail and the strip fit in both orientations, every control at least 44 px, and the strip does not cover the canvas', async ({ page }) => {
  for (const viewport of [{ width: 1194, height: 750 }, { width: 834, height: 1110 }]) {
    await page.setViewportSize(viewport); await boot(page, icon([DOT, BOX])); await button(page, 'Object').tap(); await tap(page, 5, 3.5); await button(page, 'Array').tap();
    for (const kind of ['Linear', 'Grid', 'Around']) { await button(page, kind).tap(); expect(await page.locator(':is(#drawArray, .draw-rail, #drawSelection) button:visible').evaluateAll(all => all.filter(b => { const r = b.getBoundingClientRect(); return r.width < 43.9 || r.height < 43.9 || r.right > innerWidth + .1 || r.bottom > innerHeight || r.top < 52; }).map(b => b.textContent + b.getAttribute('aria-label')))).toEqual([]); expect(await page.locator('#drawArray').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true); }
    const strip = await page.locator('#drawArray').boundingBox(), art = await page.locator('#canvas').boundingBox(); expect(art.y + art.height).toBeLessThanOrEqual(strip.y + 1);
  }
});

test('shapes moved together take the middle of an Around array along', async ({ page }) => {
  await boot(page, icon([{ ...DOT, cx: 12, cy: 4, array: { kind: 'around', count: 4, rows: 2, spacing: 4, angle: 0, sweep: 360, x: 12, y: 12 } }, BOX]));
  await button(page, 'Object').tap(); await page.evaluate(() => { const { S } = window.__gw; S.sel = [{ l: 0, p: [0] }, { l: 1, p: [0] }]; window.__gw.refresh(true); });
  await page.locator('#canvas').focus(); await page.keyboard.press('ArrowRight'); const { first, arrays } = await state(page); expect(first.cx).toBeGreaterThan(12); expect(arrays[0][0]).toMatchObject({ x: first.cx, y: 12 });
});
