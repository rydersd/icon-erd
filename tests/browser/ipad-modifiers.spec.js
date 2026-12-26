import { test, expect } from '@playwright/test';

// Array sits below Mirror in the tool rail, and Layers shows what each layer has: Mirror, then Array, each with an eye.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const pen = (name, pts, more = {}) => ({ shape: 'pen', name, closed: false, pts: pts.map(([x, y]) => ({ x, y })), ...more });
const icon = (children, more = {}) => ({ name: 'one', group: 'Shapes', weight: 1, layers: children.map((node, i) => ({ id: `l${i}`, name: node.name, paint: 'stroke', node: { op: 'union', children: [node] } })), ...more });
const MIRROR = { mirror: 'x', rotate: 1, half: true, axis: { x: 10, y: 12, angle: 0 } }, ARRAY = { kind: 'row', count: 3, rows: 2, spacing: 5, angle: 90, sweep: 360, x: 12, y: 12 };
const BODY = pen('body', [[5, 4], [5, 7]]), HANDLE = pen('handle', [[7, 19], [7, 22]]), FULL = { ...BODY, symmetry: MIRROR, array: ARRAY };
const button = (page, name) => page.getByRole('button', { name, exact: true }), strip = page => page.getByRole('group', { name: 'Array', exact: true }), line = (page, name) => button(page, `Modifiers of ${name}`), lines = page => page.locator('.draw-modifiers'), rows = page => page.locator('.draw-modifier');
const pressed = (page, name, on) => expect(button(page, name)).toHaveAttribute('aria-pressed', String(on));
async function boot(page, source = icon([FULL, HANDLE]), layers = true) {
  await page.addInitScript(() => localStorage.setItem('gw-draw-snap', JSON.stringify({ step: 1, on: false }))); await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 'm.json', 'replace'); window.__gw.loadGlyph(0); }, source); if (layers) await button(page, 'Layers').tap();
}
const pick = (page, ...layers) => page.evaluate(layers => { const w = window.__gw; w.setTool('select'); w.S.sel = layers.map(l => ({ l, p: [0] })); w.S.anchor = null; w.S.selectedAnchors = []; w.refresh(true); }, layers);
const state = page => page.evaluate(() => {
  const { S } = window.__gw, r = v => Math.round(v * 100) / 100, probe = document.createElementNS('http://www.w3.org/2000/svg', 'path'); document.querySelector('#canvas').append(probe);
  const boxes = S.resolved.map(({ d }) => (d.match(/M[^M]*/g) || []).map(part => { probe.setAttribute('d', part); const b = probe.getBBox(); return [r(b.x), r(b.y), r(b.x + b.width), r(b.y + b.height)]; }).sort((a, b) => a[1] - b[1] || a[0] - b[0])); probe.remove();
  const nodes = S.glyph.layers.map(layer => layer.node.children[0]); return { nodes, boxes, icon: S.glyph.symmetry ?? null, undo: S.undo.length, sel: S.sel.map(s => S.glyph.layers[s.l].name) };
});
const at = (xs, ys, h = 3) => ys.flatMap(y => xs.map(x => [x, y, x, y + h])), BOTH = at([5, 15], [4, 9, 14]);

