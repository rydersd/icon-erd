import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { showPlace } from './helpers.js';

const HINTS = {
  select: 'Drag to move · double-click isolates · arrows nudge',
  direct: 'Click an anchor · double-click: corner/smooth · ⌫ deletes',
  pen: 'Click or drag anchors · click first to close · Enter ends',
  area: 'Drag or click vertices to select · ⇧ adds · ⌥ subtracts',
};
const OLD_HINT = new URL('./fixtures/old-hint-line.txt', import.meta.url);
const AREA_STATUS = 'Marquee selection: anchors. Shift adds; Option/Alt subtracts. Drag to select. Objects must be fully enclosed.';
const ready = async page => { await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready); };
const sheet = page => page.locator('dialog#gestureSheet');
const hint = page => page.locator('#toolHint');
const openWithKey = async page => { await page.locator('#canvas').focus(); await page.keyboard.press('?'); };
const closeSheet = async page => { await page.keyboard.press('Escape'); await expect(sheet(page)).not.toHaveJSProperty('open', true); };
const state = page => page.evaluate(() => JSON.stringify([window.__gw.S.glyph, window.__gw.S.sel, window.__gw.S.tool]));
const source = { name: 'disc', group: 'Shapes', weight: 1.2, layers: [{ id: 'disc', paint: 'fill', node: { shape: 'circle', cx: 12, cy: 12, r: 5 } }] };
async function repair(page) {
  await ready(page);
  await page.evaluate(async glyph => window.__gw.importLibraryText(JSON.stringify([glyph]), 'gesture-sheet.json', 'replace'), source);
  await showPlace(page, 'library', 'organize');
  await page.locator('#insetReviewBtn').click();
  await page.getByRole('button', { name: 'Repair on canvas', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Guided outline repair' })).toBeVisible();
}

test('the hint line is one sentence of at most 60 characters for each tool', async ({ page }) => {
  await ready(page);
  for (const tool of Object.keys(HINTS)) {
    await page.evaluate(tool => window.__gw.setTool(tool), tool);
    const value = await hint(page).textContent();
    expect(value).toBe(value.trim());
    expect(value.length).toBeGreaterThanOrEqual(1);
    expect(value.length).toBeLessThanOrEqual(60);
    expect(value).not.toMatch(/[\r\n]/);
    expect((value.match(/\.$/g) || []).length).toBeLessThanOrEqual(1);
    expect(value).toBe(HINTS[tool]);
  }
  expect(new Set(Object.values(HINTS)).size).toBe(4);
});

test('the hint line changes when the tool changes', async ({ page }) => {
  await ready(page);
  await page.locator('[data-tool="select"]').click(); const select = await hint(page).textContent();
  await page.locator('#canvas').focus(); await page.keyboard.press('v'); expect(await hint(page).textContent()).toBe(HINTS.select);
  await page.locator('#canvas').focus(); await page.keyboard.press('a'); const direct = await hint(page).textContent();
  await page.locator('#canvas').focus(); await page.keyboard.press('p'); const pen = await hint(page).textContent();
  await page.locator('#areaSelectBtn').click(); const area = await hint(page).textContent();
  expect([select, direct, pen, area]).toEqual(Object.values(HINTS));
  expect(new Set([select, direct, pen, area]).size).toBe(4);
  await repair(page);
  expect(await hint(page).textContent()).toBe(HINTS.direct);
});

test('the hint line shows the Select sentence on load', async ({ page }) => {
  await ready(page);
  await expect(hint(page)).toHaveText(HINTS.select);
});

test('? opens the gesture sheet and Escape returns focus to the opener', async ({ page }) => {
  await ready(page);
  await page.evaluate(() => { window.__gw.S.sel = [{ l: 0, p: [] }]; window.__gw.refresh(true); });
  const before = await page.evaluate(() => JSON.stringify(window.__gw.S.sel));
  await openWithKey(page); await expect(sheet(page)).toBeVisible();
  await closeSheet(page);
  expect(await page.evaluate(() => JSON.stringify(window.__gw.S.sel))).toBe(before);
  expect(await page.evaluate(() => document.activeElement === document.body || document.activeElement === document.querySelector('#canvas'))).toBe(true);
  await page.locator('#gestureSheetBtn').click(); await expect(sheet(page)).toBeVisible();
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page.locator('#gestureSheetBtn')).toBeFocused();
  await page.locator('#gestureSheetBtn').click(); await page.keyboard.press('Escape');
  await expect(page.locator('#gestureSheetBtn')).toBeFocused();
});

test('every clause of the old hint paragraph appears in the sheet', async ({ page }) => {
  await ready(page); await openWithKey(page);
  const clauses = (await readFile(OLD_HINT, 'utf8')).split(/ · |;/).map(value => value.trim()).filter(Boolean);
  const text = await sheet(page).textContent();
  for (const clause of clauses) if (clause !== '⌘Z ⇧⌘Z ⌘D ⌫') expect(text).toContain(clause);
  const shortcuts = page.locator('#gestureShortcuts');
  for (const label of ['Undo', 'Redo', 'Duplicate', 'Delete']) await expect(shortcuts).toContainText(label);
});

test('the shortcuts section shows custom bindings after a rebind', async ({ page }) => {
  await ready(page); await showPlace(page, 'library', 'shortcuts');
  const duplicate = page.getByLabel('Duplicate shortcut', { exact: true });
  await duplicate.fill('Mod+Shift+D'); await duplicate.dispatchEvent('change');
  await showPlace(page, 'icon'); await page.locator('#gestureSheetBtn').click();
  await expect(page.locator('#gestureShortcuts')).toContainText('⇧⌘D');
  expect(await page.locator('#gestureShortcuts').textContent()).not.toMatch(/Duplicate\s+⌘D/);
  await closeSheet(page); await page.reload(); await page.waitForFunction(() => window.__gw?.ready);
  await page.locator('#gestureSheetBtn').click(); await expect(page.locator('#gestureShortcuts')).toContainText('⇧⌘D');
});

test('? is ignored in text fields and while another dialog or menu is open', async ({ page }) => {
  await ready(page); await openWithKey(page); await expect(sheet(page)).toBeVisible(); await closeSheet(page);
  for (const locator of [page.locator('#libSearch'), page.locator('#libFilter')]) {
    await locator.focus(); await page.keyboard.press('?'); await expect(sheet(page)).not.toHaveJSProperty('open', true);
  }
  await page.locator('#importDialog').evaluate(dialog => dialog.showModal()); await page.keyboard.press('?');
  await expect(sheet(page)).not.toHaveJSProperty('open', true); await page.locator('#importDialog').evaluate(dialog => dialog.close());
  await showPlace(page, 'icon'); await page.locator('#areaSelectToggle').click(); await expect(page.locator('#areaSelectionMenu')).toBeVisible();
  await page.keyboard.press('?'); await expect(sheet(page)).not.toHaveJSProperty('open', true);
});

test('? opens the gesture sheet in the Library place', async ({ page }) => {
  await ready(page); await showPlace(page, 'library', 'tokens');
  await page.locator('#libraryPlace nav [data-library-section="tokens"]').focus(); await page.keyboard.press('?');
  await expect(sheet(page)).toBeVisible();
});

test('canvas keys are inert while the sheet is open', async ({ page }) => {
  await ready(page); await page.evaluate(() => { window.__gw.S.sel = [{ l: 0, p: [] }]; window.__gw.refresh(true); });
  const before = await state(page); await openWithKey(page);
  for (const key of ['Delete', 'v', 'a', 'p', 't', 'ControlOrMeta+d', 'ControlOrMeta+g', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) await page.keyboard.press(key);
  expect(await state(page)).toBe(before);
});

test('the sheet is reachable during guided repair', async ({ page }) => {
  await repair(page); await page.locator('#canvas').focus(); await page.keyboard.press('?'); await expect(sheet(page)).toBeVisible(); await closeSheet(page);
  await expect(page.locator('#gestureSheetBtn')).not.toBeDisabled(); await page.locator('#gestureSheetBtn').click(); await expect(sheet(page)).toBeVisible(); await closeSheet(page);
  expect(await page.evaluate(() => window.__gw.S.tool)).toBe('direct');
});

test('the gesture sheet button is reachable at 1000 px', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 900 }); await ready(page);
  await expect(page.locator('#gestureSheetBtn')).toBeVisible(); await page.locator('#gestureSheetBtn').click(); await expect(sheet(page)).toBeVisible();
});

