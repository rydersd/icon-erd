import {test,expect} from '@playwright/test';
import {libraryZIP} from '../../src/library-zip.js';
import {openDisclosures,openExport,showPlace} from './helpers.js';
const icon=name=>({name,weight:1.2,layers:[{id:'form',paint:'fill',node:{shape:'circle',cx:12,cy:12,r:4}}]});
const ready=async page=>{await page.goto('/');await page.waitForFunction(()=>window.__gw?.ready);await openDisclosures(page,'[data-collapse="libraryActions"]','.set-settings','[data-collapse="metadataH"]');};
async function importSet(page,names){const glyphs=names.map(icon);const bytes=await libraryZIP({format:'glyph-workbench-library',version:1,scope:'all',glyphs},()=>'<svg/>');await page.locator('#impFile').setInputFiles({name:'project.zip',mimeType:'application/zip',buffer:Buffer.from(bytes)});await expect(page.locator('#importReplace')).toBeChecked();await page.locator('#confirmImportBtn').click();await expect.poll(()=>page.evaluate(()=>window.__gw.S.lib.map(g=>g.name))).toEqual(names);}
test('New library empties persisted artwork, tokens, components, history and trash; checkpoint restores the old set',async({page})=>{
 await ready(page);await showPlace(page,'library','tokens');await page.locator('#setThicknessEnabled').check();await page.locator('#setThickness').fill('2');await page.locator('#setThickness').press('Tab');
 await showPlace(page,'library','versions');await page.locator('#newLibraryBtn').click();await expect(page.locator('.lib-item')).toHaveCount(0);await expect(page.locator('#undoBtn')).toBeDisabled();
 expect(await page.evaluate(()=>({properties:window.__gw.S.libraryProperties,components:window.__gw.S.components.size}))).toEqual({properties:null,components:0});
 await page.reload();await page.waitForFunction(()=>window.__gw?.ready);await expect(page.locator('.lib-item')).toHaveCount(0);
 await showPlace(page,'library','versions');await page.locator('#libraryVersionsBtn').click();await page.locator('.version-row').filter({hasText:'Before starting a new library'}).getByRole('button',{name:'Restore',exact:true}).click();await expect(page.locator('.lib-item')).toHaveCount(4);await page.locator('#closeLibraryVersionsBtn').click();await showPlace(page,'library','tokens');await expect(page.locator('#setThickness')).toHaveValue('2');
 await showPlace(page,'library','versions');await page.locator('#newLibraryBtn').click();await showPlace(page,'icon');await page.locator('#newBtn').click();await expect(page.locator('.lib-item')).toHaveCount(1);
 await page.reload();await page.waitForFunction(()=>window.__gw?.ready);await expect(page.locator('.lib-item')).toHaveCount(1);
});
test('whole-project ZIP replacements remove unrelated icons, retain originals and do not inherit old library tokens',async({page})=>{
 await ready(page);await showPlace(page,'library','tokens');await page.locator('#setThicknessEnabled').check();await page.locator('#setThickness').fill('2');await page.locator('#setThickness').press('Tab');await showPlace(page,'icon');
 await importSet(page,['eds-one','eds-two']);await importSet(page,['illmater-one','illmater-two']);await importSet(page,['illtool-one']);
 expect(await page.evaluate(()=>window.__gw.S.libraryProperties)).toBeNull();
 await page.reload();await page.waitForFunction(()=>window.__gw?.ready);expect(await page.evaluate(()=>window.__gw.S.lib.map(g=>g.name))).toEqual(['illtool-one']);
 await page.locator('#iconDescription').fill('changed');await page.locator('#iconDescription').press('Tab');await expect(page.locator('#revertBtn')).toHaveText('Revert icon');await page.locator('#revertBtn').click();await expect(page.locator('#iconDescription')).toHaveValue('');
 await showPlace(page,'library','versions');await page.locator('#libraryVersionsBtn').click();const rows=page.locator('.version-row').filter({hasText:'Before replacing library with project.zip'});await rows.nth(1).getByRole('button',{name:'Restore',exact:true}).click();await expect.poll(()=>page.evaluate(()=>window.__gw.S.lib.map(g=>g.name))).toEqual(['eds-one','eds-two']);
});
test('Import and Export align; paint uses a single borderless color rectangle per field',async({page})=>{
 await ready(page);await expect(page.locator('header h1')).toContainText('ICONERD');await expect(page.locator('.app-version')).toHaveText(/^0\.1 r\d+$/);for(const [control,row] of [['#impFileBtn','.library-transfer-row'],['#exportSheetBtn','header.bar']]){const box=await page.locator(control).boundingBox(),rowBox=await page.locator(row).boundingBox();expect(box.y).toBeGreaterThanOrEqual(rowBox.y);expect(box.y+box.height).toBeLessThanOrEqual(rowBox.y+rowBox.height);expect(Math.abs(box.y+box.height/2-(rowBox.y+rowBox.height/2))).toBeLessThanOrEqual(1);}await showPlace(page,'library','colors');
 await expect(page.locator('.paint-preview')).toHaveCount(0);await expect(page.locator('#libraryFillColor')).toHaveCSS('border-top-width','0px');await expect(page.locator('#libraryFillColor')).toHaveCSS('width','48px');
 await openExport(page,'library','zip');await expect(page.locator('#expAll')).toBeVisible();await expect(page.locator('#impFileBtn')).toBeVisible();
});
