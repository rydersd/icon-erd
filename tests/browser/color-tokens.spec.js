import { test, expect } from '@playwright/test';
import { closeExport, openDisclosures, openExport, showPlace } from './helpers.js';

const tokens = (blue = '#0055ff', extra = {}) => ({ color: { $type: 'color', brand: { $value: blue }, icon: { active: { $value: '{color.brand}' } }, sun: { $value: '#ff8800' }, ...extra } });
const icon = (name, layers) => ({ name, layers: layers.map((layer, i) => ({ id: `l${i}`, name: `Layer ${i}`, node: { shape: 'rect', x: 4 + i, y: 4, w: 10, h: 10 }, ...layer })) });
const boot = async page => { await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready); await page.evaluate(() => window.__gw.ready); };
const link = (page, document, name = 'app.tokens.json') => page.locator('#tokensFile').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(document)) });
const status = page => page.locator('#status');
/** put artwork on the current icon and select its first layer */
const draw = (page, layers) => page.evaluate(layers => { const { S } = window.__gw; S.glyph.layers = layers; S.sel = [{ l: 0, p: null }]; window.__gw.commit(); window.__gw.refresh(true); }, icon('x', layers).layers);
const layer = (page, at = 0) => page.evaluate(at => window.__gw.S.glyph.layers[at], at);
const reload = async page => { await page.evaluate(() => window.__gw.flushSaves()); await page.reload(); await page.waitForFunction(() => window.__gw?.ready); };

test('the right panel starts with a warning until the library has color tokens', async ({ page }) => {
  await boot(page);
  const notice = page.getByRole('note', { name: /No design tokens/ });
  await expect(notice).toBeVisible();
  const first = await page.evaluate(() => [...document.querySelectorAll('#pane-right > *')].filter(el => el.checkVisibility() && el.getBoundingClientRect().height > 0)[0].id);
  expect(first).toBe('tokenNotice');
  const chooser = page.waitForEvent('filechooser'); await notice.getByRole('button', { name: 'Link tokens file…' }).click(); await chooser;
  await link(page, { space: { small: { $type: 'number', $value: 4 } } }, 'numbers.json');
  await expect(page.locator('#tokenNoticeText')).toHaveText('No color tokens in numbers.json. Colors here are not tied to a design system.');
  await link(page, tokens());
  await expect(page.locator('#tokenNotice')).toBeHidden();
  await expect(status(page)).toHaveText('Linked app.tokens.json: 3 color tokens');
  await reload(page); await expect(page.locator('#tokenNotice')).toBeHidden();
  await page.locator('#undoBtn').click(); await expect(page.locator('#tokenNoticeText')).toContainText('numbers.json');
  await page.locator('#undoBtn').click(); await expect(notice).toBeVisible();
});

test('without tokens a layer keeps its plain color field, and linking changes no artwork', async ({ page }) => {
  await boot(page); await draw(page, [{ color: '#123456' }]);
  await expect(page.getByLabel('custom color (#hex)')).toHaveValue('#123456');
  await expect(page.getByLabel('Layer color', { exact: true })).toHaveCount(0);
  await link(page, tokens());
  await expect(page.getByLabel('Layer color', { exact: true })).toHaveValue('custom');
  await expect(page.getByLabel('custom color (#hex)')).toHaveValue('#123456');
  expect((await layer(page)).color).toBe('#123456'); expect((await layer(page)).colorToken).toBeUndefined();
});

test('a layer takes a token, follows a newer file, and undo brings back both', async ({ page }) => {
  await boot(page); await draw(page, [{ paint: 'fill' }, { color: '#222222' }]); await link(page, tokens());
  const choice = page.getByLabel('Layer color', { exact: true });
  await expect(choice).toHaveValue('role');
  await choice.selectOption({ label: 'color.icon.active' });
  expect(await layer(page)).toMatchObject({ color: '#0055ff', colorToken: 'color.icon.active' });
  await expect(page.getByLabel('custom color (#hex)')).toHaveCount(0);
  await expect(page.locator('.color-chip')).toHaveCSS('background-color', 'rgb(0, 85, 255)');
  await link(page, tokens('#cc0000'));
  expect((await layer(page)).color).toBe('#cc0000'); expect((await layer(page, 1)).color).toBe('#222222');
  await expect(page.locator('#gLayers [fill="#cc0000"]').first()).toBeAttached();
  await page.locator('#undoBtn').click(); expect((await layer(page)).color).toBe('#0055ff');
  await page.locator('#redoBtn').click(); expect((await layer(page)).color).toBe('#cc0000');
  await reload(page); expect(await layer(page)).toMatchObject({ color: '#cc0000', colorToken: 'color.icon.active' });
});

test('a color keeps its last value and says so when its token has gone', async ({ page }) => {
  await boot(page); await draw(page, [{}]); await link(page, tokens());
  await page.getByLabel('Layer color', { exact: true }).selectOption({ label: 'color.sun' });
  await link(page, { color: { $type: 'color', brand: { $value: '#0055ff' }, clear: { $value: '#00000080' } } });
  await expect(status(page)).toHaveText('Linked app.tokens.json: 1 color token · 1 skipped (transparent, not sRGB, or a broken reference) · icons keep their last color for color.sun, not in this file');
  await expect(page.getByLabel('Layer color', { exact: true }).locator('option:checked')).toHaveText('color.sun (not in the tokens file)');
  expect((await layer(page)).color).toBe('#ff8800');
  await page.getByLabel('Layer color', { exact: true }).selectOption('custom');
  expect((await layer(page)).colorToken).toBeUndefined(); expect((await layer(page)).color).toBe('#ff8800');
  await expect(page.getByLabel('custom color (#hex)')).toHaveValue('#ff8800');
  await page.getByLabel('Layer color', { exact: true }).selectOption('role'); expect((await layer(page)).color).toBeUndefined();
});

