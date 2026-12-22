import { test, expect } from '@playwright/test';
import { showPlace } from './helpers.js';
// TOUCH-02 slice 1b, side panels. Spec: wiki/product-spec/ipad-draw.md (local wiki).

const boot = async (page, width, height) => { await page.setViewportSize({ width, height }); await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready); await showPlace(page, 'icon'); };
const pane = (page, name) => page.getByRole('group', { name: 'Editor panes' }).getByRole('button', { name, exact: true });
const canvasWidth = async page => (await page.locator('.col-centre').boundingBox()).width;

for (const [device, width, height] of [['iPad', 1376, 960], ['Mac', 1500, 900]]) test(`each sidebar collapses and gives its space to the canvas (${device})`, async ({ page }) => {
  await boot(page, width, height); const start = await canvasWidth(page);
  await expect(pane(page, 'Icons')).toHaveAttribute('aria-expanded', 'true'); await expect(pane(page, 'Inspector')).toHaveAttribute('aria-expanded', 'true');
  await pane(page, 'Icons').click(); await expect(page.locator('#pane-left')).toBeHidden(); await expect(pane(page, 'Icons')).toHaveAttribute('aria-expanded', 'false');
  expect(await canvasWidth(page)).toBeCloseTo(start + 272 + 8, 0); await expect(page.locator('#pane-right')).toBeVisible();
  await pane(page, 'Inspector').click(); await expect(page.locator('#pane-right')).toBeHidden();
  expect(await canvasWidth(page)).toBeCloseTo(width - 32, 0);
  await pane(page, 'Icons').click(); await pane(page, 'Inspector').click(); expect(await canvasWidth(page)).toBeCloseTo(start, 0);
});

test('a collapsed sidebar stays collapsed after a reload', async ({ page }) => {
  await boot(page, 1376, 960); await pane(page, 'Icons').click(); await expect(page.locator('#pane-left')).toBeHidden();
  await page.reload(); await page.waitForFunction(() => window.__gw?.ready);
  await expect(page.locator('#pane-left')).toBeHidden(); await expect(page.locator('#pane-right')).toBeVisible();
});

test('the sidebar buttons stay at the top right at every width', async ({ page }) => {
  await boot(page, 1376, 960);
  for (const width of [1500, 1376, 1194, 1032, 820, 430]) {
    await page.setViewportSize({ width, height: 900 });
    const box = await page.getByRole('group', { name: 'Editor panes' }).boundingBox();
    expect(box.y, `${width}`).toBeLessThan(12); expect(width - box.x - box.width, `${width}`).toBeLessThanOrEqual(16);
    const covered = await page.evaluate(b => [...document.querySelectorAll('header.bar > *')].filter(e => !e.matches('.responsive-pane-controls') && e.checkVisibility()).map(e => e.getBoundingClientRect()).some(r => r.width && r.right > b.x && r.left < b.x + b.width && r.bottom > b.y && r.top < b.y + b.height), box);
    expect(covered, `${width}`).toBe(false);
  }
});

test('Inspector in the Library place returns to the icon with the sidebar open', async ({ page }) => {
  await boot(page, 1376, 960); await pane(page, 'Inspector').click(); await showPlace(page, 'library');
  await expect(pane(page, 'Inspector')).toHaveAttribute('aria-expanded', 'false'); await pane(page, 'Inspector').click();
  await expect(page.locator('#libraryPlace')).toBeHidden(); await expect(page.locator('#pane-right')).toBeVisible();
});

test('starting an app icon opens the collapsed sidebar that holds its controls', async ({ page }) => {
  await boot(page, 1376, 960); await pane(page, 'Icons').click(); await page.locator('#drawingMode').selectOption('app-icon');
  await expect(page.locator('#pane-left')).toBeVisible(); await expect(page.locator('#appIconStudio')).toBeVisible();
});

test('the icon list reaches the bottom of its sidebar and is the only thing that scrolls there', async ({ page }) => {
  await boot(page, 1376, 960);
  await page.evaluate(async () => { const glyph = i => ({ name: `icon-${i}`, layers: [{ id: 'a', paint: 'fill', node: { shape: 'rect', x: 4, y: 4, w: 16, h: 16 } }] }); await window.__gw.importLibraryText(JSON.stringify({ glyphs: Array.from({ length: 200 }, (_, i) => glyph(i)) }), 'many.json', 'replace'); });
  const at = await page.evaluate(() => { const side = document.querySelector('#pane-left'), list = document.querySelector('#lib'); return { gap: side.getBoundingClientRect().bottom - list.getBoundingClientRect().bottom, list: list.scrollHeight > list.clientHeight, side: side.scrollHeight > side.clientHeight }; });
  expect(at.gap).toBeLessThan(60); expect(at.list).toBe(true); expect(at.side).toBe(false);
});

// React replaces a button's onclick when it draws the button again, so the panels must not redraw the editor's buttons.
const dead = page => page.evaluate(() => ['#newBtn', '#undoBtn', '#redoBtn', '#revertBtn', '#impFileBtn', '#addLayerBtn', '#dupBtn', '#delBtn', '#proximityMergeBtn', '#zoomFit', '#symScope'].filter(id => { const b = document.querySelector(id); return b.onclick && /^function \w*\(\)\s*\{\s*\}$/.test(String(b.onclick)); }));
for (const [name, width] of [['landscape', 1376], ['portrait', 1032]]) test(`opening and closing a sidebar leaves every editor button working (${name})`, async ({ page }) => {
  await boot(page, width, 960); expect(await dead(page)).toEqual([]); const count = () => page.evaluate(() => window.__gw.S.lib.length), start = await count();
  await pane(page, 'Inspector').click(); await page.keyboard.press('Escape'); if (width > 1180) await pane(page, 'Inspector').click();
  await showPlace(page, 'library'); await showPlace(page, 'icon'); expect(await dead(page)).toEqual([]);
  if (width < 1180) await pane(page, 'Icons').click(); await page.locator('#newBtn').click(); expect(await count()).toBe(start + 1);
});

test('folding the Library panel leaves its buttons working', async ({ page }) => {
  await boot(page, 1376, 960); await page.locator('#libToggle').click(); await page.locator('#libToggle').click(); expect(await dead(page)).toEqual([]);
  const start = await page.evaluate(() => window.__gw.S.lib.length); await page.locator('#newBtn').click(); expect(await page.evaluate(() => window.__gw.S.lib.length)).toBe(start + 1);
});
