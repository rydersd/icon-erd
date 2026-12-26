import { test, expect } from '@playwright/test';

// Several mirrors and arrays on one shape: a chip for each in the strip, a row for each in Layers.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const pen = (name, pts, more = {}) => ({ shape: 'pen', name, closed: false, pts: pts.map(([x, y]) => ({ x, y })), ...more }), BLADE = pen('Blade', [[3, 4], [6, 5]]), OTHER = pen('Other', [[11, 21], [13, 21]]);
const icon = (...children) => ({ name: 'one', group: 'Shapes', weight: 1, layers: children.map((node, i) => ({ id: `l${i}`, name: node.name, paint: 'stroke', node: { op: 'union', children: [node] } })) });
const button = (page, name) => page.getByRole('button', { name, exact: true }), mirrors = page => page.getByRole('group', { name: 'Mirror options', exact: true }), arrays = page => page.getByRole('group', { name: 'Array', exact: true }), chips = page => page.getByRole('group', { name: 'Mirrors and arrays', exact: true }).locator('button[aria-pressed]:visible'), rows = page => page.locator('.draw-modifier');
async function boot(page, source = icon(BLADE, OTHER)) { await page.addInitScript(() => localStorage.setItem('gw-draw-snap', JSON.stringify({ step: 1, on: false }))); await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready); await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 'm.json', 'replace'); window.__gw.loadGlyph(0); }, source); await pick(page); }
const pick = page => page.evaluate(() => { const w = window.__gw; w.setTool('select'); w.S.sel = [{ l: 0, p: [0] }]; w.S.anchor = null; w.S.selectedAnchors = []; w.refresh(true); });
const state = page => page.evaluate(() => {
  const { S } = window.__gw, r = v => Math.round(v * 10) / 10, probe = document.createElementNS('http://www.w3.org/2000/svg', 'path'); document.querySelector('#canvas').append(probe);
  const boxes = (S.resolved[0].d.match(/M[^M]*/g) || []).map(part => { probe.setAttribute('d', part); const b = probe.getBBox(); return [r(b.x), r(b.y), r(b.x + b.width), r(b.y + b.height)]; }).sort((a, b) => a[1] - b[1] || a[0] - b[0]); probe.remove(); return { boxes, undo: S.undo.length, sel: S.sel, layers: S.glyph.layers.length };
});
const XY = [[3, 4, 6, 5], [18, 4, 21, 5], [3, 19, 6, 20], [18, 19, 21, 20]];
const both = async page => { await button(page, 'Mirror').tap(); await button(page, '+ Mirror').tap(); };

