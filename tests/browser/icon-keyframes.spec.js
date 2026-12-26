import { test, expect } from '@playwright/test';

// Animated icons: a switch, a row of keyframes under the variants, and Play.
const IPAD = { width: 1194, height: 750 }, PORTRAIT = { width: 834, height: 1110 };
const line = y => ({ shape: 'pen', closed: false, pts: [{ x: 4, y }, { x: 20, y }] });
const icon = (name, y = 6) => ({ name, group: 'Tools', weight: 1.6, layers: [{ id: 'w', name: 'Wave', paint: 'stroke', node: { op: 'union', children: [line(y)] } }] });
async function boot(page, draw = false) {
  if (draw) await page.addInitScript(() => localStorage.setItem('gw-layout', 'draw'));
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async text => { await window.__gw.importLibraryText(text, 'k.json', 'replace'); window.__gw.loadGlyph(0); }, JSON.stringify([icon('heat'), icon('other')]));
}
const row = page => page.getByRole('group', { name: 'Keyframes', exact: true }), toggle = page => page.getByRole('button', { name: 'Animated', exact: true });
const tiles = page => row(page).locator('[data-keyframe]'), button = (page, name) => row(page).getByRole('button', { name, exact: true });
const y = page => page.evaluate(() => window.__gw.S.glyph.layers[0].node.children[0].pts[0].y);
const move = (page, y) => page.evaluate(y => { const { S, commit, refresh } = window.__gw; S.glyph.layers[0].node.children[0].pts.forEach(point => { point.y = y; }); commit(); refresh(true); }, y);
const seen = page => page.locator('#gLayers path').first().getAttribute('d');
const undo = page => page.evaluate(() => document.querySelector('#undoBtn').click());
/** keyframes at 6 and 18, the second on the canvas */
const two = async page => { await toggle(page).click(); await button(page, 'Add keyframe').click(); await move(page, 18); };

for (const [name, viewport, draw] of [['full editor', { width: 1500, height: 1000 }, false], ['a narrow full editor', { width: 1280, height: 720 }, false], ['iPad landscape', IPAD, true], ['iPad portrait', PORTRAIT, true]]) test.describe(name, () => {
  test.use({ viewport, hasTouch: draw });
  test('the row appears under the variants only when the icon is animated, and every control can be reached', async ({ page }) => {
    await boot(page, draw); await expect(row(page)).toBeHidden(); await toggle(page).click(); await expect(row(page)).toBeVisible(); await expect(tiles(page)).toHaveCount(1);
    for (let i = 0; i < 3; i++) await button(page, 'Add keyframe').click(); await expect(tiles(page)).toHaveCount(4);
    const variants = await page.locator('#variants').boundingBox(), band = await row(page).boundingBox(), canvas = await page.locator('#canvas').boundingBox();
    expect(band.y).toBeGreaterThanOrEqual(variants.y + variants.height - 1); expect(band.y + band.height).toBeLessThanOrEqual(viewport.height); expect(canvas.y + canvas.height).toBeLessThanOrEqual(variants.y + 1);
    for (const box of await page.locator('#animatedToggle, #keyframes button, #keyframes select').evaluateAll(all => all.map(one => { if (one.dataset.keyframe) one.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const { width, height, left, right } = one.getBoundingClientRect(), band = one.closest('.variant-cells, .variants').getBoundingClientRect(); return { width, height, inside: left >= band.left - 1 && right <= band.right + 1 }; }))) { expect(box.width).toBeGreaterThanOrEqual(44); expect(box.height).toBeGreaterThanOrEqual(44); expect(box.inside).toBe(true); }
    await toggle(page).click(); await expect(row(page)).toBeHidden();
  });
});

test('a new keyframe copies the current one, a tap shows one, and Undo takes each step back', async ({ page }) => {
  await boot(page); await two(page); await expect(tiles(page).nth(1)).toHaveAttribute('aria-pressed', 'true');
  await tiles(page).nth(0).click(); expect(await y(page)).toBe(6); await tiles(page).nth(1).click(); expect(await y(page)).toBe(18);
  await undo(page); expect(await y(page)).toBe(6); await undo(page); expect(await y(page)).toBe(18); await undo(page); expect(await y(page)).toBe(6); await undo(page); await expect(tiles(page)).toHaveCount(1); await undo(page); await expect(row(page)).toBeHidden();
});

test('keyframes move by hold and drag, or with Alt and an arrow, and can be removed', async ({ page }) => {
  await boot(page); await two(page); const from = await tiles(page).nth(1).boundingBox(), to = await tiles(page).nth(0).boundingBox();
  await page.mouse.move(from.x + 20, from.y + 20); await page.mouse.down(); await page.waitForTimeout(600); await page.mouse.move(to.x + 5, to.y + 20, { steps: 4 }); await page.mouse.up();
  const order = () => page.evaluate(() => window.__gw.withDrawings(window.__gw.S.glyph).animation.frames.map((frame, i) => (frame.drawing || window.__gw.withDrawings(window.__gw.S.glyph)).layers[0].node.children[0].pts[0].y));
  expect(await order()).toEqual([18, 6]); await tiles(page).nth(0).focus(); await page.keyboard.press('Alt+ArrowRight'); expect(await order()).toEqual([6, 18]);
  await button(page, 'Remove keyframe').click(); await expect(tiles(page)).toHaveCount(1); await expect(button(page, 'Remove keyframe')).toBeDisabled(); await expect(button(page, 'Play')).toBeDisabled();
});

