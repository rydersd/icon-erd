import { test, expect } from '@playwright/test';

// A small icon ends in -sm. It is made from the icon's sheet or from a slid layer, and its preview is a line of 14 pt text.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const line = (name, y) => ({ id: name, name, paint: 'stroke', node: { op: 'union', children: [{ shape: 'pen', name, closed: false, pts: [{ x: 5, y }, { x: 19, y }] }] } });
const ICONS = [{ name: 'Star', group: 'Status', weight: 1.6, source: { project: 'app', meaning: 'status.star' }, layers: [line('Body', 8), line('Base', 16)] }, { name: 'Moon', group: 'Status', weight: 1.6, layers: [line('Body', 12)] }];
async function boot(page, icons = ICONS, draw = true) {
  await page.addInitScript(on => { localStorage.setItem('gw-draw-filter', 'all'); if (!on) localStorage.setItem('gw-layout', 'full'); }, draw);
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready); await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify(source), 'l.json', 'replace'); window.__gw.loadGlyph(0); }, icons);
}
const button = (page, name) => page.getByRole('button', { name, exact: true }), sheet = page => page.getByRole('menu', { name: 'Icon actions' }), item = (page, name) => sheet(page).getByRole('menuitem', { name, exact: true });
const state = page => page.evaluate(() => { const { S } = window.__gw; return { open: S.glyph.name, names: S.lib.map(g => g.name) }; });
async function hold(page, name) {
  await button(page, 'Icon list').tap(); const box = await page.getByRole('dialog', { name: 'Icons', exact: true }).locator(`button[data-icon="${name}"]`).first().boundingBox(), client = await page.context().newCDPSession(page);
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }] }); await page.waitForTimeout(650); await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
async function slide(page, name) {
  const box = await page.locator('.draw-row').and(page.getByRole('group', { name, exact: true })).boundingBox(), x = box.x + box.width * .6, y = box.y + 28;
  await page.mouse.move(x, y); await page.mouse.down(); for (let i = 1; i <= 8; i++) await page.mouse.move(x - i * 15, y + 1); await page.waitForTimeout(120); await page.mouse.move(x - 121, y + 1); await page.mouse.up(); await page.waitForTimeout(250);
}
const small = page => page.locator('.draw-slide [data-layer="small"]');

test('Duplicate small makes a separate icon of the same drawing, and next time opens it', async ({ page }) => {
  await boot(page); await hold(page, 'Star'); await item(page, 'Duplicate small').tap(); await expect(sheet(page)).toBeHidden();
  expect(await state(page)).toEqual({ open: 'Star-sm', names: ['Star', 'Star-sm', 'Moon'] });
  const [first, second] = await page.evaluate(() => window.__gw.S.lib.slice(0, 2).map(g => ({ key: g.source?.meaning, group: g.group, ys: g.layers.map(l => l.node.children[0].pts[0].y) })));
  expect(first).toEqual({ key: 'status.star', group: 'Status', ys: [8, 16] }); expect(second).toEqual({ key: undefined, group: 'Status', ys: [8, 16] });
  await page.evaluate(() => { const { S, commit, refresh } = window.__gw; S.glyph.layers[0].node.children[0].pts[0].y = 3; commit(); refresh(true); }); expect(await page.evaluate(() => window.__gw.S.lib[0].layers[0].node.children[0].pts[0].y)).toBe(8);
  await hold(page, 'Star-sm'); await expect(item(page, 'Duplicate')).toBeVisible(); await expect(sheet(page).getByRole('menuitem', { name: /small/ })).toHaveCount(0); await page.keyboard.press('Escape'); await page.evaluate(() => window.__gw.flushSaves()); await page.reload(); await page.waitForFunction(() => window.__gw?.ready); expect((await state(page)).names.sort()).toEqual(['Moon', 'Star', 'Star-sm']);
  await hold(page, 'Star'); await expect(item(page, 'Duplicate small')).toHaveCount(0); await item(page, 'Open small').tap(); { const now = await state(page); expect([now.open, now.names.length]).toEqual(['Star-sm', 3]); } expect(await page.evaluate(() => window.__gw.S.glyph.layers[0].node.children[0].pts[0].y)).toBe(3);
});