test('Array is below Mirror in the tool rail, and waits for a shape', async ({ page }) => {
  await boot(page, icon([BODY, HANDLE]), false); const order = await page.locator('.draw-rail > button').evaluateAll(all => all.map(b => b.dataset.draw)); expect(order.slice(order.indexOf('mirror'))).toEqual(['mirror', 'array', 'corners', 'paint']); await expect(page.locator('.draw-dock [data-draw="array"]')).toHaveCount(0);
  await pick(page); await expect(button(page, 'Array')).toBeVisible(); await expect(button(page, 'Array')).toBeDisabled(); await pick(page, 0); await expect(button(page, 'Array')).toBeEnabled(); const box = await button(page, 'Array').boundingBox(); expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
});
test('Linear is horizontal or vertical', async ({ page }) => {
  await boot(page, icon([BODY, HANDLE]), false); await pick(page, 0); await button(page, 'Array').tap(); await expect(strip(page)).toBeVisible(); expect(await strip(page).locator('[data-kind]').allTextContents()).toEqual(['Linear', 'Grid', 'Around']); await pressed(page, 'Linear', true); await pressed(page, 'Horizontal', true); await pressed(page, 'Vertical', false);
  let now = await state(page); const { undo } = now, { spacing, count } = now.nodes[0].array; expect(count).toBe(3); expect(now.boxes[0]).toEqual([0, 1, 2].map(i => [5 + i * spacing, 4, 5 + i * spacing, 7]));
  await button(page, 'Vertical').tap(); now = await state(page); expect(now.undo).toBe(undo + 1); expect(now.nodes[0].array.spacing).toBe(4.5); expect(now.boxes[0]).toEqual([0, 1, 2].map(i => [5, 4 + i * 4.5, 5, 7 + i * 4.5])); await pressed(page, 'Vertical', true); await pressed(page, 'Horizontal', false); await expect(button(page, 'More: Angle')).toBeHidden(); await expect(page.locator('#drawArrayAngle')).toBeHidden();
  await button(page, 'Undo').tap(); expect((await state(page)).nodes[0].array.angle).toBe(0); await pressed(page, 'Horizontal', true);
});
test('an Array at another angle keeps it and says so until one of the two is tapped', async ({ page }) => {
  await boot(page, icon([{ ...BODY, array: { ...ARRAY, angle: 15 } }]), false); await pick(page, 0); await button(page, 'Array').tap(); await expect(page.locator('#drawArrayAngle')).toHaveText('Angled 15°'); await pressed(page, 'Horizontal', false); await pressed(page, 'Vertical', false); await button(page, 'More: Count').tap(); expect((await state(page)).nodes[0].array).toMatchObject({ count: 4, angle: 15 });
  await button(page, 'Horizontal').tap(); expect((await state(page)).nodes[0].array.angle).toBe(0); await expect(page.locator('#drawArrayAngle')).toBeHidden();
});
test('Grid has columns and rows, Around a count and a spread, and Remove takes the Array away', async ({ page }) => {
  await boot(page, icon([BODY]), false); await pick(page, 0); const before = await state(page); await button(page, 'Array').tap(); await button(page, 'Grid').tap(); await expect(button(page, 'Horizontal')).toBeHidden(); for (const name of ['Columns', 'Rows', 'Spacing']) await expect(button(page, `More: ${name}`)).toBeVisible(); await button(page, 'More: Columns').tap(); await button(page, 'More: Rows').tap(); expect((await state(page)).nodes[0].array).toMatchObject({ kind: 'grid', count: 4, rows: 3 });
  await button(page, 'Around').tap(); for (const name of ['Count', 'Spread']) await expect(button(page, `More: ${name}`)).toBeVisible(); for (const name of ['Columns', 'Rows', 'Spacing']) await expect(button(page, `More: ${name}`)).toBeHidden(); await button(page, 'Less: Spread').tap(); expect((await state(page)).nodes[0].array).toMatchObject({ kind: 'around', sweep: 345 });
  await strip(page).getByRole('button', { name: 'Remove', exact: true }).tap(); await expect(strip(page)).toBeHidden(); const now = await state(page); expect(now.nodes[0].array ?? null).toBe(null); expect(now.boxes).toEqual(before.boxes);
});
test('Layers names the modifiers of a layer on one line, and its chevron opens a row for each', async ({ page }) => {
  await boot(page); expect((await state(page)).boxes[0]).toEqual(BOTH); await expect(lines(page)).toHaveCount(1); await expect(line(page, 'body')).toContainText('Mirror, Array'); await expect(line(page, 'body')).toHaveAttribute('aria-expanded', 'false'); await expect(rows(page)).toHaveCount(0); await expect(page.locator('.draw-row').first()).not.toContainText('Mirrored');
  await line(page, 'body').tap(); await expect(line(page, 'body')).toHaveAttribute('aria-expanded', 'true'); expect(await rows(page).evaluateAll(all => all.map(e => e.getAttribute('aria-label')))).toEqual(['Mirror of body', 'Array of body']); await expect(rows(page).nth(0)).toContainText('Left and right'); await expect(rows(page).nth(1)).toContainText('Linear, 3');
  for (const el of [line(page, 'body'), button(page, 'Hide Mirror of body'), button(page, 'Hide Array of body')]) { const box = await el.boundingBox(); expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44); }
  await pick(page, 1); await expect(rows(page)).toHaveCount(2); await line(page, 'body').tap(); await expect(rows(page)).toHaveCount(0);
});
test('an eye turns one modifier off and on, keeps its settings, and is one undo step', async ({ page }) => {
  await boot(page); await line(page, 'body').tap(); const { undo, nodes } = await state(page); await button(page, 'Hide Mirror of body').tap(); let now = await state(page); expect(now.undo).toBe(undo + 1); expect(now.boxes[0]).toEqual(at([5], [4, 9, 14])); expect(now.nodes[0].symmetry).toMatchObject(MIRROR); await expect(button(page, 'Show Mirror of body')).toBeVisible();
  await button(page, 'Hide Array of body').tap(); now = await state(page); expect(now.boxes[0]).toEqual(at([5], [4])); expect(now.nodes[0].array).toMatchObject(ARRAY); await expect(line(page, 'body')).toHaveAttribute('data-off', ''); await button(page, 'Show Mirror of body').tap(); expect((await state(page)).boxes[0]).toEqual(at([5, 15], [4])); await expect(line(page, 'body')).not.toHaveAttribute('data-off', '');
  await page.waitForTimeout(900); await page.reload(); await page.waitForFunction(() => window.__gw?.ready); expect((await state(page)).boxes[0]).toEqual(at([5, 15], [4])); await button(page, 'Layers').tap(); await line(page, 'body').tap(); await button(page, 'Show Array of body').tap(); now = await state(page); expect(now.boxes[0]).toEqual(BOTH); expect(now.nodes[0]).toEqual(nodes[0]);
});
test('a modifier that is off is not on in the tools, and comes back with its settings', async ({ page }) => {
  await boot(page, icon([{ ...FULL, symmetry: { ...MIRROR, off: true }, array: { ...ARRAY, off: true } }])); expect((await state(page)).boxes[0]).toEqual(at([5], [4])); await pick(page, 0); await pressed(page, 'Mirror', false); await expect(page.locator('#gSym [data-mirror-handle]')).toHaveCount(0); await expect(page.locator('#gSel [data-copy]')).toHaveCount(0);
  await button(page, 'Mirror').tap(); await pressed(page, 'Mirror', true); expect((await state(page)).boxes[0]).toEqual(at([5, 15], [4])); await button(page, 'Array').tap(); await expect(strip(page)).toBeVisible(); expect((await state(page)).boxes[0]).toEqual(BOTH);
});
test('a tap on a modifier selects its layer and opens its strip', async ({ page }) => {
  await boot(page); await pick(page, 1); await line(page, 'body').tap(); expect((await state(page)).sel).toEqual(['handle']); await button(page, 'Array of body').tap(); await expect(strip(page)).toBeVisible(); expect((await state(page)).sel).toEqual(['body']); await button(page, 'Mirror of body').tap(); await expect(page.getByRole('group', { name: 'Mirror options' })).toBeVisible(); await expect(strip(page)).toBeHidden(); await expect(page.locator('#drawMirrorOf')).toHaveText('body'); expect((await state(page)).sel).toEqual(['body']);
});
test('a slide on a modifier shows Remove', async ({ page }) => {
  await boot(page); await line(page, 'body').tap(); const { undo } = await state(page), r = await rows(page).nth(1).boundingBox(), x = r.x + r.width * .6, y = r.y + r.height / 2; await page.mouse.move(x, y); await page.mouse.down(); for (let i = 1; i <= 8; i++) await page.mouse.move(x - i * 14, y + 1); await page.waitForTimeout(120); await page.mouse.move(x - 113, y + 1); await page.mouse.up(); await expect(page.locator('.draw-slide button')).toHaveCount(1); expect((await state(page)).undo).toBe(undo); await page.waitForTimeout(250);
  await button(page, 'Remove Array of body').tap(); const now = await state(page); expect(now.undo).toBe(undo + 1); expect(now.nodes[0].array ?? null).toBe(null); expect(now.boxes[0]).toEqual(at([5, 15], [4])); expect(await rows(page).evaluateAll(all => all.map(e => e.getAttribute('aria-label')))).toEqual(['Mirror of body']); await expect(line(page, 'body')).toContainText('Mirror');
  await button(page, 'Mirror of body').focus(); await page.keyboard.press('ArrowLeft'); await expect(button(page, 'Remove Mirror of body')).toBeFocused(); await page.keyboard.press('Enter'); await expect(lines(page)).toHaveCount(0);
});
test('a group whose layers all have it shows it once, and its eye is for all of them', async ({ page }) => {
  await boot(page, icon([BODY, HANDLE])); await pick(page, 0, 1); await button(page, 'Mirror').tap(); await expect(lines(page)).toHaveCount(1); await line(page, 'Mirror').tap(); const { undo, boxes } = await state(page); await button(page, 'Hide Mirror of Mirror').tap(); const now = await state(page); expect(now.undo).toBe(undo + 1); expect(now.boxes).toEqual([at([5], [4]), at([7], [19])]); await button(page, 'Show Mirror of Mirror').tap(); expect((await state(page)).boxes).toEqual(boxes);
});
test('the mirror of the whole icon is the first line of Layers', async ({ page }) => {
  await boot(page, icon([BODY, HANDLE], { symmetry: { mirror: 'x', rotate: 1, oneSided: 'left', settled: true } })); const { boxes } = await state(page); await expect(lines(page)).toHaveText(['Whole icon: Mirror']); expect(await page.locator('#drawRows > *').first().evaluate(e => e.className)).toContain('draw-modifiers'); await line(page, 'whole icon').tap(); await button(page, 'Hide Mirror of whole icon').tap(); let now = await state(page); expect(now.boxes).toEqual([at([5], [4]), at([7], [19])]); await button(page, 'Show Mirror of whole icon').tap(); expect((await state(page)).boxes).toEqual(boxes);
  await pick(page, 0); await button(page, 'Mirror of whole icon').tap(); await expect(page.locator('#drawMirrorOf')).toHaveText('Whole icon'); expect((await state(page)).sel).toEqual([]);
});
test('layers are still reordered by the grip, and take their modifiers along', async ({ page }) => {
  await boot(page); await line(page, 'body').tap(); const from = await button(page, 'Move body').boundingBox(), top = await page.locator('.draw-row').first().boundingBox(), x = from.x + 20; await page.mouse.move(x, from.y + 20); await page.mouse.down(); await page.mouse.move(x + 2, from.y + 8); await page.mouse.move(x + 2, top.y + 4); await page.mouse.up();
  expect(await page.locator('#drawRows > *').evaluateAll(all => all.map(e => e.getAttribute('aria-label') || e.textContent))).toEqual(['body', 'Modifiers of body', 'Mirror of body', 'Array of body', 'handle']);
});
for (const [name, viewport] of [['landscape', { width: 1194, height: 750 }], ['portrait', { width: 834, height: 1110 }]]) test(`everything fits, ${name}`, async ({ page }) => {
  await page.setViewportSize(viewport); await boot(page); await line(page, 'body').tap(); await button(page, 'Array of body').tap(); const inside = await page.evaluate(() => { const w = innerWidth, h = innerHeight; return [...document.querySelectorAll('.draw-rail button, #drawArray button, #drawRows button')].filter(e => e.offsetParent && !e.closest('.draw-slide'))/* the list scrolls */.map(e => [e.getAttribute('aria-label') || e.textContent, Object.assign(e.getBoundingClientRect(), { scrolls: !!e.closest('#drawRows') })]).filter(([, r]) => r.left < -.5 || r.top < -.5 && !r.scrolls || r.right > w + .5 || r.bottom > h + .5 && !r.scrolls).map(([label]) => label); }); expect(inside).toEqual([]);
});
test('with the mirror of the icon off, the canvas is used as usual, and Remove leaves nothing hidden', async ({ page }) => {
  const errors = []; page.on('pageerror', e => errors.push(String(e))); await boot(page, icon([BODY, HANDLE], { symmetry: { mirror: 'x', rotate: 1, oneSided: 'left', settled: true, off: true } })); await page.evaluate(() => { const w = window.__gw; w.setTool('select'); }); const spot = await page.locator('#canvas').evaluate(e => { const q = new DOMPoint(19, 5).matrixTransform(e.getScreenCTM()); return [q.x, q.y]; }); await page.touchscreen.tap(...spot); expect((await state(page)).sel).toEqual([]); expect(errors).toEqual([]);
  await line(page, 'whole icon').tap(); await button(page, 'Mirror of whole icon').focus(); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('Enter'); const now = await state(page); expect(now.icon?.mirror ?? null).toBe(null); expect(now.boxes).toEqual([at([5], [4]), at([7], [19])]); await expect(lines(page)).toHaveCount(0);
});
test('a mirror removed in Layers leaves the layer free for a later mirror of the icon', async ({ page }) => {
  await boot(page, icon([BODY, HANDLE])); await pick(page, 0); await button(page, 'Mirror').tap(); await line(page, 'body').tap(); await button(page, 'Mirror of body').focus(); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('Enter'); await pick(page); await button(page, 'Mirror').tap(); expect((await state(page)).boxes[0]).toEqual([[5, 4, 5, 7], [19, 4, 19, 7]]);
});
test('hiding a modifier while its strip is open closes the strip, and showing it brings it back', async ({ page }) => {
  const errors = []; page.on('pageerror', e => errors.push(String(e))); await boot(page); await line(page, 'body').tap(); await button(page, 'Array of body').tap(); await expect(strip(page)).toBeVisible(); await button(page, 'Hide Array of body').tap(); await expect(strip(page)).toBeHidden(); await button(page, 'Show Array of body').tap(); expect((await state(page)).boxes[0]).toEqual(BOTH);
  await button(page, 'Mirror of body').tap(); await button(page, 'Hide Mirror of body').tap(); await expect(page.locator('#gSym [data-mirror-handle]')).toHaveCount(0); await expect(page.getByRole('group', { name: 'Mirror options' })).toBeHidden(); await button(page, 'Show Mirror of body').tap(); expect((await state(page)).boxes[0]).toEqual(BOTH); expect(errors).toEqual([]);
});
test('an older mirror for some shapes is shown under those, and its eye is only about the layer it is under', async ({ page }) => {
  const some = { ...BODY, mirrored: true }, too = { ...HANDLE, mirrored: true }; await boot(page, icon([some, too, pen('plain', [[3, 10], [3, 12]])], { symmetry: { mirror: 'x', rotate: 1, oneSided: 'left', settled: true, only: true } })); const { boxes, undo } = await state(page); expect(boxes.map(all => all.length)).toEqual([2, 2, 1]);
  expect(await lines(page).evaluateAll(all => all.map(e => e.getAttribute('aria-label')))).toEqual(['Modifiers of handle', 'Modifiers of body']); await line(page, 'body').tap(); await button(page, 'Hide Mirror of body').tap(); let now = await state(page); expect(now.boxes.map(all => all.length)).toEqual([1, 2, 1]); expect(now.undo).toBe(undo + 1); await button(page, 'Show Mirror of body').tap(); expect((await state(page)).boxes).toEqual(boxes);
  await line(page, 'handle').tap(); await button(page, 'Mirror of handle').focus(); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('Enter'); now = await state(page); expect(now.boxes).toEqual([boxes[0], [boxes[1][0]], boxes[2]]);
});
test('the eye of an older mirror that is only for this layer changes nothing else about the drawing', async ({ page }) => {
  await boot(page, icon([{ ...BODY, mirrored: true }, HANDLE], { symmetry: { mirror: 'x', rotate: 1, oneSided: 'left', settled: true, only: true } })); const { nodes, icon: own } = await state(page); await line(page, 'body').tap(); await button(page, 'Hide Mirror of body').tap(); expect((await state(page)).boxes[0]).toEqual([[5, 4, 5, 7]]); await button(page, 'Show Mirror of body').tap(); const now = await state(page); expect([now.nodes, now.icon]).toEqual([nodes, own]);
});
test('a Boolean group shows its own modifiers, and their eyes leave the group as it is', async ({ page }) => {
  await boot(page, { ...icon([HANDLE]), layers: [{ id: 'l0', name: 'body', paint: 'stroke', node: { op: 'union', name: 'body', children: [BODY, pen('grip', [[7, 9], [7, 12]])], symmetry: MIRROR, array: ARRAY } }] });
  const read = () => page.evaluate(() => { const { S } = window.__gw; return { node: S.glyph.layers[0].node, d: S.resolved.map(({ d }) => d) }; }), names = () => page.locator('.draw-row').evaluateAll(all => all.map(e => e.textContent)), before = await read(), had = await names();
  await line(page, 'body').tap(); for (const kind of ['Mirror', 'Array']) { await button(page, `Hide ${kind} of body`).tap(); expect((await read()).d).not.toEqual(before.d); expect(await names()).toEqual(had); await button(page, `Show ${kind} of body`).tap(); expect(await read()).toEqual(before); }
});
test('a hidden mirror of the whole icon stays hidden when a shape gets an Array or a mirror', async ({ page }) => {
  const source = icon([BODY, HANDLE], { symmetry: { mirror: 'x', rotate: 1, oneSided: 'left', settled: true, off: true } }); await boot(page, source, false); await pick(page, 0); await button(page, 'Array').tap(); let now = await state(page); expect(now.icon.off).toBe(true); expect(now.boxes.map(all => all.length)).toEqual([3, 1]);
  await boot(page, source, false); await pick(page, 0); await button(page, 'Mirror').tap(); now = await state(page); expect(now.icon.off).toBe(true); expect(now.boxes).toEqual([at([5, 19], [4]), at([7], [19])]); expect(now.nodes[0].symmetry).toMatchObject({ mirror: 'x', half: true });
});
