import { test, expect } from '@playwright/test';

// TOUCH-02 step 4: corners in the draw layout. A tagged anchor is rounded or chamfered; the recipe keeps it sharp.
test.use({ viewport: { width: 1194, height: 750 }, hasTouch: true });
const pen = (name, pts, closed = false) => ({ shape: 'pen', name, closed, pts: pts.map(([x, y]) => ({ x, y })) });
const BOX = pen('box', [[5, 5], [19, 5], [19, 17], [5, 17]], true), LINE = pen('line', [[3, 21], [21, 21]]);
const icon = (children, more = {}) => ({ name: 'one', group: 'Shapes', weight: 1.6, layers: children.map((node, i) => ({ id: `l${i}`, name: node.name, paint: 'stroke', node: { op: 'union', children: [node] } })), ...more });
async function boot(page, source = icon([BOX, LINE])) {
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await page.evaluate(async source => { await window.__gw.importLibraryText(JSON.stringify([source]), 'c.json', 'replace'); window.__gw.loadGlyph(0); }, source);
}
const button = (page, name) => page.getByRole('button', { name, exact: true });
const at = (page, x, y) => page.evaluate(([x, y]) => { const p = new DOMPoint(x, y).matrixTransform(document.querySelector('#canvas').getScreenCTM()); return [p.x, p.y]; }, [x, y]);
const tap = async (page, x, y) => page.touchscreen.tap(...await at(page, x, y));
const state = page => page.evaluate(() => ({ corner: window.__gw.S.glyph.corner, tags: window.__gw.S.glyph.layers.map(l => l.node.children[0].roundingAnchors), pts: window.__gw.S.glyph.layers[0].node.children[0].pts?.length, d: window.__gw.S.resolved[0].d, undo: window.__gw.S.undo.length }));

test('Corner tags the picked anchor; the tag shows as a diamond and the drawing and previews follow', async ({ page }) => {
  await boot(page); await button(page, 'Element').tap(); await tap(page, 12, 5); await tap(page, 5, 5); const before = await state(page), preview = await page.locator('#drawLight').innerHTML(); await expect(button(page, 'Corner')).toHaveAttribute('aria-pressed', 'false'); await expect(button(page, 'Larger corner')).toBeHidden();
  await button(page, 'Corner').tap(); const now = await state(page); expect(now.tags).toEqual([[0], undefined]); expect(now.corner).toEqual({ style: 'round', size: 1.5 }); expect(now.pts).toBe(4); expect(now.d).not.toBe(before.d); expect(now.undo).toBe(before.undo + 1); expect(await page.locator('#drawLight').innerHTML()).not.toBe(preview);
  await expect(button(page, 'Corner')).toHaveAttribute('aria-pressed', 'true'); await expect(page.locator('#canvas [data-point-kind="diamond"][data-selected="true"]')).not.toHaveCount(0);
  await button(page, 'Corner').tap(); expect((await state(page)).d).toBe(before.d); expect((await state(page)).tags).toEqual([undefined, undefined]);
});

test('with a whole shape selected Corner tags every sharp anchor, one undo step; style and size act on all tagged corners', async ({ page }) => {
  await boot(page); await button(page, 'Object').tap(); await tap(page, 5, 10); const { undo } = await state(page); await button(page, 'Corner').tap(); let now = await state(page); expect(now.tags[0]).toEqual([0, 1, 2, 3]); expect(now.undo).toBe(undo + 1); expect(now.d).toContain('C');
  await button(page, 'Corner style: Round').tap(); now = await state(page); expect(now.corner).toEqual({ style: 'chamfer', size: 1.5 }); await expect(button(page, 'Corner style: Chamfer')).toBeVisible(); const { d } = now;
  await button(page, 'Larger corner').tap(); now = await state(page); expect(now.corner.size).toBe(1.75); expect(now.d).not.toBe(d); await expect(page.locator('#drawCornerSize')).toHaveText('1.75'); await button(page, 'Smaller corner').tap(); expect((await state(page)).d).toBe(d);
  for (let i = 0; i < 8; i++) if (await button(page, 'Smaller corner').isEnabled()) await button(page, 'Smaller corner').tap(); expect((await state(page)).corner.size).toBe(0.25); await expect(button(page, 'Smaller corner')).toBeDisabled();
});

test('Corner is only there for something with a corner, also a shape that is not a path yet', async ({ page }) => {
  await boot(page, icon([{ shape: 'rect', name: 'rect', x: 5, y: 5, w: 14, h: 12 }, LINE])); await button(page, 'Object').tap(); await tap(page, 12, 21); await expect(page.locator('#drawSelection')).toBeVisible(); await expect(button(page, 'Corner')).toBeHidden();
  await tap(page, 5, 10); await button(page, 'Corner').tap(); const now = await state(page); expect(now.tags[0]).toEqual([0, 1, 2, 3]); expect(now.d).toContain('C');
});

test('a library that rounds is followed until the icon says otherwise', async ({ page }) => {
  await boot(page); await page.evaluate(() => { const g = window.__gw; g.S.glyph.setStyle = { rounding: 1 }; g.commit(); g.refresh(true); }); await button(page, 'Object').tap(); await tap(page, 5, 10); await expect(button(page, 'Corner')).toHaveAttribute('aria-pressed', 'true'); await expect(page.locator('#drawCornerSize')).toHaveText('1');
  await button(page, 'Element').tap(); await tap(page, 5, 10); await tap(page, 19, 5); await button(page, 'Corner').tap(); const now = await state(page); expect(now.tags[0]).toEqual([0, 2, 3]); expect(now.corner).toBeUndefined();
});

test('with corners the selection bar still fits, every control at least 44 px, in both orientations', async ({ page }) => {
  for (const viewport of [{ width: 1194, height: 750 }, { width: 834, height: 1110 }]) {
    await page.setViewportSize(viewport); await boot(page); await button(page, 'Object').tap(); await tap(page, 5, 10); await button(page, 'Corner').tap();
    expect(await page.locator('#drawSelection button:visible').evaluateAll(all => all.filter(b => { const r = b.getBoundingClientRect(); return r.width < 43.9 || r.height < 43.9 || r.right > innerWidth; }).map(b => b.textContent + b.getAttribute('aria-label')))).toEqual([]);
    const bar = await page.locator('#drawSelection').boundingBox(), art = await page.locator('#canvas').boundingBox(); expect(viewport.width > viewport.height ? bar.x >= art.x + art.width - 1 : bar.y + bar.height <= art.y + 1).toBe(true);
  }
});