test('a slid layer offers -sm for the whole icon; a small icon does not', async ({ page }) => {
  await boot(page); await button(page, 'Layers').tap(); await slide(page, 'Body'); await expect(small(page)).toHaveText('-sm'); const list = await page.locator('#drawRows').boundingBox();
  for (const box of await page.locator('.draw-slide button').evaluateAll(all => all.map(e => { const { x, width, height } = e.getBoundingClientRect(), text = e.querySelector('span'); return { x, width, height, fits: text.scrollWidth <= e.clientWidth }; }))) { expect(box.width).toBeGreaterThanOrEqual(44); expect(box.height).toBeGreaterThanOrEqual(44); expect(box.fits).toBe(true); expect(box.x + box.width).toBeLessThanOrEqual(list.x + list.width + .5); }
  await small(page).tap(); expect(await state(page)).toEqual({ open: 'Star-sm', names: ['Star', 'Star-sm', 'Moon'] }); await expect(page.locator('.draw-row')).toHaveCount(2); await expect(page.locator('.draw-slide')).toHaveCount(0);
  await slide(page, 'Body'); await expect(page.locator('.draw-slide')).toHaveCount(1); await expect(small(page)).toHaveCount(0);
});

test('all four buttons show before a slide deletes', async ({ page }) => {
  const body = line('Body', 8); body.node.children[0].array = { kind: 'row', count: 3, rows: 2, spacing: 4, angle: 90, sweep: 360, x: 12, y: 12 };
  await boot(page, [{ ...ICONS[0], layers: [body, line('Base', 16)] }, ICONS[1]]); await button(page, 'Layers').tap(); const box = await page.locator('.draw-row').and(page.getByRole('group', { name: 'Body', exact: true })).boundingBox(), x = box.x + box.width * .95, y = box.y + 28;
  await page.mouse.move(x, y); await page.mouse.down(); for (let i = 1; i <= 10; i++) await page.mouse.move(x - i * 25, y + 1); await expect(page.locator('.draw-slide button')).toHaveCount(4); await expect(page.locator('.draw-row[data-full]')).toHaveCount(0);
  await page.mouse.move(x - 300, y + 1); await expect(page.locator('.draw-row[data-full]')).toHaveCount(1); await page.mouse.move(x - 200, y + 1); await page.waitForTimeout(120); await page.mouse.move(x - 201, y + 1); await page.mouse.up(); await expect(page.locator('.draw-row')).toHaveCount(2);
});

const inside = (page, id) => page.locator(id).evaluate(box => { const p = box.querySelector('p'), r = box.getBoundingClientRect(), t = document.createRange(); t.selectNodeContents(p); const w = t.getBoundingClientRect(), style = getComputedStyle(p); return { font: style.fontSize, same: style.color === getComputedStyle(box).color, icons: [...p.querySelectorAll('svg')].map(s => s.getBoundingClientRect().width), fits: w.left >= r.left && w.right <= r.right && w.top >= r.top && w.bottom <= r.bottom, lines: new Set([...p.querySelectorAll('svg')].map(s => s.getBoundingClientRect().top)).size }; });
const LINE = { font: '14px', same: true, icons: [16, 16], fits: true, lines: 1 };
for (const [name, width, height] of [['landscape', 1194, 750], ['portrait', 834, 1100]]) test(`a small icon is previewed in 14 pt text, others at four sizes (${name})`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await boot(page, [{ ...ICONS[0], name: 'Star-sm' }, ICONS[1]]); const tall = () => page.locator('.draw-previews').evaluate(e => e.offsetHeight), before = await tall();
  expect(await inside(page, '#drawLight')).toEqual(LINE); expect(await inside(page, '#drawDark')).toEqual(LINE); const drawn = await page.locator('#drawLight svg').first().innerHTML();
  await page.evaluate(() => { const { S, commit, refresh } = window.__gw; S.glyph.layers[0].node.children[0].pts[0].y = 3; commit(); refresh(true); }); expect(await page.locator('#drawLight svg').first().innerHTML()).not.toBe(drawn);
  await page.evaluate(() => window.__gw.loadGlyph(1)); await expect(page.locator('#drawLight svg')).toHaveCount(4); await expect(page.locator('#drawLight p')).toHaveCount(0); expect(await tall()).toBe(before);
});

test('All tools previews a small icon in text too, and a new name changes it', async ({ page }) => {
  await boot(page); await page.evaluate(() => { document.querySelectorAll('details.panel').forEach(d => { d.open = true; }); }); await button(page, 'All tools').tap(); await expect(page.locator('#pvLight .pv')).toHaveCount(6);
  await page.evaluate(() => { const { S, commit, refresh } = window.__gw; S.glyph.name = 'Star-sm'; commit(); refresh(true); }); await expect(page.locator('#pvLight .pv')).toHaveCount(0);
  for (const id of ['#pvLight', '#pvDark']) expect(await inside(page, id)).toEqual(LINE); await expect(page.locator('#ctx .nav')).toHaveCount(0);
});
