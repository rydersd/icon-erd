import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { unzipSync } from 'fflate';
import { test, expect } from '@playwright/test';
import { showPlace } from './helpers.js';

const golden = name => new URL(`./fixtures/export-goldens/${name}`, import.meta.url);
const boot = async page => { await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready); };
const sheet = page => page.locator('dialog#exportSheet');
const openSheet = async page => { await page.locator('#exportSheetBtn').click(); await expect(sheet(page)).toBeVisible(); };
const choose = async (page, scope, format) => {
  await sheet(page).locator(`input[name="exportScope"][value="${scope}"]`).check();
  await sheet(page).locator(`input[name="exportFormat"][value="${format}"]`).check();
};
const download = async (page, selector) => {
  const pending = page.waitForEvent('download');
  await page.locator(selector).click();
  const file = await pending;
  return { filename: file.suggestedFilename(), bytes: await readFile(await file.path()) };
};
const pngSize = bytes => ({ width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) });
const withoutVolatileExportFields = text => {
  const value = JSON.parse(text);
  delete value.exportedAt;
  return value;
};

test('Export… opens the sheet with focus on the scope and Escape returns focus to the button', async ({ page }) => {
  await boot(page);
  await openSheet(page);
  await expect(sheet(page).locator('input[name="exportScope"]').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(sheet(page)).not.toBeVisible();
  await expect(page.locator('#exportSheetBtn')).toBeFocused();
});

test('the sheet defaults to This icon in the Icon place and Whole library in the Library place', async ({ page }) => {
  await boot(page);
  await openSheet(page);
  await expect(sheet(page).locator('input[name="exportScope"][value="icon"]')).toBeChecked();
  await page.keyboard.press('Escape');
  await showPlace(page, 'library', 'output');
  await openSheet(page);
  await expect(sheet(page).locator('input[name="exportScope"][value="library"]')).toBeChecked();
});

test('each scope offers only its formats', async ({ page }) => {
  await boot(page);
  await openSheet(page);
  for (const [scope, formats] of Object.entries({
    icon: ['zip', 'svg-live', 'svg-fixed', 'png', 'json', 'text'],
    edited: ['zip'], library: ['zip', 'tokens'],
  })) {
    await sheet(page).locator(`input[name="exportScope"][value="${scope}"]`).check();
    const visibleFormats = await sheet(page).locator('input[name="exportFormat"]:visible').evaluateAll(inputs => inputs.map(input => input.value));
    expect(visibleFormats).toEqual(formats);
  }
});

test('ZIP options appear only for ZIP and keep their stored values after reload', async ({ page }) => {
  await boot(page);
  await openSheet(page);
  await choose(page, 'library', 'zip');
  await expect(page.locator('#exportStructure')).toBeVisible();
  await page.locator('#exportRoot').fill('icons');
  await page.locator('#exportRoot').press('Tab');
  await choose(page, 'icon', 'png');
  await expect(page.locator('#exportStructure')).toBeHidden();
  await page.reload(); await page.waitForFunction(() => window.__gw?.ready);
  await openSheet(page); await choose(page, 'library', 'zip');
  await expect(page.locator('#exportRoot')).toHaveValue('icons');
});

test('Export ZIP for each scope downloads the same file name pattern as before', async ({ page }) => {
  await boot(page);
  for (const [scope, exportScope, id] of [['icon', 'one', '#expOne'], ['edited', 'edited', '#expEdited'], ['library', 'all', '#expAll']]) {
    if (scope === 'edited') await page.evaluate(() => { const w = window.__gw; w.S.glyph.weight += 0.1; w.commit(); w.refresh(true); });
    await openSheet(page);
    await choose(page, scope, 'zip');
    expect((await download(page, id)).filename).toMatch(new RegExp(`^glyph-library-${exportScope}-\\d{8}-\\d{4}\\.zip$`));
  }
});

test('SVG, PNG, JSON and Text formats produce the same output as the old buttons: JSON', async ({ page }) => {
  await boot(page); await openSheet(page); await choose(page, 'icon', 'json');
  await page.locator('#expJson').click();
  await expect(page.locator('#ioText')).toBeVisible(); await expect(page.locator('#copyBtn')).toBeVisible();
  expect(withoutVolatileExportFields(await page.locator('#ioText').inputValue())).toEqual(withoutVolatileExportFields(await readFile(golden('json.txt'), 'utf8')));
});

test('SVG, PNG, JSON and Text formats produce the same output as the old buttons: SVG, live', async ({ page }) => {
  await boot(page); await openSheet(page); await choose(page, 'icon', 'svg-live');
  await page.locator('#expSvg').click();
  await expect(page.locator('#ioText')).toBeVisible(); await expect(page.locator('#copyBtn')).toBeVisible();
  await expect(page.locator('#ioText')).toHaveValue(await readFile(golden('svg-live.svg'), 'utf8'));
});

test('SVG, PNG, JSON and Text formats produce the same output as the old buttons: SVG, fixed and Download SVG', async ({ page }) => {
  await boot(page); await openSheet(page); await choose(page, 'icon', 'svg-fixed');
  await page.locator('#expBaked').click();
  await expect(page.locator('#ioText')).toBeVisible(); await expect(page.locator('#copyBtn')).toBeVisible();
  await expect(page.locator('#ioText')).toHaveValue(await readFile(golden('svg-fixed.svg'), 'utf8'));
  const expected = await readFile(golden('download-svg.svg'));
  const metadata = JSON.parse(await readFile(golden('download-svg.json'), 'utf8'));
  const actual = await download(page, '#downloadSvg');
  expect(actual.filename).toBe(metadata.filename); expect(actual.bytes).toEqual(expected);
});

test('SVG, PNG, JSON and Text formats produce the same output as the old buttons: PNG', async ({ page }) => {
  await boot(page); await openSheet(page); await choose(page, 'icon', 'png');
  const actual = await download(page, '#downloadPng');
  const expected = JSON.parse(await readFile(golden('download-png.json'), 'utf8'));
  expect({ filename: actual.filename, ...pngSize(actual.bytes) }).toEqual({ filename: expected.filename, width: expected.width, height: expected.height });
  if (expected.sha256) expect(createHash('sha256').update(actual.bytes).digest('hex')).toBe(expected.sha256);
});

test('SVG, PNG, JSON and Text formats produce the same output as the old buttons: ZIP entries', async ({ page }) => {
  await boot(page);
  const expected = JSON.parse(await readFile(golden('zip-entries.json'), 'utf8'));
  for (const [scope, id, key] of [['icon', '#expOne', 'one'], ['edited', '#expEdited', 'edited'], ['library', '#expAll', 'all']]) {
    if (scope === 'edited') await page.evaluate(() => { const w = window.__gw; w.S.glyph.weight += 0.1; w.commit(); w.refresh(true); });
    await openSheet(page);
    await choose(page, scope, 'zip');
    expect(Object.keys(unzipSync((await download(page, id)).bytes)).sort()).toEqual(expected[key]);
  }
});

test('the old Export / Import and Export ZIP panels are gone and every moved id still resolves inside the sheet', async ({ page }) => {
  await boot(page);
  await expect(page.locator('[data-collapse="ioH"], .export-options')).toHaveCount(0);
  await openSheet(page);
  for (const id of ['exportStructure', 'exportRoot', 'exportSVGs', 'exportPNGs', 'expOne', 'expEdited', 'expAll', 'expJson', 'expSvg', 'expBaked', 'downloadSvg', 'downloadPng', 'copyBtn', 'importBtn', 'ioText', 'statsLine']) {
    await expect(sheet(page).locator(`#${id}`), id).toHaveCount(1);
  }
});

test('the export shortcut opens the sheet and is ignored while another dialog or menu is open', async ({ page }) => {
  await boot(page);
  await page.keyboard.press('Meta+Alt+E'); await expect(sheet(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await showPlace(page, 'library', 'versions');
  await page.locator('#libraryVersionsBtn').click(); await expect(page.locator('#libraryVersionsDialog')).toBeVisible();
  await page.keyboard.press('Meta+Alt+E'); await expect(sheet(page)).not.toBeVisible();
});

test('guided repair locks Export…', async ({ page }) => {
  await boot(page);
  await page.evaluate(async () => window.__gw.importLibraryText(JSON.stringify([{ name: 'disc', group: 'Shapes', weight: 1.2, layers: [{ id: 'disc', paint: 'fill', node: { shape: 'circle', cx: 12, cy: 12, r: 5 } }] }]), 'test.json', 'replace'));
  await showPlace(page, 'library', 'organize');
  await page.locator('#insetReviewBtn').click(); await page.getByRole('button', { name: 'Repair on canvas', exact: true }).click();
  await expect(page.locator('#exportSheetBtn')).toBeDisabled();
  await expect(page.locator('#exportSheetBtn')).toHaveAttribute('inert', '');
});

test('canvas keys are inert while the sheet is open', async ({ page }) => {
  await boot(page);
  const before = await page.evaluate(() => JSON.stringify({ glyph: window.__gw.S.glyph, undo: window.__gw.S.undo }));
  await openSheet(page);
  for (const key of ['Delete', 'V', 'ArrowRight', 'Meta+Z']) await page.keyboard.press(key);
  expect(await page.evaluate(() => JSON.stringify({ glyph: window.__gw.S.glyph, undo: window.__gw.S.undo }))).toBe(before);
});

test('Import pasted JSON closes the sheet before the import dialog opens', async ({ page }) => {
  await boot(page); await openSheet(page); await choose(page, 'icon', 'text');
  await page.locator('#ioText').fill(JSON.stringify({ name: 'pasted', layers: [{ id: 'bar', name: 'Bar', paint: 'stroke', node: { shape: 'line', x1: 4, y1: 12, x2: 20, y2: 12 } }] }));
  await page.locator('#importBtn').click();
  await expect(sheet(page)).not.toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Import icons' })).toBeVisible();
});

test('the sheet reopens on the last scope and format used for this library', async ({ page }) => {
  await boot(page); await openSheet(page); await choose(page, 'library', 'tokens');
  await page.keyboard.press('Escape'); await openSheet(page);
  await expect(sheet(page).locator('input[name="exportScope"][value="library"]')).toBeChecked();
  await expect(sheet(page).locator('input[name="exportFormat"][value="tokens"]')).toBeChecked();
});

const extraIcon = name => JSON.stringify([{ name, layers: [{ id: 'bar', name: 'Bar', paint: 'stroke', node: { shape: 'line', x1: 4, y1: 12, x2: 20, y2: 12 } }] }]);

test('the remembered scope and format survive adding icons to the same library', async ({ page }) => {
  await boot(page); await openSheet(page); await choose(page, 'library', 'tokens');
  await page.keyboard.press('Escape');
  await page.evaluate(async text => { await window.__gw.importLibraryText(text, 'extra.json', 'add'); }, extraIcon('extra-bar'));
  await openSheet(page);
  await expect(sheet(page).locator('input[name="exportScope"][value="library"]')).toBeChecked();
  await expect(sheet(page).locator('input[name="exportFormat"][value="tokens"]')).toBeChecked();
});

test('replacing the library forgets the remembered scope and format', async ({ page }) => {
  await boot(page); await openSheet(page); await choose(page, 'library', 'tokens');
  await page.keyboard.press('Escape');
  await page.evaluate(async text => { await window.__gw.importLibraryText(text, 'other.json', 'replace'); }, extraIcon('other-bar'));
  await showPlace(page, 'icon'); await openSheet(page);
  await expect(sheet(page).locator('input[name="exportScope"][value="icon"]')).toBeChecked();
});

for (const [mode, kept] of [['replace', false], ['add', true]]) {
  test(`import and clean up (${mode}) ${kept ? 'keeps' : 'forgets'} the remembered scope and format`, async ({ page }) => {
    await boot(page); await openSheet(page); await choose(page, 'library', 'tokens');
    await page.keyboard.press('Escape');
    await page.evaluate(async ([text, mode]) => { await window.__gw.importLibraryText(text, 'clean.json', mode, false, true); }, [extraIcon('clean-bar'), mode]);
    await showPlace(page, 'icon'); await openSheet(page);
    await expect(sheet(page).locator(`input[name="exportScope"][value="${kept ? 'library' : 'icon'}"]`)).toBeChecked();
  });
}
