import { test, expect } from '@playwright/test';

// TOUCH-02 step 7: Paste, crop and the pixel view in the draw layout. Pictures here are made in the test.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const BOX = { shape: 'rect', name: 'box', x: 5, y: 5, w: 14, h: 14 }, empty = { id: 'a', name: 'Layer 1', node: { op: 'union', children: [] } };
const icon = (more = {}) => ({ name: 'one', group: 'Shapes', weight: 1.6, layers: [{ id: 'a', name: 'box', paint: 'stroke', node: { op: 'union', children: [BOX] } }], ...more });
const SVG = `<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 125" onload="window.__bad = 1"><style>.body{fill:#111} .edge{fill:none;stroke:#000;stroke-width:5} @import url(/bad.css);</style><script>window.__bad = 1</script>
  <g transform="translate(10 0)"><rect class="body" x="0" y="10" width="80" height="50" onclick="window.__bad = 1"/><circle cx="40" cy="35" r="10" fill="#fff"/></g><path class="edge" d="M10 80H90"/><image href="/bad.png" width="10" height="10"/><text x="0" y="117">Created by Somebody</text><text y="122">from a library</text></svg>`;
async function boot(page, source = icon(), more = []) {
  await page.addInitScript(() => localStorage.setItem('gw-draw-view', 'true')); // the canvas toolbar is open
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async icons => { await window.__gw.importLibraryText(JSON.stringify(icons), 'c.json', 'replace'); window.__gw.loadGlyph(0); }, [source, ...more]);
}
const button = (page, name) => page.getByRole('button', { name, exact: true });
const paste = (page, text) => page.evaluate(text => { const data = new DataTransfer(); data.setData('text/plain', text); document.querySelector('#pasteBox').dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: data })); }, text);
const state = page => page.evaluate(() => { const { S } = window.__gw, g = S.glyph; return { picture: g.referenceImage ?? null, original: g.redrawReference ? !g.redrawReference.hidden : null, layers: g.layers.map(l => ({ name: l.name, paint: l.paint, width: l.strokeWidth ?? null, symmetry: l.symmetry ?? null, items: l.node.children.length })), undo: S.undo.length, sel: S.sel.length }; });
/** the loupe as rows of darkness from 0 to 1 */
const loupe = page => page.evaluate(() => { const c = document.querySelector('#pasteLoupe'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; return Array.from({ length: c.height }, (_, y) => Array.from({ length: c.width }, (_, x) => 1 - d[4 * (y * c.width + x)] / 255)); });
const where = page => page.locator('#pasteAt').textContent();
async function drag(page, from, to) {
  const at = p => page.evaluate(([x, y]) => { const p = new DOMPoint(x, y).matrixTransform(document.querySelector('#pasteArt').getScreenCTM()); return [p.x, p.y]; }, p);
  await page.mouse.move(...await at(from)); await page.mouse.down(); await page.mouse.move(...await at(to), { steps: 4 }); await page.mouse.up();
}
/** a PNG file with one dark bar: across and down in pixels of a w x h white picture */
const png = (page, w, h, [x, y, bw, bh]) => page.evaluate(([w, h, x, y, bw, bh]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#123'; g.fillRect(x, y, bw, bh); return c.toDataURL('image/png').split(',')[1]; }, [w, h, x, y, bw, bh]);
async function choose(page, name, base64) { await page.locator('#pasteFile').setInputFiles({ name, mimeType: 'image/png', buffer: Buffer.from(base64, 'base64') }); await expect(page.locator('#pastePixels')).toBeVisible(); }

test('a pasted SVG becomes a locked background and can be turned into editable shapes', async ({ page }) => {
  await boot(page); const before = await state(page); await button(page, 'Paste').tap(); await expect(page.locator('#pasteEmpty')).toBeVisible(); await paste(page, SVG); await expect(page.locator('#pastePixels')).toBeVisible(); await expect(page.locator('#pasteCredit')).toHaveText('Created by Somebody from a library');
  expect((await state(page)).undo).toBe(before.undo); await button(page, 'Place').tap(); await expect(page.locator('#pasteBar')).toBeHidden();
  const placed = await state(page); expect(placed.picture).toMatchObject({ visible: true, locked: true, includeInExport: false, credit: 'Created by Somebody from a library' }); expect(placed.picture.shapes.paths.map(p => p.paint)).toEqual(['fill', 'stroke']); expect(placed.undo).toBe(before.undo + 1); expect(placed.layers).toEqual(before.layers);
  await expect(page.locator('#gReference image')).toHaveCount(1); expect(await page.evaluate(() => window.__bad)).toBeUndefined(); expect(JSON.stringify(placed.picture)).not.toMatch(/bad|script|onload/);
  await button(page, 'Paste').tap(); await button(page, 'Make editable').tap(); const now = await state(page); expect(now.undo).toBe(placed.undo + 1); expect(now.picture.visible).toBe(false); expect(now.layers.slice(1)).toMatchObject([{ name: 'Shape 1', paint: 'fill', symmetry: false }, { name: 'Shape 2', paint: 'stroke' }]); expect(now.layers[2].width).toBeCloseTo(1.25, 1); expect(now.sel).toBe(2);
  const d = await page.evaluate(() => window.__gw.core.resolve(window.__gw.S.glyph)[1].d); expect(d.match(/M/g).length).toBe(2); // the white dot is a hole
  await button(page, 'Undo').tap(); expect((await state(page)).layers).toEqual(before.layers);
});
test('a pasted picture can be cropped and keeps its crop after reload', async ({ page }) => {
  await boot(page); await button(page, 'Paste').tap(); await choose(page, 'bar.png', await png(page, 200, 200, [50, 50, 100, 100])); await button(page, 'Crop').tap();
  await drag(page, [22, 12], [17, 12]); await button(page, 'Place').tap(); const { picture } = await state(page); expect(picture.name).toBe('bar.png'); expect(picture.crop.l).toBeCloseTo(.25, 3); expect(picture.crop.r).toBeCloseTo(.375, 2); expect(picture.shapes).toBeUndefined();
  await page.evaluate(() => window.__gw.flushSaves()); await page.reload(); await page.waitForFunction(() => window.__gw?.ready); expect((await state(page)).picture).toEqual(picture);
  await button(page, 'Paste').tap(); await expect(page.locator('#pastePixels')).toBeVisible(); await button(page, 'Crop').tap(); await drag(page, [17, 12], [22, 12]); await button(page, 'Place').tap(); expect((await state(page)).picture.crop.r).toBeCloseTo(.25, 2); // what was cropped off is still there
});
test('nudging a background by less than a pixel changes the pixel view live', async ({ page }) => {
  await boot(page); await button(page, 'Paste').tap(); await choose(page, 'bar.png', await png(page, 200, 200, [50, 50, 100, 100])); await page.locator('[data-pixels="24"]').tap();
  let row = (await loupe(page))[12]; expect([row[1], row[2], row[21], row[22]].map(v => +v.toFixed(1))).toEqual([0, 1, 1, 0]); await button(page, 'Nudge right').tap(); await button(page, 'Nudge right').tap(); row = (await loupe(page))[12]; expect([row[1], row[2], row[21], row[22]].map(v => +v.toFixed(2))).toEqual([0, .75, 1, .25]);
  await page.locator('[data-pixels="16"]').tap(); expect(await loupe(page)).toHaveLength(16);
  const at = await where(page); await drag(page, [12, 12], [12.3, 12.6]); expect(await where(page)).not.toBe(at);
});
test('snap to clearest moves to the position with the most contrast at the chosen size', async ({ page }) => {
  await boot(page); await button(page, 'Paste').tap(); await choose(page, 'bar.png', await png(page, 200, 200, [50, 50, 100, 100])); await page.locator('[data-pixels="24"]').tap();
  await drag(page, [12, 12], [12.3, 11.6]); const soft = (await loupe(page)).flat().filter(v => v > .05 && v < .95).length; expect(soft).toBeGreaterThan(20);
  await button(page, 'Clearest position').tap(); expect((await loupe(page)).flat().filter(v => v > .05 && v < .95).length).toBe(0); await expect(page.locator('#pasteAt')).toContainText(/x \d+\.0[01]  y (\d+\.0[01]|\d+\.99)/);
});
test('Cancel, Escape and another icon leave the icon as it was', async ({ page }) => {
  await boot(page, icon(), [icon({ name: 'two' })]); const before = await state(page);
  for (const leave of [() => button(page, 'Cancel').tap(), () => page.keyboard.press('Escape'), () => button(page, 'Paste').tap(), () => page.evaluate(() => window.__gw.loadGlyph(1))]) {
    await button(page, 'Paste').tap(); await paste(page, SVG); await expect(page.locator('#pastePixels')).toBeVisible(); await page.keyboard.press('Delete'); await leave(); await expect(page.locator('#pasteBar')).toBeHidden(); expect(await page.locator('[inert]').count()).toBe(0);
  }
  await page.evaluate(() => window.__gw.loadGlyph(0)); const now = await state(page); expect(now.picture).toBeNull(); expect(now.layers).toEqual(before.layers);
});
test('the picture and the original take turns behind the drawing', async ({ page }) => {
  await boot(page, icon({ layers: [empty], redrawReference: { layers: [{ id: 'r', paint: 'stroke', node: BOX }] } })); const original = page.locator('[data-draw="original"]'); await expect(original).toHaveText('Original'); await button(page, 'Paste').tap(); await paste(page, SVG); await button(page, 'Place').tap();
  await expect(original).toHaveText('Picture'); let now = await state(page); expect([now.picture.visible, now.original]).toEqual([true, false]);
  await original.tap(); await expect(original).toHaveText('Original'); now = await state(page); expect([now.picture.visible, now.original]).toEqual([false, true]);
  await original.tap(); await expect(original).toHaveAttribute('aria-pressed', 'false'); await original.tap(); await expect(original).toHaveText('Picture');
  await button(page, 'Paste').tap(); await button(page, 'Remove').tap(); now = await state(page); expect([now.picture, now.original]).toEqual([null, true]);
});
test('something that is not a picture says so and changes nothing', async ({ page }) => {
  await boot(page); await button(page, 'Paste').tap(); await paste(page, 'hello'); await expect(page.locator('.status.err')).toContainText('no picture to paste'); await paste(page, '<svg xmlns="http://www.w3.org/2000/svg"><text>only words</text></svg>'); await expect(page.locator('.status.err')).toContainText('empty'); await expect(page.locator('#pasteEmpty')).toBeVisible(); await button(page, 'Cancel').tap(); expect((await state(page)).picture).toBeNull();
});
for (const [name, viewport] of [['landscape', { width: 1194, height: 750 }], ['portrait', { width: 834, height: 1110 }]]) {
  test(`every control of the Paste view fits and is at least 44 px (${name})`, async ({ page }) => {
    await page.setViewportSize(viewport); await boot(page, icon({ layers: [empty] })); await button(page, 'Paste').tap(); await paste(page, SVG); await button(page, 'Place').tap(); await button(page, 'Paste').tap(); await expect(button(page, 'Remove')).toBeVisible();
    const sizes = await page.evaluate(() => [...document.querySelectorAll('#pasteBar button, #pastePixels button')].filter(el => el.offsetParent).map(el => { const r = el.getBoundingClientRect(); return [el.textContent || el.ariaLabel, Math.min(r.width, r.height) >= 43.9 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight]; })); expect(sizes.length).toBe(19); expect(sizes.filter(([, ok]) => !ok)).toEqual([]);
    const [panel, credit] = await Promise.all(['#pastePixels', '#pasteCredit'].map(id => page.locator(id).boundingBox())); expect(credit.y + credit.height).toBeLessThanOrEqual(panel.y + panel.height);
    const m = await page.evaluate(() => ['#pasteArt', '#canvas'].map(id => { const { a, e, f } = document.querySelector(id).getScreenCTM(); return [a, e, f].map(Math.round); })); expect(m[0]).toEqual(m[1]);
  });
}

/** pastes an SVG, optionally crops from one place to another, and gives what Make editable makes */
async function editable(page, body, crop) {
  await boot(page, icon({ layers: [empty] })); await button(page, 'Paste').tap(); await paste(page, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${body}</svg>`); await expect(page.locator('#pastePixels')).toBeVisible();
  if (crop) { await button(page, 'Crop').tap(); await drag(page, ...crop); } await button(page, 'Make editable').tap();
  return page.evaluate(() => window.__gw.core.resolve(window.__gw.S.glyph).map(({ d, paint }) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); document.querySelector('#canvas').append(p); const { x, y, width, height } = p.getBBox(); p.remove(); return { paint, box: [x, y, width, height].map(v => Math.round(v * 10) / 10), parts: d.match(/M/gi).length }; }));
}
test('Make editable leaves out what the crop hides, of solids and of lines', async ({ page }) => {
  expect((await editable(page, '<rect width="100" height="100"/>', [[2, 12], [12, 12]]))[0].box).toEqual([12, 2, 10, 20]);
  const line = (await editable(page, '<path d="M10 20H90M10 80H90" fill="none" stroke="#000" stroke-width="10"/>', [[2, 12], [12, 12]])); expect(line).toHaveLength(1); expect(line[0].parts).toBe(2); expect(line[0].box[0]).toBe(12); expect(line[0].box[2]).toBeCloseTo(10, 1);
});
test('a white line over a solid cuts it when the shapes become editable', async ({ page }) => {
  const [solid, ...others] = await editable(page, '<rect width="100" height="100"/><path d="M0 50H100" fill="none" stroke="#fff" stroke-width="10"/>'); expect(others).toEqual([]); expect(solid.parts).toBe(2); expect(solid.box).toEqual([2, 2, 20, 20]);
  expect((await editable(page, '<rect width="100" height="100"/><circle cx="50" cy="50" r="25" fill="none" stroke="#fff" stroke-width="10"/>'))[0].parts).toBe(3); // the rest, and the disc inside the ring
});
test('Escape leaves the Paste view from the paste box too', async ({ page }) => {
  await boot(page); await button(page, 'Paste').tap(); await page.locator('#pasteBox').focus(); await page.keyboard.press('Escape'); await expect(page.locator('#pasteBar')).toBeHidden();
});

test('a mostly black picture looks the same when it is opened again', async ({ page }) => {
  await boot(page); await button(page, 'Paste').tap(); await paste(page, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100"/><path d="M0 50H100" stroke="#fff" stroke-width="10"/></svg>'); await expect(page.locator('#pastePixels')).toBeVisible();
  const first = await loupe(page); expect(first[5][12]).toBe(1); expect(first[12][12]).toBeLessThan(.1); await button(page, 'Place').tap(); await button(page, 'Paste').tap(); await expect(page.locator('#pastePixels')).toBeVisible(); const again = await loupe(page); expect(Math.max(...again.flatMap((row, y) => row.map((v, x) => Math.abs(v - first[y][x]))))).toBeLessThan(.02);
});
