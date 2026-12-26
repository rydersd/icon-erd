import { test, expect } from '@playwright/test';

// A name given to a part in one icon goes to the same part in similar icons.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const HOOK = [[4, 4], [4, 14], [9, 19], [20, 19]], ZIG = [[2, 2], [6, 3], [5, 9], [12, 11], [10, 20]], WAVE = [[2, 12], [6, 8], [11, 15], [15, 9], [21, 13]];
const pen = (name, pts) => ({ shape: 'pen', name, closed: false, pts: pts.map(([x, y]) => ({ x, y })) }), one = (id, name, pts) => ({ id, name, paint: 'stroke', node: { op: 'union', children: [pen(name, pts)] } }), icon = (name, ...layers) => ({ name, group: 'Shapes', weight: 1.6, layers }), turned = pts => pts.map(([x, y]) => [y, 24 - x]);
const LIB = [icon('Grow: left', one('a', 'Pen path 1', HOOK), one('b', 'Pen path 2', ZIG)), icon('Grow: down', one('a', 'Pen path 1', turned(HOOK)), one('b', 'Pen path 2', ZIG)), icon('Grow: up', one('a', 'Pen path 1', HOOK), one('b', 'Mine', ZIG)), icon('Fan', one('a', 'Pen path 1', HOOK), one('b', 'Pen path 2', WAVE))];
const button = (page, name) => page.getByRole('button', { name, exact: true }), rows = page => page.locator('.draw-row').evaluateAll(all => all.map(e => e.getAttribute('aria-label')));
async function boot(page, lib = LIB, first = 0) { await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready); await page.evaluate(async ([lib, first]) => { await window.__gw.importLibraryText(JSON.stringify(lib), 'n.json', 'replace'); window.__gw.loadGlyph(window.__gw.idx(first)); }, [lib, lib[first].name]); await button(page, 'Draw').tap(); await button(page, 'Layers').tap(); }
async function rename(page, from, to) { await button(page, `Rename ${from}`).tap(); await page.getByRole('textbox', { name: `New name for ${from}` }).fill(to); await page.keyboard.press('Enter'); }
const stored = page => page.evaluate(() => Object.fromEntries(window.__gw.S.lib.map(g => [g.name, g.layers.map(l => [l.name, l.node.children[0].name])]))), undo = page => page.evaluate(() => window.__gw.S.undo.length);

test('naming a part names it in the other icons of the set, in one undo step, and says where', async ({ page }) => {
  await boot(page); const n = await undo(page); await rename(page, 'Pen path 1', 'Arrow'); let all = await stored(page); expect(all['Grow: down'][0]).toEqual(['Arrow', 'Arrow']); expect(all['Grow: up']).toEqual([['Arrow', 'Arrow'], ['Mine', 'Mine']]); expect(all.Fan[0]).toEqual(['Pen path 1', 'Pen path 1']); await expect(page.getByText('Also named in 2 similar icons.', { exact: true })).toBeVisible(); expect(await undo(page)).toBe(n + 1);
  await button(page, 'Undo').tap(); all = await stored(page); for (const name of ['Grow: left', 'Grow: down', 'Grow: up']) expect(all[name][0], name).toEqual(['Pen path 1', 'Pen path 1']); await button(page, 'Redo').tap(); expect((await stored(page))['Grow: down'][0]).toEqual(['Arrow', 'Arrow']);
});
test('with one other icon the notice names it, and a typed name stays', async ({ page }) => {
  await boot(page); await rename(page, 'Mine', 'Sheet'); /* the name it took from Grow: up when it was opened */ const all = await stored(page); expect(all['Grow: down'][1]).toEqual(['Sheet', 'Sheet']); expect(all['Grow: up'][1][0]).toBe('Mine'); await expect(page.getByText('Also named in Grow: down.', { exact: true })).toBeVisible();
});
test('the names are still there after a reload', async ({ page }) => {
  await boot(page); await rename(page, 'Pen path 1', 'Arrow'); await page.waitForTimeout(900); await page.reload(); await page.waitForFunction(() => window.__gw?.ready); expect((await stored(page))['Grow: down'][0]).toEqual(['Arrow', 'Arrow']);
});
test('an icon that is opened takes the names it lacks, without an undo step', async ({ page }) => {
  const lib = [icon('Grow: left', one('a', 'Arrow', HOOK), one('b', 'Sheet', ZIG)), LIB[1], LIB[3]]; await boot(page, lib, 1); expect(await rows(page)).toEqual(['Sheet', 'Arrow']); expect(await undo(page)).toBe(0); await page.evaluate(() => window.__gw.loadGlyph(window.__gw.idx('Fan'))); await expect.poll(() => rows(page)).toEqual(['Pen path 2', 'Pen path 1']);
});
test('correcting a name corrects it where it was carried to, never where it was typed', async ({ page }) => {
  await boot(page); await rename(page, 'Pen path 1', 'Arow'); await page.evaluate(() => { const g = window.__gw.S.lib[window.__gw.idx('Grow: up')]; g.layers[1].name = g.layers[1].node.children[0].name = 'Arow'; }); await rename(page, 'Arow', 'Arrow'); const all = await stored(page); expect(all['Grow: left'][0]).toEqual(['Arrow', 'Arrow']); expect(all['Grow: down'][0]).toEqual(['Arrow', 'Arrow']); expect(all['Grow: up']).toEqual([['Arrow', 'Arrow'], ['Arow', 'Arow']]);
});
test('a name taken when an icon was opened is corrected too, also after the icon got another name', async ({ page }) => {
  const lib = [icon('Grow: left', one('a', 'Arow', HOOK), one('b', 'Sheet', ZIG)), LIB[1]]; await boot(page, lib, 1); expect(await rows(page)).toEqual(['Sheet', 'Arow']);
  await page.evaluate(() => { const w = window.__gw; w.S.glyph.layers[0].node.children[0].pts[0].x += .01; w.S.glyph.name = 'Grow: south'; w.commit(); w.refresh(true); w.loadGlyph(w.idx('Grow: left')); }); await rename(page, 'Arow', 'Arrow'); expect((await stored(page))['Grow: south'][0]).toEqual(['Arrow', 'Arrow']);
});
