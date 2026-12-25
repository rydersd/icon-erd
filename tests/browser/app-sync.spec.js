import { test, expect } from '@playwright/test';

// The app around the page keeps one file per icon. Two pages here are two devices; `disk` stands for iCloud.
const pen = y => ({ shape: 'pen', closed: false, pts: [{ x: 5, y }, { x: 19, y }] });
const icon = (name, y) => ({ name, group: 'Media', weight: 1.6, layers: [{ id: 'a', name: 'a', paint: 'stroke', node: { op: 'union', children: [pen(y)] } }] });
const LIBRARY = ['Can', 'Brush', 'Wax'].map((name, i) => icon(name, i + 4));
async function device(browser, disk, { broken = false } = {}) {
  const context = await browser.newContext(), page = await context.newPage(), own = { page, online: true, broken };
  await page.exposeFunction('diskOpen', () => JSON.stringify([...disk.values()]));
  await page.exposeFunction('diskSave', text => { if (own.broken) throw new Error('The disk is full'); for (const file of JSON.parse(text)) disk.set(file.name, file); });
  await page.addInitScript(() => { window.iconApp = { name: 'Spurious Icon', open: async () => JSON.parse(await window.diskOpen()), save: files => window.diskSave(JSON.stringify(files)) }; });
  own.go = async () => { await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready); await page.evaluate(() => window.__gw.appSync.settled()); }; await own.go();
  own.load = () => page.evaluate(async library => { await window.__gw.importLibraryText(JSON.stringify(library), 'l.json', 'replace'); await window.__gw.flushSaves(); await window.__gw.appSync.settled(); }, LIBRARY);
  own.draw = (name, y) => page.evaluate(async ([name, y]) => { const { S, idx, loadGlyph, commit, refresh, flushSaves, appSync } = window.__gw; loadGlyph(idx(name)); for (const p of S.glyph.layers[0].node.children[0].pts) p.y = y; commit(); refresh(true); await flushSaves(); await appSync.settled(); }, [name, y]);
  own.get = (...names) => page.evaluate(async files => { const at = performance.now(); await window.iconApp.receive(files); return performance.now() - at; }, names.map(name => structuredClone(disk.get(name))));
  own.y = name => page.evaluate(name => { const { S, idx } = window.__gw, g = S.lib[idx(name)]; return g ? [g.layers[0].node.children[0].pts[0].y, g.variants?.saved.length || 0] : null; }, name);
  return own;
}

test('a new device gets the whole library from the files, and a change goes across', async ({ browser }) => {
  const disk = new Map(), mac = await device(browser, disk); expect(disk.size).toBe(0); await expect(mac.page.locator('h1')).toHaveText(/^Spurious Icon /); await mac.load(); expect(disk.get('Can').glyph.name).toBe('Can');
  const pad = await device(browser, disk); expect(await pad.page.evaluate(() => window.__gw.S.lib.map(g => g.name).sort())).toEqual(['Brush', 'Can', 'Wax']);
  await pad.draw('Can', 12); await mac.get('Can'); expect(await mac.y('Can')).toEqual([12, 0]);
  await mac.go(); expect(await mac.y('Can')).toEqual([12, 0]); const before = JSON.stringify([...disk]); await pad.go(); await mac.go(); expect(JSON.stringify([...disk])).toBe(before);
});

test('changed on both while apart: the newer one shows, the other is a variant, the same on both', async ({ browser }) => {
  const disk = new Map(), mac = await device(browser, disk); await mac.load(); const pad = await device(browser, disk);
  await mac.draw('Can', 10); const first = structuredClone(disk.get('Can')); await new Promise(done => setTimeout(done, 5)); await pad.draw('Can', 15);
  await mac.get('Can'); expect(await mac.y('Can')).toEqual([15, 1]); disk.set('Can', first); await pad.get('Can'); expect(await pad.y('Can')).toEqual([15, 1]);
  const all = one => one.page.evaluate(() => { const { S, idx, withDrawings } = window.__gw; return withDrawings(S.lib[idx('Can')]).variants.saved.map(v => [v.id, v.slot, v.drawing.layers[0].node.children[0].pts[0].y]); }); expect(await all(mac)).toEqual(await all(pad)); expect((await all(mac))[0][2]).toBe(10);
  await pad.draw('Can', 16); await mac.get('Can'); expect(await mac.y('Can')).toEqual([16, 1]);
});

