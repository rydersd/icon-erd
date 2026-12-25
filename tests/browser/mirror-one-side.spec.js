import { test, expect } from '@playwright/test';
import { openDrawingControls, showPlace } from './helpers.js';
// TOUCH-02 slice 2. Spec: wiki/product-spec/ipad-draw.md (local wiki).

const icon = (children, extra) => ({ name: 'mirror', group: 'Shapes', weight: 1.2, ...extra, layers: [{ id: 'a', name: 'a', paint: 'stroke', node: { op: 'union', children } }] });
const pen = (...pts) => ({ shape: 'pen', closed: false, pts: pts.map(([x, y]) => ({ x, y })) });
async function boot(page, source = icon([])) {
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 'mirror.json', 'replace'); window.__gw.loadGlyph(window.__gw.idx('mirror')); }, source);
  await showPlace(page, 'icon'); await openDrawingControls(page);
}
const mirror = page => page.locator('[data-mirror="x"]').click();
const tap = async (page, x, y) => { const p = await page.evaluate(([x, y]) => { const q = new DOMPoint(x, y).matrixTransform(document.querySelector('#canvas').getScreenCTM()); return { x: q.x, y: q.y }; }, [x, y]); await page.mouse.click(p.x, p.y); };
async function stroke(page, ...points) { await page.evaluate(() => window.__gw.setTool('pen')); for (const [x, y] of points) await tap(page, x, y); await page.keyboard.press('Enter'); }
const recipe = page => page.evaluate(() => JSON.parse(JSON.stringify(window.__gw.S.glyph.layers)));
/** the drawn lines as rounded "x,y x,y" runs, each written from its left or upper end */
const drawn = page => page.evaluate(() => { const w = window.__gw; return w.core.resolve(w.S.glyph).flatMap(l => l.d.split('M').filter(Boolean)).map(d => { const n = d.replace(/Z/g, '').split(/[LC]/).map(p => p.trim().split(/[\s,]+/).slice(-2).map(v => Math.round(+v * 10) / 10)); const [a, b] = [n[0], n.at(-1)]; return (a[0] < b[0] || a[0] === b[0] && a[1] <= b[1] ? n : n.reverse()).map(p => p.join(',')).join(' '); }).sort(); });

test('a stroke across the center with Mirror on draws no second copy of the part that crossed', async ({ page }) => {
  await boot(page); await mirror(page); await stroke(page, [6, 8], [15, 8], [15, 16]);
  const lines = await drawn(page); expect(lines).toHaveLength(1); expect(lines[0].startsWith('6,8 ')).toBe(true); expect(lines[0].endsWith(' 18,8')).toBe(true); expect(lines[0]).not.toContain(',16');
  await page.evaluate(() => { const w = window.__gw; w.S.sel = [{ l: 0, p: [0] }]; w.refresh(true); }); await expect(page.locator('#gForms [data-form]')).toHaveCount(1); await expect(page.locator('#gGhost [data-ghost]')).toHaveCount(0);
  expect((await recipe(page))[0].node.children).toHaveLength(1); // one path is stored, the copy never is
});

test('a stroke drawn on the other side is folded onto the drawing side and shows on both', async ({ page }) => {
  await boot(page, icon([pen([4, 4], [8, 4], [8, 7])])); await mirror(page); const before = await drawn(page);
  expect(before).toEqual(['16,7 16,4 20,4', '4,4 8,4 8,7']);
  await stroke(page, [16, 14], [20, 18]); expect(await drawn(page)).toEqual(['16,14 20,18', ...before.slice(0, 1), '4,18 8,14', ...before.slice(1)].sort());
});

test('a line beside the center lands on it and is drawn once', async ({ page }) => {
  await boot(page); await mirror(page); await stroke(page, [11.7, 5], [11.7, 15]);
  expect(await drawn(page)).toEqual(['12,5 12,15']);
  await stroke(page, [9, 18], [9, 21]); expect(await drawn(page)).toEqual(['12,5 12,15', '15,18 15,21', '9,18 9,21']);
});

test('turning Mirror on over a finished drawing does not double it, and turning it off brings everything back', async ({ page }) => {
  await boot(page, icon([pen([5, 6], [9, 6], [9, 12]), pen([19.3, 6], [15.2, 6.2], [15.2, 12]), pen([6, 20], [18, 20])]));
  const [start, lines] = [await recipe(page), await drawn(page)]; await mirror(page);
  expect(await drawn(page)).toEqual(['15,12 15,6 19,6', '5,6 9,6 9,12', '6,20 12,20 18,20']);
  await mirror(page); expect(await recipe(page)).toEqual(start); expect(await drawn(page)).toEqual(lines);
});

