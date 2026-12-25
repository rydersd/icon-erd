import { test, expect } from '@playwright/test';

// Guides, Original and the two snaps in the corner of the canvas.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const BOX = { shape: 'rect', name: 'b', x: 5, y: 5, w: 14, h: 14 };
const icon = { name: 'one', group: 'Shapes', weight: 1.4, layers: [{ id: 'l', name: 'l', paint: 'stroke', node: { op: 'union', children: [BOX] } }], redrawReference: { layers: [{ id: 'r', paint: 'stroke', node: BOX }] } };
async function boot(page) { await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready); await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 'v.json', 'replace'); window.__gw.loadGlyph(0); }, icon); }
const button = (page, name) => page.getByRole('button', { name, exact: true }), main = page => page.locator('[data-draw="view"]'), signs = page => main(page).locator('span:visible').evaluateAll(all => all.map(e => e.dataset.on));

test('closed it shows what is on, open it has the four switches, and an eye when nothing is on', async ({ page }) => {
  await boot(page); expect(await signs(page)).toEqual(['guides', 'original', 'snap', 'lines']); await expect(main(page)).toHaveAttribute('aria-expanded', 'false'); await expect(button(page, 'Snap grid')).toBeHidden(); const canvas = await page.locator('#canvas').boundingBox();
  await main(page).tap(); await expect(main(page)).toHaveAttribute('aria-expanded', 'true'); for (const name of ['Guides', 'Original', 'Snap grid', 'Snap lines']) await expect(button(page, name)).toHaveAttribute('aria-pressed', 'true'); expect(await page.locator('#canvas').boundingBox()).toEqual(canvas);
  await button(page, 'Original').tap(); await main(page).tap(); expect(await signs(page)).toEqual(['guides', 'snap', 'lines']); await main(page).tap(); await button(page, 'Guides').tap(); await button(page, 'Snap grid').tap(); await button(page, 'Snap lines').tap(); await main(page).tap(); expect(await signs(page)).toEqual(['view']); await expect(main(page)).toHaveAttribute('aria-label', 'Canvas options, nothing on');
});
test('open or closed is remembered', async ({ page }) => {
  await boot(page); await main(page).tap(); await page.reload(); await page.waitForFunction(() => window.__gw?.ready); await expect(button(page, 'Guides')).toBeVisible();
});
for (const [width, height] of [[1376, 1000], [1194, 750], [1032, 1300], [834, 1110]]) test(`it covers nothing inside the live area at ${width} wide, and is easy to hit`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await boot(page); await main(page).tap();
  const found = await page.evaluate(() => { const m = document.querySelector('#canvas').getScreenCTM(), a = new DOMPoint(2, 2).matrixTransform(m), z = new DOMPoint(22, 22).matrixTransform(m), bar = document.querySelector('#drawView').getBoundingClientRect(); return { over: bar.right > a.x + 1 && bar.left < z.x && bar.bottom > a.y + 1 && bar.top < z.y, small: [...document.querySelectorAll('#drawView button')].filter(b => { const r = b.getBoundingClientRect(); return r.width < 43.9 || r.height < 43.9; }).map(b => b.textContent) }; }); expect(found).toEqual({ over: false, small: [] });
});