const sheet = page => page.getByRole('menu', { name: 'Keyframe actions' }), offer = (page, name) => sheet(page).getByRole('menuitem', { name });
const hold = async (page, i) => { const box = await tiles(page).nth(i).boundingBox(); await page.mouse.move(box.x + 20, box.y + 20); await page.mouse.down(); await page.waitForTimeout(600); await expect(sheet(page)).toBeHidden(); await page.mouse.up(); };
for (const draw of [false, true]) test(`holding a keyframe offers Duplicate and Delete for that keyframe (${draw ? 'draw layout' : 'full editor'})`, async ({ page }) => {
  await page.setViewportSize(draw ? IPAD : { width: 1500, height: 1000 }); await boot(page, draw); await two(page); const all = () => page.evaluate(() => { const { S, withDrawings } = window.__gw, whole = withDrawings(S.glyph); return whole.animation.frames.map(frame => (frame.drawing || whole).layers[0].node.children[0].pts[0].y); });
  await hold(page, 0); await expect(sheet(page)).toBeVisible(); await expect(sheet(page).getByRole('heading')).toHaveText('Keyframe 1'); const { x, y: top, width, height } = await sheet(page).boundingBox(); expect(x).toBeGreaterThanOrEqual(0); expect(top).toBeGreaterThanOrEqual(0); expect(x + width).toBeLessThanOrEqual(page.viewportSize().width); expect(top + height).toBeLessThanOrEqual(page.viewportSize().height);
  await expect(tiles(page).nth(1), 'holding does not show it').toHaveAttribute('aria-pressed', 'true'); await offer(page, 'Duplicate').click(); await expect(sheet(page)).toBeHidden(); expect(await all()).toEqual([6, 6, 18]); await expect(tiles(page).nth(1)).toHaveAttribute('aria-pressed', 'true'); expect(await y(page)).toBe(6);
  await tiles(page).nth(2).click({ button: 'right' }); await expect(sheet(page).getByRole('heading')).toHaveText('Keyframe 3'); await offer(page, 'Delete').click(); expect(await all()).toEqual([6, 6]); await undo(page); expect(await all()).toEqual([6, 6, 18]);
  await tiles(page).nth(0).focus(); await page.keyboard.press('Shift+F10'); await expect(sheet(page).getByRole('heading')).toHaveText('Keyframe 1'); await page.keyboard.press('Escape'); await expect(sheet(page)).toBeHidden(); await expect(tiles(page).nth(0)).toBeFocused();
});
test('the last keyframe cannot be deleted', async ({ page }) => {
  await boot(page); await toggle(page).click(); await hold(page, 0); await expect(offer(page, 'Delete')).toBeDisabled(); await expect(offer(page, 'Duplicate')).toBeEnabled();
});

for (const draw of [false, true]) test(`Play moves the drawing and the small previews, and a touch brings the drawing back (${draw ? 'draw layout' : 'full editor'})`, async ({ page }) => {
  await page.setViewportSize(draw ? IPAD : { width: 1500, height: 1000 }); await boot(page, draw); await two(page); const before = await seen(page);
  const saved = await page.evaluate(() => JSON.stringify(window.__gw.S.lib[0])); await button(page, 'Play').click();
  const drawn = new Set(); for (let i = 0; i < 8; i++) { drawn.add(await seen(page)); await page.waitForTimeout(40); } expect(drawn.size).toBeGreaterThan(3);
  expect(await page.evaluate(() => JSON.stringify(window.__gw.S.lib[0]))).toBe(saved); expect(await y(page)).toBe(18);
  await page.locator('#canvas').click({ position: { x: 8, y: 8 } }); await expect(button(page, 'Play')).toBeVisible(); expect(await seen(page)).toBe(before);
});

test('set to Once it plays once, and with less motion it steps from keyframe to keyframe', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await boot(page); await two(page); await button(page, 'Play').click();
  const drawn = new Set(); for (let i = 0; i < 20; i++) { drawn.add(await seen(page)); await page.waitForTimeout(50); } expect(drawn.size).toBe(2);
  await button(page, 'Stop').click(); await page.getByLabel('Repeat').selectOption('once'); for (let i = 0; i < 4; i++) await button(page, 'Shorter').click(); await expect(page.locator('#keyframeSeconds')).toHaveText('0.5 s');
  await button(page, 'Play').click(); await expect(button(page, 'Play')).toBeVisible({ timeout: 2000 }); expect(await y(page)).toBe(18);
});

