import { test, expect } from '@playwright/test';
import { showPlace } from './helpers.js';

test('Stone is a persistent light theme with indigo working artwork and unchanged export', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready);
  await showPlace(page, 'icon');
  const before = await page.evaluate(() => ({recipe:JSON.stringify(window.__gw.S.glyph), svg:window.__gw.core.toSVG(window.__gw.S.glyph,{mode:'baked'})}));
  await page.getByRole('button', { name: 'Stone theme', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'stone');
  const colors = await page.evaluate(() => ({scheme:getComputedStyle(document.documentElement).colorScheme, art:getComputedStyle(document.querySelector('#gLayers path')).stroke, bg:getComputedStyle(document.querySelector('#artboard')).fill}));
  expect(colors).toEqual({scheme:'light', art:'rgb(72, 85, 148)', bg:'rgb(239, 237, 231)'});
  expect(await page.evaluate(() => ({recipe:JSON.stringify(window.__gw.S.glyph), svg:window.__gw.core.toSVG(window.__gw.S.glyph,{mode:'baked'})}))).toEqual(before);
  await page.evaluate(()=>{window.__gw.S.glyph.layers[0].color='#a73520';window.__gw.refresh(true);});
  expect(await page.locator('#gLayers path').first().evaluate(el=>getComputedStyle(el).stroke)).toBe('rgb(167, 53, 32)');
  await page.reload(); await page.waitForFunction(() => window.__gw?.ready);
  await expect(page.getByRole('button', { name: 'Stone theme', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Dark theme', exact: true }).click();
  expect(await page.locator('#gLayers path').first().evaluate(el => getComputedStyle(el).stroke)).not.toBe('rgb(72, 85, 148)');
  await page.getByRole('button', { name: 'Stone theme', exact: true }).click();
  await page.getByRole('button', { name: 'Customize appearance', exact: true }).click();
  await expect(page.locator('#appearanceTheme')).toHaveText('Stone appearance');
  await page.locator('#appearance-artwork').fill('#445588');
  await page.keyboard.press('Escape');
  await page.reload(); await page.waitForFunction(() => window.__gw?.ready);
  expect(await page.locator('#gLayers path').first().evaluate(el => getComputedStyle(el).stroke)).toBe('rgb(68, 85, 136)');
});

test('Auto grid stays aligned through zoom, pan and rectangular canvas without changing snap', async ({ page }) => {
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready); await showPlace(page, 'icon');
  await page.getByRole('button', { name:'Stone theme',exact:true }).click();
  const snap = await page.evaluate(() => window.__gw.S.snap);
  const results = [];
  for (const size of [52, 26, 13, 6.5, 3.25]) {
    const sample = await page.evaluate(size => {
      const {S} = window.__gw; S.view = {x:3.17,y:1.29,s:size};
      const canvas=document.querySelector('#canvas');canvas.style.height='337px';canvas.style.width='481px';
      document.querySelector('#gridDensity').value='auto';document.querySelector('#gridDensity').dispatchEvent(new Event('change'));
      window.__gw.refresh(true);
      const ppu=canvas.getScreenCTM().a;
      const coordinates=[...document.querySelectorAll('#gGrid path')].flatMap(path=>[...path.getAttribute('d').matchAll(/M([\d.]+) 0V24/g)].map(m=>+m[1])).sort((a,b)=>a-b);
      const ctm=canvas.getScreenCTM(), bounds=canvas.getBoundingClientRect();
      const rulerErrors=[['#rulerTop','x',ctm.e-bounds.left,ctm.a,2],['#rulerLeft','y',ctm.f-bounds.top,ctm.d,-2]].flatMap(([id,axis,offset,scale,sign])=>[...document.querySelectorAll(`${id} text`)].map(el=>Math.abs(+el.getAttribute(axis)-(offset+(+el.textContent)*scale+sign))));
      return {size,ppu,coordinates,rulerErrors, widths:[...document.querySelectorAll('#gGrid path')].map(el=>getComputedStyle(el).strokeWidth)};
    },size);
    expect(sample.rulerErrors.length).toBeGreaterThan(0);
    expect(Math.max(...sample.rulerErrors)).toBeLessThanOrEqual(0.051);
    expect(new Set(sample.coordinates).size).toBe(sample.coordinates.length);
    const gaps=sample.coordinates.slice(1).map((n,i)=>n-sample.coordinates[i]);
    for(const gap of gaps)expect(gap).toBeCloseTo(gaps[0],5);
    expect(gaps[0]*sample.ppu).toBeGreaterThanOrEqual(11.99);
    expect(sample.widths.every(w=>w==='1px')).toBe(true);
    results.push(sample);
  }
  expect(await page.evaluate(() => window.__gw.S.snap)).toBe(snap);
  expect(results[4].coordinates.length).toBeGreaterThan(results[0].coordinates.length);
});