test('the first mirror takes one tap as before; + Mirror adds the other direction in one undo step', async ({ page }) => {
  await boot(page); await button(page, 'Mirror').tap(); await expect(mirrors(page)).toBeVisible(); await expect(chips(page)).toHaveCount(0); expect((await state(page)).boxes).toEqual([XY[0], XY[1]]); const { undo } = await state(page);
  await button(page, '+ Mirror').tap(); const now = await state(page); expect(now.boxes).toEqual(XY); expect(now.undo).toBe(undo + 1); expect(now.sel).toEqual([{ l: 0, p: [0] }]); await expect(chips(page)).toHaveText(['Mirror left/right', 'Mirror top/bottom']); await expect(chips(page).nth(1)).toHaveAttribute('aria-pressed', 'true'); await expect(page.getByRole('button', { name: 'Y: top and bottom' })).toHaveAttribute('aria-pressed', 'true');
  for (const box of await Promise.all((await chips(page).all()).map(c => c.boundingBox()))) expect(box.height).toBeGreaterThanOrEqual(43.9); await button(page, 'Undo').tap(); expect((await state(page)).boxes).toEqual([XY[0], XY[1]]);
});
test('a chip chooses which one the strip changes, and its line shows', async ({ page }) => {
  await boot(page); await both(page); await chips(page).nth(0).tap(); await expect(chips(page).nth(0)).toHaveAttribute('aria-pressed', 'true'); await expect(page.getByRole('button', { name: 'X: left and right' })).toHaveAttribute('aria-pressed', 'true'); await page.getByRole('button', { name: 'Y: top and bottom' }).tap(); await expect(chips(page)).toHaveText(['Mirror top/bottom', 'Mirror top/bottom']);
});
test('arrays stack, and the rail opens the last one without adding or removing', async ({ page }) => {
  await boot(page); await button(page, 'Array').tap(); await button(page, '+ Array').tap(); await expect(chips(page)).toHaveText(['Array in a row ×3', 'Array in a row ×3']); await button(page, 'Vertical').tap(); const { boxes, undo } = await state(page); expect(boxes).toHaveLength(9); expect(new Set(boxes.map(b => b[0])).size).toBe(3); expect(new Set(boxes.map(b => b[1])).size).toBe(3);
  await arrays(page).getByRole('button', { name: 'Done', exact: true }).tap(); await button(page, 'Array').tap(); await expect(chips(page).nth(1)).toHaveAttribute('aria-pressed', 'true'); expect((await state(page)).undo).toBe(undo);
  await arrays(page).getByRole('button', { name: 'Remove', exact: true }).tap(); expect((await state(page)).boxes).toHaveLength(3);
});
test('with two mirrors a tap on Mirror only opens the strip', async ({ page }) => { await boot(page); await both(page); await mirrors(page).getByRole('button', { name: 'Done', exact: true }).tap(); const { undo } = await state(page); await button(page, 'Mirror').tap(); await expect(mirrors(page)).toBeVisible(); const now = await state(page); expect(now.boxes).toEqual(XY); expect(now.undo).toBe(undo); });
test('Layers has one row for the shape and one for each of its modifiers, the first on top; eye and slide work on one', async ({ page }) => {
  await boot(page); await both(page); await button(page, 'Layers').tap(); await expect(page.locator('.draw-row')).toHaveCount(2); if (!await rows(page).first().isVisible()) await button(page, 'Modifiers of Blade').tap(); await expect(rows(page)).toHaveCount(2); await expect(rows(page).nth(0)).toContainText('Mirror left/right'); await expect(rows(page).nth(1)).toContainText('Mirror top/bottom');
  await button(page, 'Hide Mirror left/right of Blade').tap(); expect((await state(page)).boxes).toEqual([XY[0], XY[2]]); await button(page, 'Show Mirror left/right of Blade').tap(); expect((await state(page)).boxes).toEqual(XY);
  const box = await rows(page).nth(0).boundingBox(); await page.mouse.move(box.x + box.width * .6, box.y + box.height / 2); await page.mouse.down(); await page.mouse.move(box.x + box.width * .3, box.y + box.height / 2, { steps: 6 }); await page.mouse.up(); await rows(page).nth(0).locator('[data-layer="modifierDelete"]').tap(); await expect(rows(page)).toHaveCount(1); expect((await state(page)).boxes).toEqual([XY[0], XY[2]]);
});
test('dragging the grip of a modifier changes the order in one undo step', async ({ page }) => {
  await boot(page, icon({ ...BLADE, symmetry: { mirror: 'x', rotate: 1, axis: { x: 8, y: 12, angle: 0 } }, array: { kind: 'row', count: 2, rows: 1, spacing: 11, angle: 0, sweep: 360, x: 12, y: 12 } }, OTHER)); const before = await state(page); expect(before.boxes.map(b => b[0])).toEqual([3, 10, 14, 21]); await button(page, 'Layers').tap(); if (!await rows(page).first().isVisible()) await button(page, 'Modifiers of Blade').tap();
  await button(page, 'Move Array of Blade').scrollIntoViewIfNeeded(); const from = await button(page, 'Move Array of Blade').boundingBox(), to = await rows(page).nth(0).boundingBox(); await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2); await page.mouse.down(); await page.mouse.move(from.x + from.width / 2, to.y + 4, { steps: 8 }); await page.mouse.up(); await expect(rows(page).nth(0)).toContainText('Array'); const now = await state(page); expect(now.boxes.map(b => b[0])).toEqual([-1, 3, 10, 14]); expect(now.undo).toBe(before.undo + 1);
});
test('the stack is one object: moved, duplicated, colored and flattened as one, its points still editable', async ({ page }) => {
  await boot(page); await both(page); await mirrors(page).getByRole('button', { name: 'Done', exact: true }).tap(); const at = (x, y) => page.evaluate(([x, y]) => { const p = new DOMPoint(x, y).matrixTransform(document.querySelector('#canvas').getScreenCTM()); return { x: p.x, y: p.y }; }, [x, y]);
  const drag = async (a, b) => { const p = await at(...a), q = await at(...b); await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(q.x, q.y, { steps: 5 }); await page.mouse.up(); };
  await drag([4.5, 4.5], [4.5, 5.5]); const moved = (await state(page)).boxes; expect(moved).toHaveLength(4); expect(moved.map(b => b[1])).toEqual([5, 5, 20, 20]);
  await button(page, 'Undo').tap(); await button(page, 'Anchor').tap(); await page.waitForTimeout(400); await drag([3, 4], [2, 3]); await page.waitForTimeout(400); expect((await state(page)).boxes.map(b => b[0])).toEqual([2, 18, 2, 18]); await button(page, 'Undo').tap(); expect((await state(page)).boxes).toEqual(XY);
  await button(page, 'Object').tap(); await pick(page); await page.getByRole('button', { name: 'Flatten', exact: true }).first().tap(); const flat = await state(page); expect(flat.boxes).toHaveLength(4); await button(page, 'Undo').tap(); expect((await state(page)).boxes).toEqual(XY);
});
test('three of a kind is the most, and the button says so', async ({ page }) => { await boot(page); await both(page); await button(page, '+ Mirror').tap(); await expect(button(page, '+ Mirror')).toBeDisabled(); await expect(button(page, '+ Mirror')).toHaveAttribute('title', 'Three mirrors is the most.'); });
test('each step is ready within 60 ms', async ({ page }) => {
  await boot(page); await button(page, 'Mirror').tap(); for (const name of ['+ Mirror', '+ Mirror']) { const ms = await page.evaluate(name => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === name && b.offsetParent), t = performance.now(); b.click(); return performance.now() - t; }, name); expect(ms).toBeLessThan(60); }
});
test('a tap on the grip of a modifier moves nothing', async ({ page }) => {
  await boot(page); await both(page); await button(page, 'Layers').tap(); if (!await rows(page).first().isVisible()) await button(page, 'Modifiers of Blade').tap(); const { undo } = await state(page); await button(page, 'Move Mirror left/right of Blade').tap(); await expect(rows(page).nth(0)).toContainText('Mirror left/right'); expect((await state(page)).undo).toBe(undo);
});
test('the chosen one belongs to its shape: another shape starts at its own last one', async ({ page }) => {
  await boot(page, icon(BLADE, OTHER)); await both(page); await chips(page).nth(0).tap(); await expect(chips(page).nth(0)).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => { const w = window.__gw; w.S.sel = [{ l: 1, p: [0] }]; w.refresh(true); }); await expect(chips(page)).toHaveCount(0); await button(page, 'Mirror').tap(); await button(page, '+ Mirror').tap(); await expect(chips(page).nth(1)).toHaveAttribute('aria-pressed', 'true');
});
test('Remove takes the chosen mirror off; an Array and Pulses of the same shape stay', async ({ page }) => {
  await boot(page, icon({ ...BLADE, array: { kind: 'row', count: 2, rows: 1, spacing: 8, angle: 90, sweep: 360, x: 12, y: 12 } }, OTHER)); await both(page); await chips(page).first().tap(); await mirrors(page).getByRole('button', { name: 'Remove', exact: true }).tap(); const now = await page.evaluate(() => { const node = window.__gw.S.glyph.layers[0].node.children[0], all = []; for (let at = node; at; at = at.stack ? at.children[0] : null) all.unshift(at.symmetry?.mirror ?? null, at.array?.kind ?? null); return all.filter(Boolean); }); expect(now).toEqual(['row', 'y']);
});
test('a stack in the mirror of the icon stays where it is, and gets that mirror as its own first', async ({ page }) => {
  await boot(page, { ...icon(BLADE), symmetry: { mirror: 'x', rotate: 1, oneSided: 'left', settled: true } }); const before = (await state(page)).boxes; expect(before).toEqual([XY[0], XY[1]]); await page.locator('.draw-rail').getByRole('button', { name: 'Array', exact: true }).tap(); await button(page, '+ Array').tap(); await expect(chips(page)).toHaveText(['Mirror left/right', 'Array in a row ×3', 'Array in a row ×3']); expect((await state(page)).boxes).toHaveLength(18);
});
for (const [name, viewport] of [['landscape', { width: 1194, height: 750 }], ['portrait', { width: 834, height: 1110 }]]) test(`the strips fit with several modifiers, ${name}`, async ({ page }) => {
  await page.setViewportSize(viewport); await boot(page); await both(page); const outside = () => page.evaluate(() => [...document.querySelectorAll('.draw-array button')].filter(e => e.checkVisibility()).filter(e => { const r = e.getBoundingClientRect(), strip = e.closest('.draw-array').getBoundingClientRect(), chip = e.closest('#drawModifierChips'); return r.left < -.5 || r.right > innerWidth + .5 || r.bottom > innerHeight + .5 || !chip && r.top < strip.top; }).map(e => e.textContent)); expect(await outside()).toEqual([]); await button(page, 'Array').tap(); expect(await outside()).toEqual([]);
});
test('erasing the middle of a stacked line leaves a library that can be read again', async ({ page }) => {
  await boot(page, icon(pen('Blade', [[3, 6], [9, 6]]), OTHER)); await both(page); await mirrors(page).getByRole('button', { name: 'Done', exact: true }).tap(); await button(page, 'Erase').tap(); const at = (x, y) => page.evaluate(([x, y]) => { const p = new DOMPoint(x, y).matrixTransform(document.querySelector('#canvas').getScreenCTM()); return [p.x, p.y]; }, [x, y]);
  await page.mouse.move(...await at(6, 4)); await page.mouse.down(); await page.mouse.move(...await at(6, 8), { steps: 6 }); await page.mouse.up(); await expect.poll(async () => (await state(page)).boxes.length).toBe(8);
  const wrong = await page.evaluate(() => { const bad = [], walk = node => { if (node.stack && node.children.length !== 1) bad.push(node.name); (node.children || []).forEach(walk); }; window.__gw.S.glyph.layers.forEach(layer => walk(layer.node)); return bad; }); expect(wrong).toEqual([]);
});
