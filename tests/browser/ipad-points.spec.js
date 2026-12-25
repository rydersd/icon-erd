import { test, expect } from '@playwright/test';

// The numbers at the top of the view, holding a line or a point, and renaming a layer in the draw layout.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const LINE = { shape: 'pen', name: 'line', closed: false, pts: [{ x: 4, y: 12 }, { x: 12, y: 12, in: [-3, 0], out: [3, 0] }, { x: 20, y: 12 }] };
const BOX = { shape: 'pen', name: 'box', closed: true, pts: [[4, 4], [20, 4], [20, 20], [4, 20]].map(([x, y]) => ({ x, y })) };
const icon = (children, more = {}) => ({ name: 'one', group: 'Shapes', weight: 1.6, layers: children.map((node, i) => ({ id: `l${i}`, name: node.name, paint: 'stroke', node: { op: 'union', children: [node] } })), ...more });
const button = (page, name) => page.getByRole('button', { name, exact: true });
async function boot(page, source = icon([LINE]), tool = 'Draw') {
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 'p.json', 'replace'); window.__gw.loadGlyph(0); }, source); if (tool) await button(page, tool).tap();
}
/** one pointer action in icon units, moved by dx and dy screen pixels */
const fire = (page, type, [x, y], { dx = 0, dy = 0, by = 'pen' } = {}) => page.evaluate(([type, x, y, dx, dy, by]) => {
  const cv = document.querySelector('#canvas'); cv.setPointerCapture = () => {}; const q = new DOMPoint(x, y).matrixTransform(cv.getScreenCTM());
  cv.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: by === 'pen' ? 7 : 9, pointerType: by, isPrimary: true, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1, clientX: q.x + dx, clientY: q.y + dy }));
}, [type, x, y, dx, dy, by]);
const hold = async (page, at, more = {}) => { await fire(page, 'pointerdown', at, more); await page.waitForTimeout(600); };
const tap = async (page, at, more) => { await fire(page, 'pointerdown', at, more); await fire(page, 'pointerup', at, more); };
const points = (page, l = 0) => page.evaluate(l => window.__gw.S.glyph.layers[l].node.children[0].pts.map(p => [p.x, p.y]), l);
const steps = page => page.evaluate(() => window.__gw.S.undo.length);
const readout = page => page.locator('.draw-top .point-readout'), numbers = page => page.locator('.draw-top [data-point]').evaluateAll(all => all.filter(e => e.offsetWidth).map(e => e.value).join(' '));
const shows = (page, text) => expect.poll(() => numbers(page)).toBe(text);