test('library Fill, Stroke and Accent take tokens and are then read only', async ({ page }) => {
  await boot(page); await showPlace(page, 'library', 'colors');
  await expect(page.locator('#libraryFillColorTokenRow')).toBeHidden();
  await link(page, tokens());
  for (const name of ['Fill', 'Stroke', 'Accent']) await expect(page.getByLabel(`${name} from token`)).toHaveValue('');
  await page.getByLabel('Fill from token').selectOption({ label: 'color.brand' });
  await expect(page.locator('#libraryFillColor')).toHaveValue('#0055ff'); await expect(page.locator('#libraryFillColor')).toBeDisabled();
  await expect(page.locator('#libraryFillToken')).toHaveValue('--color-brand'); await expect(page.locator('#libraryStrokeColor')).toBeEnabled();
  await page.locator('#libraryColorMode').selectOption('multicolor');
  await link(page, tokens('#00aa00')); await expect(page.locator('#libraryFillColor')).toHaveValue('#00aa00');
  await link(page, { other: { $type: 'color', $value: '#000000' } }); await expect(status(page)).toContainText('missing color.brand'); await expect(page.locator('#libraryFillColor')).toHaveValue('#00aa00');
  await page.getByLabel('Fill from token').selectOption(''); await expect(page.locator('#libraryFillColor')).toBeEnabled(); await expect(page.locator('#libraryFillColor')).toHaveValue('#00aa00');
});

test('an app icon fill and its gradient stops take tokens', async ({ page }) => {
  await boot(page); await draw(page, [{ paint: 'fill' }]); await page.locator('#drawingMode').selectOption('app-icon'); await link(page, tokens());
  await page.locator('#appIconStudio').getByLabel('Fill token', { exact: true }).selectOption({ label: 'color.sun' });
  expect(await layer(page)).toMatchObject({ fillColor: '#ff8800', fillToken: 'color.sun' });
  await expect(page.locator('#appIconStudio').getByLabel('Fill color', { exact: true })).toBeDisabled();
  await page.getByLabel('App icon fill type').selectOption('linear');
  await page.getByLabel('Stop 1 token', { exact: true }).selectOption({ label: 'color.brand' });
  await page.getByRole('button', { name: 'Add gradient stop' }).click(); await link(page, tokens('#00aa00'));
  const { stops } = (await layer(page)).fillGradient; expect(stops).toHaveLength(3); expect(stops.filter(stop => stop.token === 'color.brand').map(stop => stop.color)).toEqual(['#00aa00', '#00aa00']);
  await page.getByLabel('Stop 1 token', { exact: true }).selectOption('');
  await expect(page.getByLabel('Stop 1 color', { exact: true })).toBeEnabled();
  expect((await layer(page)).fillGradient.stops[0].token).toBeUndefined();
});

test('SVG export names the token with its color as a fallback', async ({ page }) => {
  await boot(page); await draw(page, [{ paint: 'fill' }]); await link(page, tokens());
  await page.getByLabel('Layer color', { exact: true }).selectOption({ label: 'color.icon.active' });
  const svg = async () => { await openExport(page, 'icon', 'text'); await page.locator('#expBaked').click(); const text = await page.locator('#ioText').inputValue(); await closeExport(page); return text; };
  expect(await svg()).toContain('fill="#0055ff"');
  await showPlace(page, 'library', 'colors'); await page.locator('#libraryUseColorTokens').check(); await showPlace(page, 'icon');
  await openExport(page, 'icon', 'svg-fixed');
  const download = page.waitForEvent('download'); await page.locator('#downloadSvg').click();
  const { readFile } = await import('node:fs/promises'); expect(await readFile(await (await download).path(), 'utf8')).toContain('fill="var(--color-icon-active, #0055ff)"');
});

test('icons that come back after the tokens changed take the new colors', async ({ page }) => {
  await boot(page); await openDisclosures(page, '[data-collapse="libraryActions"]'); await link(page, tokens()); await expect(page.locator('#tokenNotice')).toBeHidden();
  const names = await page.evaluate(() => { // two icons that were imported with a token color
    const { S, ORIG, loadGlyph } = window.__gw, names = S.lib.slice(0, 2).map(glyph => glyph.name);
    for (const name of names) { const at = S.lib.findIndex(glyph => glyph.name === name); Object.assign(S.lib[at].layers[0], { color: '#0055ff', colorToken: 'color.brand' }); ORIG.set(name, structuredClone(S.lib[at])); }
    loadGlyph(S.lib.findIndex(glyph => glyph.name === names[0])); return names;
  });
  const stored = name => page.evaluate(name => window.__gw.S.lib.find(glyph => glyph.name === name)?.layers[0].color, name);
  await page.locator(`.lib-item[data-name="${names[1]}"]`).click({ modifiers: ['ControlOrMeta'] }); await page.locator('#deleteIconsBtn').click();
  await expect(page.locator('#restoreIconsBtn')).toHaveText('Restore deleted (1)');
  await link(page, tokens('#cc0000')); await expect.poll(() => stored(names[0])).toBe('#cc0000');
  await page.locator('#revertBtn').click(); expect(await stored(names[0])).toBe('#cc0000');
  await page.locator('#restoreIconsBtn').click(); await page.locator('.deleted-icon-card input').first().check(); await page.locator('#restoreSelectedIconsBtn').click();
  await expect.poll(() => stored(names[1])).toBe('#cc0000');
  await page.evaluate(() => window.__gw.loadGlyph(2)); expect(await stored(names[1])).toBe('#cc0000');
});