test('two versions of one file at once end as one, and the file is written again', async ({ browser }) => {
  const disk = new Map(), mac = await device(browser, disk); await mac.load(); const one = { ...structuredClone(disk.get('Can')), clock: { x: 1 }, savedAt: 9e12 }, two = { ...structuredClone(one), clock: { y: 1 }, savedAt: 9e12 + 1 };
  one.glyph.layers[0].node.children[0].pts.forEach(p => { p.y = 10; }); two.glyph.layers[0].node.children[0].pts.forEach(p => { p.y = 11; });
  await mac.page.evaluate(files => window.iconApp.receive(files), [one, two]); expect(await mac.y('Can')).toEqual([11, 2]); expect(disk.get('Can').clock).toMatchObject({ x: 1, y: 1 }); expect(disk.get('Can').glyph.variants.saved.length).toBe(2);
});

test('delete, rename and going back to the original go across; a change apart from a delete stays', async ({ browser }) => {
  const disk = new Map(), mac = await device(browser, disk); await mac.load(); const pad = await device(browser, disk);
  await mac.page.evaluate(async () => { const { S, idx, loadGlyph, commit, refresh, flushSaves, appSync } = window.__gw; loadGlyph(idx('Brush')); S.glyph.name = 'Fan brush'; commit(); refresh(true); await flushSaves(); await appSync.settled(); });
  await pad.get('Brush', 'Fan brush'); expect(await pad.y('Brush')).toBe(null); expect(await pad.y('Fan brush')).toEqual([5, 0]);
  await pad.draw('Wax', 9); const drawn = structuredClone(disk.get('Wax')); const gone = { ...structuredClone(drawn), clock: { other: 1 }, savedAt: Date.now() + 9999, deleted: true }; delete gone.glyph; disk.set('Wax', gone); await pad.get('Wax'); expect(await pad.y('Wax')).toEqual([9, 0]);
  disk.set('Can', { name: 'Can', clock: { ...disk.get('Can').clock, other: 1 }, savedAt: Date.now(), deleted: true }); await pad.get('Can'); expect(await pad.y('Can')).toBe(null);
});

test('when the file cannot be written the page says so, and tries again', async ({ browser }) => {
  const disk = new Map(), mac = await device(browser, disk); await mac.load(); mac.broken = true; await mac.draw('Can', 11); await expect(mac.page.locator('#saveState')).toHaveAttribute('data-state', 'error'); expect(disk.get('Can').glyph.layers[0].node.children[0].pts[0].y).toBe(4);
  mac.broken = false; await expect.poll(() => disk.get('Can').glyph.layers[0].node.children[0].pts[0].y, { timeout: 8000 }).toBe(11); await expect(mac.page.locator('#saveState')).toHaveAttribute('data-state', 'saved');
});

test('a change from the other device waits for the stroke, and is quick', async ({ browser }) => {
  const disk = new Map(), mac = await device(browser, disk); await mac.load(); const pad = await device(browser, disk); await pad.draw('Can', 12);
  await mac.page.evaluate(() => { window.__gw.setTool?.('select'); window.__gw.loadGlyph(window.__gw.idx('Can')); }); const box = await mac.page.locator('#canvas').boundingBox(); await mac.page.mouse.move(box.x + box.width * .9, box.y + box.height * .9); await mac.page.mouse.down();
  await mac.page.evaluate(file => { window.iconApp.receive([file]); }, disk.get('Can')); await mac.page.waitForTimeout(300); expect((await mac.y('Can'))[0]).toBe(4); await mac.page.mouse.up(); await expect.poll(async () => (await mac.y('Can'))[0]).toBe(12);
  const times = []; for (let y = 5; y < 12; y++) { await pad.draw('Can', y); times.push(await mac.get('Can')); } times.sort((a, b) => a - b); console.log('take ms', times[3]); expect(times[3]).toBeLessThanOrEqual(60);
});

test('a damaged file changes nothing; without the app there is no syncing', async ({ browser, page }) => {
  const disk = new Map(), mac = await device(browser, disk); await mac.load(); await mac.page.evaluate(() => window.iconApp.receive([null, { name: 'Can' }, { name: 'Can', clock: { x: 1 }, savedAt: 9e15, glyph: { name: 'Can', layers: 'no' } }])); expect(await mac.y('Can')).toEqual([4, 0]);
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready); expect(await page.evaluate(() => 'appSync' in window.__gw)).toBe(false);
});