test('the top bar shows a selected point, follows it while it moves, and is gone when nothing is selected', async ({ page }) => {
  await boot(page); await shows(page, ''); await tap(page, [12, 12]); await shows(page, '12 12 180 3 0 3');
  await fire(page, 'pointerdown', [12, 12]); await fire(page, 'pointermove', [13, 10]); await shows(page, '13 10 180 3 0 3'); await fire(page, 'pointerup', [13, 10]); await shows(page, '13 10 180 3 0 3');
  await button(page, 'Object').tap(); await shows(page, '');
});
test('dragging a curve handle shows its angle and length, also after it is let go', async ({ page }) => {
  await boot(page); await tap(page, [12, 12]); await fire(page, 'pointerdown', [15, 12]); await fire(page, 'pointermove', [15, 9]); await shows(page, '12 12 225 3 45 4.24'); await expect(page.locator('.draw-top [data-active]')).toHaveText('Out°');
  await fire(page, 'pointerup', [15, 9]); await shows(page, '12 12 225 3 45 4.24'); await tap(page, [20, 12]); await shows(page, '20 12    '); await expect(page.locator('.draw-top [data-active]')).toHaveCount(0);
});
test('Anchor shows several points as a count, and the numbers fit beside every control on an upright iPad', async ({ page }) => {
  await page.setViewportSize({ width: 834, height: 1100 }); await boot(page, icon([LINE], { name: 'a very long icon name that needs a lot of room' }), 'Anchor'); await tap(page, [12, 12], { by: 'touch' }); await shows(page, '12 12 180 3 0 3');
  const fits = await page.evaluate(() => { const bar = document.querySelector('.draw-top'), boxes = [...bar.children].filter(e => e.offsetWidth && e.id !== 'drawPoint').map(e => e.getBoundingClientRect()); return bar.scrollWidth <= bar.clientWidth && boxes.every((b, i) => !i || b.left >= boxes[i - 1].right - 1) && boxes.at(-1).right <= innerWidth; }); expect(fits).toBe(true);
  await page.evaluate(() => { const { S, refresh } = window.__gw, selection = S.sel[0]; S.selectedAnchors = [{ selection, index: 0 }, { selection, index: 1 }]; refresh(true); }); await expect(readout(page)).toHaveText('2 points');
});
test('the full editor shows the same numbers at the top of the canvas', async ({ page }) => {
  await page.setViewportSize({ width: 1500, height: 1000 }); await page.addInitScript(() => localStorage.setItem('gw-layout', 'full')); await boot(page, icon([LINE]), null); await page.evaluate(() => window.__gw.setTool('direct'));
  const line = page.locator('.canvas-wrap > .point-readout'); await expect(line).toBeHidden(); await tap(page, [12, 12], { by: 'mouse' }); await expect(line).toBeVisible(); await expect(line).toContainText('X 12.00');
});

test('holding a line adds a point there, which the same press can drag; one undo step', async ({ page }) => {
  await boot(page, icon([BOX])); await tap(page, [12, 4]); const n = await steps(page); await hold(page, [12, 4]); expect(await points(page)).toHaveLength(5); await fire(page, 'pointermove', [12, 4], { dx: 2, dy: 2 }); expect((await points(page))[1]).toEqual([12, 4]);
  await fire(page, 'pointermove', [12, 2]); await fire(page, 'pointerup', [12, 2]); expect((await points(page))[1]).toEqual([12, 2]); expect(await steps(page)).toBe(n + 1); await button(page, 'Undo').tap(); expect(await points(page)).toHaveLength(4);
});
test('holding a point marks it and the lift removes it; moving away moves it instead', async ({ page }) => {
  await boot(page); await tap(page, [12, 12]); const n = await steps(page), mark = page.locator('#gSel [data-remove]'); await hold(page, [12, 12]); await expect(mark).toHaveCount(1); await expect(readout(page)).toHaveText('Lift to remove this point'); expect(await points(page)).toHaveLength(3);
  await fire(page, 'pointermove', [12, 9]); await expect(mark).toHaveCount(0); await fire(page, 'pointerup', [12, 9]); expect(await points(page)).toEqual([[4, 12], [12, 9], [20, 12]]);
  await hold(page, [12, 9]); await fire(page, 'pointerup', [12, 9]); expect(await points(page)).toEqual([[4, 12], [20, 12]]); expect(await steps(page)).toBe(n + 2);
  await hold(page, [4, 12]); await expect(mark).toHaveCount(0); await expect(page.locator('#status')).toHaveText('A path keeps at least 2 anchors.'); await fire(page, 'pointerup', [4, 12]); expect(await points(page)).toHaveLength(2);
});
test('a finger can hold too, with Draw and Anchor; Object, a cancelled press and a short press leave the shape alone', async ({ page }) => {
  await boot(page, icon([BOX])); const finger = { by: 'touch' }; await tap(page, [12, 4], finger); await hold(page, [12, 4], finger); await fire(page, 'pointerup', [12, 4], finger); expect(await points(page)).toHaveLength(5);
  await button(page, 'Anchor').tap(); await hold(page, [12, 4], finger); await fire(page, 'pointerup', [12, 4], finger); expect(await points(page)).toHaveLength(4); await hold(page, [20, 12], finger); await shows(page, '20 12    '); await fire(page, 'pointercancel', [20, 12], finger); expect(await points(page)).toHaveLength(4);
  await button(page, 'Object').tap(); await hold(page, [12, 4], finger); await fire(page, 'pointerup', [12, 4], finger); expect(await points(page)).toHaveLength(4);
});
test('holding works on the reflected half of a mirrored icon', async ({ page }) => {
  await boot(page, icon([{ ...LINE, pts: [{ x: 3, y: 5 }, { x: 6, y: 12 }, { x: 3, y: 19 }] }], { symmetry: { mirror: 'x', rotate: 1 } })); await tap(page, [18, 12]); await hold(page, [18, 12]); await fire(page, 'pointerup', [18, 12]); expect(await points(page)).toEqual([[3, 5], [3, 19]]);
});

