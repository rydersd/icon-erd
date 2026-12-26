import { test, expect } from '@playwright/test';

// A mirror belongs to one layer or group: each has its own line, and an Array repeats the mirrored result.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const pen = (name, pts, more = {}) => ({ shape: 'pen', name, closed: false, pts: pts.map(([x, y]) => ({ x, y })), ...more });
const icon = (children, more = {}) => ({ name: 'one', group: 'Shapes', weight: 1, layers: children.map((node, i) => ({ id: `l${i}`, name: node.name, paint: 'stroke', node: { op: 'union', children: [node] } })), ...more });
const BODY = pen('body', [[5, 4], [5, 9]]), HANDLE = pen('handle', [[7, 14], [7, 20]]), WHOLE = { symmetry: { mirror: 'x', rotate: 1, oneSided: 'left', settled: true } };
const button = (page, name) => page.getByRole('button', { name, exact: true }), strip = page => page.getByRole('group', { name: 'Mirror options' }), about = page => page.locator('#drawMirrorOf'), says = page => page.locator('#drawMirrorCount'), X = 'X: left and right', Y = 'Y: top and bottom';
const pressed = (page, name, on) => expect(button(page, name)).toHaveAttribute('aria-pressed', String(on));
async function boot(page, source = icon([BODY, HANDLE])) {
  await page.addInitScript(() => localStorage.setItem('gw-draw-snap', JSON.stringify({ step: 1, on: false }))); await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 'm.json', 'replace'); window.__gw.loadGlyph(0); }, source);
}
const pick = (page, ...layers) => page.evaluate(layers => { const w = window.__gw; w.setTool('select'); w.S.sel = layers.map(l => ({ l, p: [0] })); w.S.anchor = null; w.S.selectedAnchors = []; w.refresh(true); }, layers);
/** the mirrors in the recipe, and where every line of each layer is drawn as [left, top, right, bottom] */
const state = page => page.evaluate(() => {
  const { S } = window.__gw, r = v => Math.round(v * 100) / 100, probe = document.createElementNS('http://www.w3.org/2000/svg', 'path'); document.querySelector('#canvas').append(probe);
  const boxes = S.resolved.map(({ d }) => (d.match(/M[^M]*/g) || []).map(part => { probe.setAttribute('d', part); const b = probe.getBBox(); return [r(b.x), r(b.y), r(b.x + b.width), r(b.y + b.height)]; }).sort((a, b) => a[1] - b[1] || a[0] - b[0])); probe.remove();
  const nodes = S.glyph.layers.map(layer => layer.node.children[0]); return { icon: S.glyph.symmetry?.mirror ?? null, own: nodes.map(n => n.symmetry?.mirror ?? null), axis: nodes.map(n => n.symmetry?.axis ?? null), nodes, boxes, undo: S.undo.length, sel: S.sel, counts: S.glyph.layers.map(layer => layer.node.children.length) };
});
const drag = (page, from, to, by = 'touch') => page.evaluate(([from, to, by]) => { const cv = document.querySelector('#canvas'), m = cv.getScreenCTM(); cv.setPointerCapture = () => {}; const fire = (type, [x, y]) => { const q = new DOMPoint(x, y).matrixTransform(m); cv.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 9, pointerType: by, isPrimary: true, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1, clientX: q.x, clientY: q.y })); }; fire('pointerdown', from); for (let k = 1; k <= 8; k++) fire('pointermove', from.map((v, i) => v + (to[i] - v) * k / 8)); fire('pointerup', to); }, [from, to, by]);
const BOTH = [[5, 4, 5, 9], [19, 4, 19, 9]];