test('a part that got a point still moves, and one that became another shape is marked, because it jumps', async ({ page }) => {
  await boot(page); await two(page); await expect(row(page).locator('[data-switches]')).toHaveCount(0);
  const change = run => page.evaluate(`{ const { S, commit, refresh } = window.__gw, node = S.glyph.layers[0].node; ${run}; commit(); refresh(true); }`);
  await change('node.children[0].pts.push({ x: 22, y: 20 })'); await expect(row(page).locator('[data-switches]')).toHaveCount(0);
  await change('node.children[0] = { shape: "circle", cx: 12, cy: 12, r: 4 }');
  await expect(row(page).locator('[data-switches]')).toHaveCount(2); await expect(tiles(page).first()).toHaveAccessibleName(/jumps/);
});

for (const draw of [false, true]) test(`the real-size previews loop by themselves while the canvas stays on its keyframe (${draw ? 'draw layout' : 'full editor'})`, async ({ page }) => {
  await page.setViewportSize(draw ? IPAD : { width: 1500, height: 1000 }); await boot(page, draw); const small = page.locator(draw ? '#drawLight' : '#pvLight'), count = async () => { const all = new Set(); for (let i = 0; i < 8; i++) { all.add(await small.innerHTML()); await page.waitForTimeout(60); } return all.size; };
  expect(await count()).toBe(1); await toggle(page).click(); expect(await count()).toBe(1); await button(page, 'Add keyframe').click(); await move(page, 18); const canvas = await seen(page);
  expect(await count()).toBeGreaterThan(3); expect(await seen(page)).toBe(canvas); expect(await small.locator('svg').count()).toBeGreaterThan(3);
  await page.getByLabel('Repeat').selectOption('back'); expect(await count()).toBeGreaterThan(3); await page.getByLabel('Movement').selectOption('spring'); expect(await page.evaluate(() => window.__gw.S.glyph.animation)).toMatchObject({ repeat: 'back', ease: 'spring' });
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.waitForTimeout(100); expect(await count()).toBe(1); await page.emulateMedia({ reducedMotion: 'no-preference' }); expect(await count()).toBeGreaterThan(3);
  await page.evaluate(() => window.__gw.loadGlyph(1)); await page.waitForTimeout(100); expect(await count()).toBe(1);
});

test('exports and the icon list show keyframe 1, whichever is on the canvas, and it lasts through a reload', async ({ page }) => {
  await boot(page); const svg = () => page.evaluate(() => { document.querySelector('#expSvg').click(); return document.querySelector('#ioText').value; }), first = await svg(), thumb = () => page.locator('.lib-item[data-name="heat"] svg').innerHTML(); const listed = await thumb();
  await two(page); expect(await svg()).toBe(first); expect(await thumb()).toBe(listed); expect(await page.locator('[data-variant="now"] svg').innerHTML()).toBe(listed);
  await page.evaluate(() => window.__gw.flushSaves()); await page.reload(); await page.waitForFunction(() => window.__gw?.ready); await expect(tiles(page)).toHaveCount(2); expect(await y(page)).toBe(18); await tiles(page).nth(0).click(); expect(await y(page)).toBe(6);
  await page.evaluate(() => window.__gw.loadGlyph(1)); await expect(row(page)).toBeHidden();
});

test('each step takes at most 60 ms with eight keyframes of a detailed icon, and Play keeps up', async ({ page }) => {
  await boot(page); await page.evaluate(() => { const { S, commit, refresh } = window.__gw; S.glyph.layers = Array.from({ length: 9 }, (_, i) => ({ id: `l${i}`, name: `l${i}`, paint: 'stroke', node: { op: 'union', children: [{ shape: 'pen', closed: false, pts: Array.from({ length: 12 }, (_, k) => ({ x: 1 + k * 1.9, y: 2 + i * 2.2, in: [-.2, 0], out: [.2, 0] })) }] } })); commit(); refresh(true); });
  await toggle(page).click();
  const times = await page.evaluate(async () => {
    const { S, commit, refresh } = window.__gw, $ = id => document.getElementById(id), out = { add: [], draw: [], show: [], play: [] };
    const time = async (kind, run) => { await new Promise(done => setTimeout(done, 30)); const start = performance.now(); run(); out[kind].push(performance.now() - start); };
    for (let i = 0; i < 7; i++) { await time('add', () => $('addKeyframe').click()); await time('draw', () => { S.glyph.layers[0].node.children[0].pts[3].y += 1; commit(); refresh(true); }); }
    for (let i = 0; i < 7; i++) await time('show', () => document.querySelector(`[data-keyframe="${i}"]`).click());
    const raf = window.requestAnimationFrame; window.requestAnimationFrame = run => raf(time => { const start = performance.now(); run(time); out.play.push(performance.now() - start); });
    $('playKeyframes').click(); await new Promise(done => setTimeout(done, 700)); $('playKeyframes').click(); window.requestAnimationFrame = raf;
    return Object.fromEntries(Object.entries(out).map(([kind, list]) => [kind, +list.sort((a, b) => a - b)[Math.floor(list.length / 2)].toFixed(1)]));
  });
  console.log(`median ms: ${JSON.stringify(times)}`); for (const kind of Object.keys(times)) expect(times[kind], kind).toBeLessThanOrEqual(60);
});