const named = page => page.locator('.draw-row').evaluateAll(all => all.map(e => e.getAttribute('aria-label')));
test('tapping a layer name opens a text field for typing or dictation; Done renames in one undo step', async ({ page }) => {
  await boot(page, icon([BOX, LINE])); await button(page, 'Layers').tap(); const n = await steps(page), field = page.getByRole('textbox', { name: 'New name for line' });
  await button(page, 'Rename line').tap(); await expect(field).toBeFocused(); expect(await field.evaluate(e => [e.type, parseFloat(getComputedStyle(e).fontSize) >= 16, e.selectionEnd - e.selectionStart])).toEqual(['text', true, 4]); await expect(button(page, 'Select line')).toHaveAttribute('aria-pressed', 'true');
  await field.evaluate(e => { e.value = ''; }); await page.keyboard.insertText('left  blade '); await page.evaluate(() => window.__gw.refresh(true)); await expect(field).toBeFocused(); // dictated text arrives as one insert, and nothing redraws the field away
  await page.keyboard.press('Enter'); expect(await named(page)).toEqual(['left blade', 'box']); expect(await steps(page)).toBe(n + 1); await button(page, 'Undo').tap(); expect(await named(page)).toEqual(['line', 'box']);
  await button(page, 'Rename line').tap(); await page.keyboard.insertText('no'); await page.keyboard.press('Escape'); await button(page, 'Rename line').tap(); await field.fill('  '); await page.keyboard.press('Enter'); expect(await named(page)).toEqual(['line', 'box']);
});
test('a tap elsewhere keeps the new name and still does what it was for', async ({ page }) => {
  await boot(page, icon([BOX, LINE])); await button(page, 'Layers').tap(); await button(page, 'Rename line').tap(); await page.keyboard.insertText('blade'); await button(page, 'Hide box').tap(); expect(await named(page)).toEqual(['blade', 'box']); await expect(button(page, 'Show box')).toBeVisible();
  await button(page, 'Rename box').tap(); await page.keyboard.insertText('handle'); await fire(page, 'pointerdown', [22, 22], { by: 'touch' }); await fire(page, 'pointercancel', [22, 22], { by: 'touch' }); expect(await named(page)).toEqual(['blade', 'handle']);
});
test('groups take a name, and a new name wins over the one the editor gave', async ({ page }) => {
  await boot(page, icon([{ ...BOX, name: 'Pen path 1' }, LINE])); await page.evaluate(() => { window.__gw.S.glyph.layers[0].name = 'body'; }); await button(page, 'Layers').tap(); await button(page, 'Rename body').tap(); await page.keyboard.insertText('Pen path 9'); await page.keyboard.press('Enter'); expect(await named(page)).toEqual(['line', 'Pen path 9']);
  await button(page, 'Select').tap(); await button(page, 'Select line by name').tap(); await button(page, 'Group').tap(); await button(page, 'Select').tap(); await button(page, 'Rename Group').tap(); await page.keyboard.insertText('Scissors'); await page.keyboard.press('Enter'); expect((await named(page))[0]).toBe('Scissors');
});