test('Mirror acts on the selected layer only, and two layers have a mirror each', async ({ page }) => {
  await boot(page); await pick(page, 0); await button(page, 'Mirror').tap(); await expect(strip(page)).toBeVisible(); await expect(about(page)).toHaveText('body'); let now = await state(page); expect([now.icon, now.own]).toEqual([null, ['x', null]]); expect(now.boxes).toEqual([BOTH, [[7, 14, 7, 20]]]);
  await pick(page, 1); await pressed(page, 'Mirror', false); await button(page, 'Mirror').tap(); await expect(about(page)).toHaveText('handle'); const { undo } = now = await state(page); expect(now.own).toEqual(['x', 'x']); await button(page, Y).tap(); now = await state(page); expect([now.icon, now.own, now.undo]).toEqual([null, ['x', 'y'], undo + 1]); expect(now.boxes).toEqual([BOTH, [[7, 4, 7, 10], [7, 14, 7, 20]]]);
  await button(page, 'Mirror').tap(); expect((await state(page)).own).toEqual(['x', null]); await expect(strip(page)).toBeHidden(); await pick(page, 0); await pressed(page, 'Mirror', true); await expect(page.locator('#drawMirrorShown')).toHaveText('X');
  await page.reload(); await page.waitForFunction(() => window.__gw?.ready); now = await state(page); expect(now.own).toEqual(['x', null]); expect(now.boxes[0]).toEqual(BOTH);
});
test('with nothing selected Mirror is about the whole icon; a layer that is changed gets its own and the rest stays', async ({ page }) => {
  await boot(page); await pick(page); await button(page, 'Mirror').tap(); await expect(about(page)).toHaveText('Whole icon'); let now = await state(page); expect([now.icon, now.own]).toEqual(['x', [null, null]]); const shown = now.boxes; expect(shown).toEqual([BOTH, [[7, 14, 7, 20], [17, 14, 17, 20]]]);
  await pick(page, 1); await pressed(page, 'Mirror', true); await expect(about(page)).toHaveText('handle'); await button(page, Y).tap(); now = await state(page); expect([now.icon, now.own]).toEqual(['x', [null, 'y']]); expect(now.boxes).toEqual([BOTH, [[7, 4, 7, 10], [7, 14, 7, 20]]]);
  await button(page, 'Undo').tap(); expect((await state(page)).boxes).toEqual(shown); await pick(page, 1); await button(page, 'Mirror').tap(); now = await state(page); expect([now.icon, now.own]).toEqual(['x', [null, null]]); expect(now.boxes).toEqual([BOTH, [[7, 14, 7, 20]]]);
});
test('several selected layers each get a mirror on the same line', async ({ page }) => {
  await boot(page); await pick(page, 0, 1); await button(page, 'Mirror').tap(); await expect(about(page)).toHaveText('2 layers'); let now = await state(page); expect(now.own).toEqual(['x', 'x']); expect(now.boxes).toEqual([BOTH, [[7, 14, 7, 20], [17, 14, 17, 20]]]); await drag(page, [12, 24.3], [13, 24.3]); now = await state(page); expect(now.axis.map(a => a.x)).toEqual([13, 13]); expect(now.boxes[0][1]).toEqual([21, 4, 21, 9]);
});
test('each line is moved, turned and straightened by itself', async ({ page }) => {
  await boot(page); await pick(page, 0); await button(page, 'Mirror').tap(); await pick(page, 1); await button(page, 'Mirror').tap(); await expect(page.locator('#gSym [data-mirror-handle]')).toHaveCount(2); const { undo } = await state(page);
  await drag(page, [12, 24.3], [10, 24.3]); let now = await state(page); expect(now.undo).toBe(undo + 1); expect(now.axis[0]?.x ?? 12).toBe(12); expect(now.axis[1].x).toBe(10); expect(now.boxes).toEqual([BOTH, [[7, 14, 7, 20], [13, 14, 13, 20]]]);
  await button(page, 'Straighten').tap(); expect((await state(page)).boxes[1]).toEqual([[7, 14, 7, 20], [17, 14, 17, 20]]); await drag(page, [12, -.3], [19.4, 4]); now = await state(page); expect(now.axis[1].angle).toBe(45); expect(now.axis[0]?.angle || 0).toBe(0); expect(now.boxes[0]).toEqual(BOTH);
});
test('moving a layer takes its mirror along, from either half', async ({ page }) => {
  await boot(page); await pick(page, 0); await button(page, 'Mirror').tap(); await button(page, 'Done').tap(); await drag(page, [5, 6.5], [6, 8.5]); expect((await state(page)).boxes[0]).toEqual([[6, 6, 6, 11], [20, 6, 20, 11]]); await drag(page, [20, 8.5], [18, 8.5]); expect((await state(page)).boxes[0]).toEqual([[4, 6, 4, 11], [18, 6, 18, 11]]);
});
test('points are edited on both halves, and the line stays', async ({ page }) => {
  await boot(page); await pick(page, 0); await button(page, 'Mirror').tap(); await button(page, 'Done').tap(); await button(page, 'Anchor').tap(); await drag(page, [19, 9], [17, 11], 'pen'); const now = await state(page); expect(now.nodes[0].pts.map(p => [p.x, p.y])).toEqual([[5, 4], [7, 11]]); expect(now.axis[0]?.x ?? 12).toBe(12);
});
test('an Array repeats the mirrored pair, and no copy is folded or cut', async ({ page }) => {
  await boot(page); await pick(page, 0); await button(page, 'Mirror').tap(); await button(page, 'Array').tap(); expect((await state(page)).nodes[0].array.spacing).toBe(15.5); await page.evaluate(() => { const w = window.__gw, node = w.S.glyph.layers[0].node.children[0]; node.array = { ...node.array, kind: 'row', count: 3, spacing: 6, angle: 90 }; w.commit(); w.refresh(true); }); const now = await state(page); expect(now.own[0]).toBe('x');
  expect(now.boxes[0]).toEqual([4, 10, 16].flatMap(y => [[5, y, 5, y + 5], [19, y, 19, y + 5]])); await button(page, 'Mirror').tap(); expect((await state(page)).own[0]).toBe('x'); await button(page, 'Mirror').tap(); expect((await state(page)).boxes[0]).toEqual([4, 10, 16].map(y => [5, y, 5, y + 5]));
});
test('an Array on a shape of a mirrored icon keeps its copies whole and in place', async ({ page }) => {
  await boot(page, icon([pen('dash', [[3, 4], [3, 9]]), HANDLE], WHOLE)); await pick(page, 0); expect((await state(page)).boxes[0]).toEqual([[3, 4, 3, 9], [21, 4, 21, 9]]); await button(page, 'Array').tap(); await page.evaluate(() => { const w = window.__gw, node = w.S.glyph.layers[0].node.children[0]; node.array = { ...node.array, kind: 'row', count: 3, spacing: 4, angle: 0 }; w.commit(); w.refresh(true); });
  let now = await state(page); expect([now.icon, now.own]).toEqual(['x', ['x', null]]); expect(now.boxes[0]).toEqual([3, 7, 11, 21, 25, 29].map(x => [x, 4, x, 9])); await button(page, 'Mirror').tap(); await button(page, 'Mirror').tap(); now = await state(page); expect(now.own).toEqual([null, null]); expect(now.boxes).toEqual([[3, 7, 11].map(x => [x, 4, x, 9]), [[7, 14, 7, 20], [17, 14, 17, 20]]]);
});
test('Cut at the line is on to begin with; off shows both halves whole, for shapes that cross, and Detach frees the copy', async ({ page }) => {
  await boot(page, icon([pen('blade', [[5, 3], [15, 19]])])); await pick(page, 0); await button(page, 'Mirror').tap(); await pressed(page, 'Cut at the line', true); await expect(button(page, 'Detach')).toBeHidden(); expect((await state(page)).boxes[0].every(([left, , right]) => right <= 12.01 || left >= 11.99 || left === 5 && right === 19)).toBe(true);
  await button(page, 'Cut at the line').tap(); let now = await state(page); expect(now.boxes[0]).toEqual([[5, 3, 15, 19], [9, 3, 19, 19]]); await expect(button(page, 'Merge points')).toBeHidden(); await button(page, 'Detach').tap(); now = await state(page); expect(now.counts).toEqual([2]); expect(now.own).toEqual([null]); expect(now.boxes[0]).toEqual([[5, 3, 15, 19], [9, 3, 19, 19]]); expect(now.sel).toEqual([{ l: 0, p: [1] }]);
});
test('points merge on the line of a layer: counted, switched off, and an end that comes close lands on it', async ({ page }) => {
  await boot(page, icon([pen('arch', [[9, 5], [4, 9], [8.6, 14]]), HANDLE])); await pick(page, 0); await button(page, 'Mirror').tap(); await drag(page, [12, 24.3], [9, 24.3]); await expect(says(page)).toHaveText('1 merged, 1 close to the line'); await button(page, 'Merge points').tap(); let now = await state(page); expect(now.nodes[0].pts[2]).toMatchObject({ x: 9, y: 14 }); expect(now.boxes[0]).toHaveLength(1); await expect(says(page)).toHaveText('2 points merged');
  await button(page, 'Merge points').tap(); expect((await state(page)).boxes[0]).toHaveLength(2); await button(page, 'Merge points').tap(); await button(page, 'Done').tap(); await button(page, 'Anchor').tap(); await drag(page, [9, 14], [8, 17], 'pen'); await drag(page, [8, 17], [8.7, 15.5], 'pen'); expect((await state(page)).nodes[0].pts[2]).toMatchObject({ x: 9, y: 15.5 });
});
test('a copy from before opens as it was, and becomes a mirror of the layer when it is changed', async ({ page }) => {
  await boot(page, icon([pen('blade', [[5, 3], [15, 19]], { array: { kind: 'mirror', count: 2, axis: 'x', x: 12, y: 12 } }), HANDLE])); const crossed = [[5, 3, 15, 19], [9, 3, 19, 19]]; await pick(page, 0); expect((await state(page)).boxes[0]).toEqual(crossed); await pressed(page, 'Mirror', true); await expect(button(page, 'Array')).toBeEnabled(); await button(page, 'Array').tap();
  let now = await state(page); expect(now.own[0]).toBe('x'); expect(now.nodes[0].array.kind).toBe('row'); expect(now.boxes[0]).toHaveLength(6); await button(page, 'Undo').tap(); expect((await state(page)).boxes[0]).toEqual(crossed); await pick(page, 0); await button(page, 'Mirror').tap(); now = await state(page); expect(now.boxes[0]).toEqual([[5, 3, 15, 19]]); expect(now.nodes[0].array).toBeUndefined();
});
test('an icon whose mirror was for some shapes only: a change to one of them leaves the others', async ({ page }) => {
  await boot(page, icon([{ ...BODY, mirrored: true }, { ...HANDLE, mirrored: true }, pen('base', [[3, 22], [9, 22]])], { symmetry: { ...WHOLE.symmetry, only: true } })); const before = (await state(page)).boxes; expect(before[2]).toEqual([[3, 22, 9, 22]]); await pick(page, 1); await button(page, 'Mirror').tap(); let now = await state(page); expect(now.boxes).toEqual([before[0], [[7, 14, 7, 20]], before[2]]);
  await button(page, 'Mirror').tap(); await button(page, Y).tap(); now = await state(page); expect(now.own).toEqual([null, 'y', null]); expect(now.boxes[0]).toEqual(before[0]);
});
test('the line of a turned shape stands upright on the canvas', async ({ page }) => {
  await boot(page, icon([pen('bar', [[4, 6.5], [9, 6.5]], { transform: { rotate: 90, origin: [6.5, 6.5] } })])); await pick(page, 0); expect((await state(page)).boxes[0]).toEqual([[6.5, 4, 6.5, 9]]); await button(page, 'Mirror').tap(); expect((await state(page)).boxes[0]).toEqual([[6.5, 4, 6.5, 9], [17.5, 4, 17.5, 9]]); await button(page, Y).tap(); expect((await state(page)).boxes[0]).toEqual([[6.5, 4, 6.5, 9], [6.5, 15, 6.5, 20]]);
});
test('Flatten makes both halves real shapes that look the same', async ({ page }) => {
  await boot(page); await pick(page, 0); await button(page, 'Mirror').tap(); await strip(page).getByRole('button', { name: 'Flatten' }).tap(); const now = await state(page); expect(now.own).toEqual([null, null]); expect(now.counts[0]).toBe(2); expect(now.boxes[0]).toEqual(BOTH);
});
test('every control of the strip fits and is large enough for a finger, and a change is drawn within 60 ms', async ({ page }) => {
  await boot(page, icon([pen('arch', [[12, 5], [6, 9], [11.5, 14]])])); await pick(page, 0); await button(page, 'Mirror').tap();
  for (const width of [1376, 1194, 1032, 834, 744]) { await page.setViewportSize({ width, height: width > 1100 ? 750 : 1050 }); const bad = await strip(page).evaluate(el => [...el.querySelectorAll('button')].filter(b => b.checkVisibility()).map(b => { const r = b.getBoundingClientRect(), room = el.getBoundingClientRect(); return [b.textContent, r.width >= 44 && r.height >= 44 && r.left >= room.left && r.right <= room.right + .5 && r.bottom <= room.bottom + .5 && b.scrollWidth <= b.clientWidth + 1]; }).filter(([, ok]) => !ok)); expect(bad, String(width)).toEqual([]); }
  const took = await page.evaluate(() => { const t = performance.now(); document.querySelector('[data-mirror-way="y"]').click(); return performance.now() - t; }); expect(took).toBeLessThan(60);
});
test('an Array on a shape of a mirrored icon does not change its look, whatever the mirror of the icon is', async ({ page }) => {
  const cross = pen('cross', [[5, 3], [15, 9]]), key = boxes => boxes[0].map(String).sort(), one = async () => { await page.evaluate(() => { const w = window.__gw, item = w.S.glyph.layers[0].node.children[0]; (item.array ? item : item.children?.[0] || item).array = null; delete item.array; w.commit(); w.refresh(true); }); return key((await state(page)).boxes); };
  for (const symmetry of [{ mirror: 'x', rotate: 1 }, { mirror: 'xy', rotate: 1 }, { mirror: null, rotate: 3 }, { mirror: 'x', rotate: 1, join: false }]) { await boot(page, icon([cross, HANDLE], { symmetry })); await pick(page, 0); const before = key((await state(page)).boxes); await button(page, 'Array').tap(); expect(await one(), JSON.stringify(symmetry)).toEqual(before); }
});
test('the strip tells the truth about a shape in a mirror that does not cut, and Y does not cut it', async ({ page }) => {
  await boot(page, icon([pen('cross', [[5, 3], [15, 9]]), HANDLE], { symmetry: { mirror: 'x', rotate: 1 } })); await pick(page, 0); const at = await button(page, 'Mirror').boundingBox(); await page.mouse.move(at.x + 20, at.y + 20); await page.mouse.down(); await page.waitForTimeout(650); await page.mouse.up(); await expect(strip(page)).toBeVisible(); await expect(about(page)).toHaveText('cross');
  await pressed(page, 'Cut at the line', false); await expect(button(page, 'Merge points')).toBeHidden(); await button(page, Y).tap(); const now = await state(page); expect(now.own).toEqual(['y', null]); expect(now.boxes[0]).toEqual([[5, 3, 15, 9], [5, 15, 15, 21]]);
});
test('Straighten is there only while the line is off, also for a turned layer', async ({ page }) => {
  await boot(page, icon([{ ...BODY, transform: { rotate: 90, origin: [8, 8] } }])); await pick(page, 0); await button(page, 'Mirror').tap(); await expect(button(page, 'Straighten')).toBeHidden(); await drag(page, [12, 24.3], [10, 24.3]); await expect(button(page, 'Straighten')).toBeVisible(); await button(page, 'Straighten').tap(); await expect(button(page, 'Straighten')).toBeHidden();
});
test('a layer whose mirror was turned off is in the mirror of the whole icon when that comes later', async ({ page }) => {
  await boot(page); await pick(page, 0); await button(page, 'Mirror').tap(); await button(page, 'Mirror').tap(); await pick(page); await button(page, 'Mirror').tap(); expect((await state(page)).boxes).toEqual([BOTH, [[7, 14, 7, 20], [17, 14, 17, 20]]]);
});
test('the part that a mirror cuts away cannot be tapped', async ({ page }) => {
  await boot(page, icon([pen('blade', [[5, 3], [15, 19]])])); await pick(page, 0); await button(page, 'Mirror').tap(); await button(page, 'Done').tap(); await pick(page); await drag(page, [14.6, 18.4], [14.6, 18.4]); expect((await state(page)).sel).toEqual([]); await drag(page, [6, 4.6], [6, 4.6]); expect((await state(page)).sel).toHaveLength(1);
});