test('an existing mirrored icon looks the same as before', async ({ page }) => {
  // These paths were taken from r157, before one-sided mirroring.
  for (const [symmetry, path] of [
    [{"mirror": "x", "rotate": 1}, 'M6 8L15 8L15 16M18 8L9 8L9 16'],
    [{"mirror": "x", "rotate": 1, "half": true}, 'M9 16L9 8L12 8L15 8L15 16'],
    [{"mirror": "xy", "rotate": 1}, 'M6 8L15 8L15 16M18 16L9 16L9 8M18 8L9 8L9 16M6 16L15 16L15 8'],
    [{"mirror": null, "rotate": 6}, 'M6 8L15 8L15 16M12.464 4.804L16.964 12.598L10.036 16.598M18.464 8.804L13.964 16.598L7.036 12.598M18 16L9 16L9 8M11.536 19.196L7.036 11.402L13.964 7.402M5.536 15.196L10.036 7.402L16.964 11.402'],
  ]) {
    await boot(page, icon([pen([6, 8], [15, 8], [15, 16])], { symmetry }));
    expect(await page.evaluate(() => { const w = window.__gw; return { symmetry: w.S.glyph.symmetry, path: w.core.resolve(w.S.glyph).map(l => l.d).join('|') }; })).toEqual({ symmetry, path });
  }
});

test('a detail moved across the center stays in the drawing', async ({ page }) => {
  await boot(page, icon([{ shape: 'circle', cx: 7, cy: 12, r: 1 }])); await mirror(page);
  const right = () => page.evaluate(() => { const w = window.__gw, b = w.core.resolve(w.S.glyph)[0].d.match(/-?[\d.]+/g).map(Number); return Math.max(...b); });
  expect(await right()).toBeCloseTo(18, 1); await page.evaluate(() => { const w = window.__gw; w.S.glyph.layers[0].node.children[0].cx = 16; w.commit(); w.refresh(true); });
  expect(await right()).toBeCloseTo(17, 1);
});

test('the drawing side is the side that shows more, whatever a cutter covers', async ({ page }) => {
  await boot(page, icon([{ op: 'subtract', children: [{ shape: 'circle', cx: 7, cy: 12, r: 2 }, { shape: 'circle', cx: 18, cy: 12, r: 6 }] }])); await mirror(page);
  expect(await page.evaluate(() => { const w = window.__gw; return [w.S.glyph.symmetry.oneSided, w.core.resolve(w.S.glyph)[0].d.length > 0]; })).toEqual(['left', true]);
});

test('switching to another symmetry ends one-sided mirroring for good', async ({ page }) => {
  await boot(page, icon([pen([5, 6], [9, 6], [9, 12]), pen([19, 16], [17, 16])])); const start = await recipe(page);
  const state = () => page.evaluate(() => ({ side: window.__gw.S.glyph.symmetry.oneSided, marks: JSON.stringify(window.__gw.S.glyph).split(/beforeMirror|unmirrored/).length - 1 }));
  await mirror(page); expect(await state()).toEqual({ side: 'left', marks: 1 });
  await page.locator('[data-rot="2"]').click(); expect(await state()).toEqual({ side: undefined, marks: 0 }); expect(await recipe(page)).toEqual(start);
  await page.locator('[data-rot="1"]').click(); expect(await state()).toEqual({ side: undefined, marks: 0 });
});

test('Mirror in the inspector draws one side too, and draw half replaces it', async ({ page }) => {
  await boot(page, icon([pen([6, 8], [15, 8], [15, 16])])); await page.evaluate(() => { const w = window.__gw; w.S.sel = []; w.refresh(true); });
  await page.locator('#insp label, #insp .f').filter({ hasText: /^mirror/ }).locator('select').selectOption('x');
  expect(await page.evaluate(() => window.__gw.S.glyph.symmetry.oneSided)).toBe('right'); // 11 units of the line are there, 6 on the left
  expect(await drawn(page)).toEqual(['9,16 9,8 12,8 15,8 15,16']);
  await page.locator('#insp label, #insp .f').filter({ hasText: /draw half/ }).locator('input').check();
  expect(await page.evaluate(() => [window.__gw.S.glyph.symmetry.half, window.__gw.S.glyph.symmetry.oneSided])).toEqual([true, undefined]);
});

test('a layer without symmetry keeps points beside the center where they were put', async ({ page }) => {
  await boot(page); await mirror(page); await page.evaluate(() => { const w = window.__gw; w.S.glyph.layers[0].symmetry = false; w.commit(); w.refresh(true); });
  await stroke(page, [11.7, 5], [11.7, 15]); expect(await drawn(page)).toEqual(['11.7,5 11.7,15']);
});

test('a component made from a mirrored drawing keeps its look when the icon stops mirroring', async ({ page }) => {
  await boot(page, icon([pen([5, 6], [9, 6], [9, 12]), pen([19, 16], [17, 16])])); await mirror(page); const look = await drawn(page);
  await page.evaluate(() => { const w = window.__gw, g = w.S.glyph, l = g.layers[0]; l.node = { op: 'union', symmetry: JSON.parse(JSON.stringify(g.symmetry)), symmetryStage: 'layer', children: [l.node] }; l.symmetry = false; w.commit(); w.refresh(true); });
  expect(await drawn(page)).toEqual(look); await mirror(page); expect(await drawn(page)).toEqual(look);
});