test('the Library shortcuts link closes the sheet and shows the shortcuts section', async ({ page }) => {
  await ready(page); await page.locator('#gestureSheetBtn').click();
  await page.locator('#gestureShortcutsLink').click(); await expect(sheet(page)).not.toHaveJSProperty('open', true);
  await expect(page.locator('#libraryPlace')).toBeVisible(); await expect(page.locator('#shortcutFields')).toBeVisible();
  await expect(page.locator('#libraryPlace nav [data-library-section="shortcuts"]')).toBeFocused();
});

test('the area status sentence is unchanged', async ({ page }) => {
  await ready(page); await page.evaluate(() => window.__gw.setTool('area'));
  await expect(page.locator('#status')).toHaveText(AREA_STATUS);
});

test('the sheet opens at its title and the button announces it', async ({ page }) => {
  await ready(page);
  await expect(page.locator('#gestureSheetBtn')).toHaveAttribute('aria-haspopup', 'dialog');
  await expect(page.locator('#gestureSheetBtn')).toHaveAttribute('aria-keyshortcuts', '?');
  await page.locator('#gestureSheetBtn').click();
  await expect(page.locator('#gestureSheetTitle')).toBeInViewport();
  await expect(sheet(page)).toContainText('⌘-scroll zooms');
  expect((await sheet(page).textContent()).split('⌘-scroll zooms').length - 1).toBe(1);
});

test('the Library shortcuts link is unavailable during guided repair', async ({ page }) => {
  await repair(page); await page.locator('#gestureSheetBtn').click();
  await expect(page.locator('#gestureShortcutsLink')).toBeDisabled();
});
