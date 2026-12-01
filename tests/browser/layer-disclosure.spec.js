import { test, expect } from '@playwright/test';
import { showPlace } from './helpers.js';
async function ready(page, many = false) {
  await page.goto('/'); await page.waitForFunction(() => window.__gw?.ready); await showPlace(page,'icon');
  await page.evaluate(many => {
    const app=window.__gw;
    app.S.glyph.layers=[{id:'test',name:'Drawing',paint:'stroke',node:{op:'union',name:'Assembly',children:[{op:'union',name:'Nested',children:[{shape:'circle',name:'Inner',cx:8,cy:8,r:2}]},...Array.from({length:many?34:1},(_,i)=>({shape:'rect',name:`Box ${i+1}`,x:2,y:2,w:4,h:4}))]}}];
    app.S.sel=[];app.commit();app.refresh(true);
  },many);
}
const row=(page,key)=>page.locator(`[data-tree-key="${key}"]`);

test('layer and group arrows fold rows without hiding artwork or recording an edit', async ({page})=>{
  await ready(page);
  const before=await page.evaluate(()=>({glyph:JSON.stringify(window.__gw.S.glyph),svg:window.__gw.core.toSVG(window.__gw.S.glyph),undo:document.querySelector('#undoBtn').disabled}));
  await row(page,'0:').getByRole('button',{name:'Collapse Assembly',exact:true}).click();
  await expect(row(page,'0:')).toHaveAttribute('aria-expanded','false');await expect(row(page,'0:0')).toHaveCount(0);
  await row(page,'0:layer').getByRole('button',{name:'Collapse Drawing',exact:true}).click();
  await expect(page.locator('#tree .tree-row')).toHaveCount(1);
  await row(page,'0:layer').getByRole('button',{name:'Expand Drawing',exact:true}).click();
  await expect(row(page,'0:')).toHaveAttribute('aria-expanded','false');
  await row(page,'0:').getByRole('button',{name:'Expand Assembly',exact:true}).click();
  await expect(row(page,'0:0')).toHaveAttribute('aria-expanded','true');await expect(row(page,'0:0.0')).toBeVisible();
  expect(await page.evaluate(()=>({glyph:JSON.stringify(window.__gw.S.glyph),svg:window.__gw.core.toSVG(window.__gw.S.glyph),undo:document.querySelector('#undoBtn').disabled}))).toEqual(before);
});

test('tree keys navigate visible rows and collapsing a selected descendant selects its parent safely', async ({page})=>{
  await ready(page);
  await row(page,'0:0.0').locator('.name').click();
  await row(page,'0:0').getByRole('button',{name:'Collapse Nested',exact:true}).click();
  expect(await page.evaluate(()=>window.__gw.S.sel)).toEqual([{l:0,p:[0]}]);
  await row(page,'0:0').focus();await page.keyboard.press('ArrowRight');
  await expect(row(page,'0:0')).toBeFocused();await expect(row(page,'0:0.0')).toBeVisible();
  await page.keyboard.press('ArrowRight');await expect(row(page,'0:0.0')).toBeFocused();
  await page.keyboard.press('ArrowLeft');await expect(row(page,'0:0')).toBeFocused();
  await page.keyboard.press('ArrowLeft');await expect(row(page,'0:0')).toHaveAttribute('aria-expanded','false');
  await page.keyboard.press('ArrowDown');await expect(row(page,'0:1')).toBeFocused();
  await page.keyboard.press('Home');await expect(row(page,'0:layer')).toBeFocused();
  // Button Space must toggle, rather than bubble into row selection or canvas tools.
  await row(page,'0:layer').locator('.tree-disclosure').focus();await page.keyboard.press('Space');await expect(row(page,'0:layer')).toHaveAttribute('aria-expanded','false');
  const beforeArrow=await page.evaluate(()=>JSON.stringify(window.__gw.S.glyph));
  await page.keyboard.press('ArrowRight');await expect(row(page,'0:')).toBeVisible();
  expect(await page.evaluate(()=>JSON.stringify(window.__gw.S.glyph))).toBe(beforeArrow);
  await row(page,'0:layer').locator('.tree-disclosure').click();
  // A selection made elsewhere reveals the branch again.
  await page.evaluate(()=>{window.__gw.S.sel=[{l:0,p:[0,0]}];window.__gw.refresh(true);});
  await expect(row(page,'0:0.0')).toHaveAttribute('aria-selected','true');
});

test('Layers panel expands beyond its cap and remembers compact/expanded height after reload', async ({page})=>{
  await ready(page,true);
  const compact=await page.locator('#tree').evaluate(el=>el.clientHeight);
  expect(compact).toBeLessThanOrEqual(360);
  await page.getByRole('button',{name:'Expand Layers panel',exact:true}).click();
  expect(await page.locator('#tree').evaluate(el=>el.clientHeight)).toBeGreaterThan(compact+100);
  await expect(page.getByRole('button',{name:'Compact Layers panel',exact:true})).toHaveAttribute('aria-pressed','true');
  await page.reload();await page.waitForFunction(()=>window.__gw?.ready);
  await expect(page.getByRole('button',{name:'Compact Layers panel',exact:true})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'Compact Layers panel',exact:true}).click();
  await page.reload();await page.waitForFunction(()=>window.__gw?.ready);
  await expect(page.getByRole('button',{name:'Expand Layers panel',exact:true})).toHaveAttribute('aria-pressed','false');
});

test('a folded group stays with its object during physical reorder and Undo restores the drawing', async ({page})=>{
  await ready(page);
  const before=await page.evaluate(()=>JSON.stringify(window.__gw.S.glyph));
  await row(page,'0:0').locator('.tree-disclosure').click();
  await row(page,'0:1').locator('.name').dragTo(row(page,'0:0'),{targetPosition:{x:100,y:1}});
  await expect(row(page,'0:1').locator('.name')).toHaveText('Nested');
  await expect(row(page,'0:1')).toHaveAttribute('aria-expanded','false');
  await expect(row(page,'0:1.0')).toHaveCount(0);
  await page.locator('#undoBtn').click();
  expect(await page.evaluate(()=>JSON.stringify(window.__gw.S.glyph))).toBe(before);
});
