import { test, expect } from '@playwright/test';
import { openDisclosure, openExport } from './helpers.js';

const reference = { layers: [{ id: 'old-art', paint: 'stroke', node: { shape: 'circle', cx: 12, cy: 12, r: 8 } }] };
const icon = (name, extra = {}) => ({ name, source: { project: 'illdraw' }, layers: [{ id: 'empty', node: { op: 'union', children: [] } }], redrawReference: structuredClone(reference), ...extra });
const importThroughFile = async (page, glyphs) => {
  await page.locator('#impFile').setInputFiles({ name: 'redraw-reference.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(glyphs)) });
  await page.locator('#confirmImportBtn').click();
};
const ready = async page => { await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready); };

test('reference draws behind artwork in the cyan token, light and dark', async ({ page }) => {
  await ready(page);
  await importThroughFile(page, icon('cyan-reference', { layers: [{ id: 'art', paint: 'stroke', node: { shape: 'line', x1: 4, y1: 12, x2: 20, y2: 12 } }] }));
  await expect(page.locator('#gReference path')).toHaveCount(1);
  await expect(page.locator('#gReference path')).toHaveAttribute('stroke', 'var(--redraw-reference)');
  expect(await page.evaluate(() => {
    const reference = document.querySelector('#gReference'), layers = document.querySelector('#gLayers');
    return !!(reference.compareDocumentPosition(layers) & Node.DOCUMENT_POSITION_FOLLOWING) && getComputedStyle(document.documentElement).getPropertyValue('--redraw-reference').trim();
  })).toBe('#9be8f2');
  await page.getByRole('button', { name: 'Dark theme' }).click();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--redraw-reference').trim())).toBe('#4aa9b5');
});

test('clicks on the reference select nothing', async ({ page }) => {
  await ready(page); await importThroughFile(page, icon('locked-reference'));
  await openDisclosure(page, '[data-collapse="geometryH"]');
  const box = await page.locator('#gReference path').boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + 1);
  await expect(page.locator('#geometrySummary')).toContainText('Showing all objects.');
  await expect(page.locator('#gSel > *')).toHaveCount(0);
});

test('an icon with only a reference exports no drawn geometry', async ({ page }) => {
  await ready(page); await importThroughFile(page, icon('reference-only'));
  await openExport(page, 'icon', 'text'); await page.locator('#expBaked').click();
  expect(await page.locator('#ioText').inputValue()).not.toContain('<path');
});

test('hide, show and delete are saved, and undo restores them', async ({ page }) => {
  await ready(page); await importThroughFile(page, icon('reference-controls'));
  await expect(page.locator('#gReference path')).toHaveCount(1);
  await page.getByRole('button', { name: 'Hide redraw reference' }).click();
  await expect(page.locator('#gReference path')).toHaveCount(0);
  await page.evaluate(() => window.__gw.flushSaves()); await page.reload(); await page.waitForFunction(() => window.__gw?.ready);
  await expect(page.getByRole('button', { name: 'Show redraw reference' })).toBeVisible();
  await expect(page.locator('#gReference path')).toHaveCount(0);
  await page.getByRole('button', { name: 'Show redraw reference' }).click();
  await expect(page.locator('#gReference path')).toHaveCount(1);
  await page.getByRole('button', { name: 'Delete redraw reference' }).click();
  await expect(page.locator('#redrawReferenceControls')).toBeHidden();
  await expect(page.locator('#gReference path')).toHaveCount(0);
  await page.locator('#undoBtn').click();
  await expect(page.getByRole('button', { name: 'Hide redraw reference' })).toBeVisible();
  await expect(page.locator('#gReference path')).toHaveCount(1);
});

test('invalid redraw-reference import leaves library, storage, and open icon unchanged', async ({ page }) => {
  await ready(page);
  const beforeName = await page.locator('#hdrName').textContent();
  const beforeLibrary = await page.locator('#lib .lib-item').evaluateAll(items => items.map(item => item.dataset.name));
  await page.locator('#impFile').setInputFiles({ name: 'invalid-redraw-reference.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify([
    icon('valid-but-not-imported'),
    icon('bad-reference', { redrawReference: { layers: {} } }),
  ])) });
  await expect(page.locator('#status')).toContainText('bad-reference: invalid redraw reference');
  await expect(page.locator('#hdrName')).toHaveText(beforeName || '');
  expect(await page.locator('#lib .lib-item').evaluateAll(items => items.map(item => item.dataset.name))).toEqual(beforeLibrary);
  await page.reload(); await page.waitForFunction(() => window.__gw?.ready);
  await expect(page.locator('#hdrName')).toHaveText(beforeName || '');
  expect(await page.locator('#lib .lib-item').evaluateAll(items => items.map(item => item.dataset.name))).toEqual(beforeLibrary);
});

test('library counts and tile marks match each redraw state without overlap', async ({ page }) => {
  await ready(page);
  await importThroughFile(page, [
    icon('needs'),
    icon('progress', { layers: [{ id: 'art', node: { shape: 'line', x1: 4, y1: 4, x2: 20, y2: 20 } }] }),
    icon('published', { published: { version: 1 } }),
    { name: 'local', layers: [{ id: 'art', node: { shape: 'circle', cx: 12, cy: 12, r: 4 } }] },
  ]);
  await expect(page.locator('#libRedrawStates')).toHaveText('Needs drawing: 1 · In progress: 1 · Published: 1');
  await expect(page.locator('.lib-item[data-redraw-state="needs-drawing"]')).toHaveCount(1);
  await expect(page.locator('.lib-item[data-redraw-state="in-progress"]')).toHaveCount(1);
  await expect(page.locator('.lib-item[data-redraw-state="published"]')).toHaveCount(1);
  expect(await page.locator('.lib-item[data-redraw-state]').evaluateAll(items => items.every(tile => {
    const mark = tile.querySelector('.redraw-state-mark').getBoundingClientRect();
    const pick = tile.querySelector('.library-pick').getBoundingClientRect();
    const clear = other => mark.right <= other.left || other.right <= mark.left || mark.bottom <= other.top || other.bottom <= mark.top;
    return [pick, ...['.lbl-name', '.thumb', '.prov-dot'].map(part => tile.querySelector(part).getBoundingClientRect())].every(clear);
  }))).toBe(true);
});
