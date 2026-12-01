import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {unzipSync,strFromU8} from 'fflate';
import {openDisclosure,showPlace} from './helpers.js';

const buffer=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAAAMklEQVR4nGP4T2PAMGoByRYwMDBQhImygGzXjlowasGoBaMWjFqApIimxTW1wagFBAEAuZ1ELdMEcvQAAAAASUVORK5CYII=','base64');
const icon={name:'Tracing fixture',layers:[{id:'art',node:{shape:'line',x1:2,y1:12,x2:22,y2:12}}]};
async function setup(page){
  await page.goto('/');await page.waitForFunction(()=>window.__gw?.ready);
  await page.evaluate(async icon=>{await window.__gw.importLibraryText(JSON.stringify(icon),'tracing.json','replace');},icon);
  await page.locator('#tracingPanel summary').click();
}
async function add(page,name='trace.png'){
  await page.getByLabel('Add tracing image',{exact:true}).setInputFiles({name,mimeType:'image/png',buffer});
  await expect(page.locator('#gTracing image').last()).toBeAttached();
}

test('ordinary icons store locked tracing placements; hide and unload release images while reload restores position',async({page})=>{
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await setup(page);await add(page);
  const panel=page.locator('#tracingPanel');
  await expect(panel.getByLabel('Tracing x',{exact:true})).toBeDisabled();
  await panel.getByLabel('Lock tracing placement',{exact:true}).uncheck();
  await panel.getByLabel('Tracing x',{exact:true}).fill('3');await panel.getByLabel('Tracing x',{exact:true}).press('Tab');
  await expect(page.locator('#gTracing image')).toHaveAttribute('x','3');
  await panel.getByLabel('Lock tracing placement',{exact:true}).check();
  await panel.getByLabel('Show tracing image',{exact:true}).uncheck();await expect(page.locator('#gTracing image')).toHaveCount(0);
  await expect.poll(()=>page.evaluate(()=>window.__gw.tracingResidentCount)).toBe(0);
  await panel.getByLabel('Show tracing image',{exact:true}).check();await expect(page.locator('#gTracing image')).toHaveCount(1);
  const old=await page.locator('#gTracing image').getAttribute('href');
  await panel.getByRole('button',{name:'Unload tracing image',exact:true}).click();await expect(page.locator('#gTracing image')).toHaveCount(0);
  expect(await page.evaluate(()=>window.__gw.tracingResidentCount)).toBe(0);
  expect(await page.evaluate(async url=>{try{await fetch(url);return false;}catch{return true;}},old)).toBe(true);
  expect(await page.evaluate(()=>JSON.stringify(window.__gw.S.glyph))).not.toContain('base64');
  await panel.getByRole('button',{name:'Load tracing image',exact:true}).click();await expect(page.locator('#gTracing image')).toHaveAttribute('x','3');
  await page.evaluate(()=>window.__gw.flushSaves());await page.reload();await page.waitForFunction(()=>window.__gw?.ready);
  await page.locator('#tracingPanel summary').click();await expect(page.locator('#gTracing image')).toHaveAttribute('x','3');
  await expect(panel.getByLabel('Lock tracing placement',{exact:true})).toBeChecked();
  await panel.getByRole('button',{name:'Remove tracing placement',exact:true}).click();await expect(page.locator('#gTracing image')).toHaveCount(0);
  await page.locator('#undoBtn').click();await expect(page.locator('#gTracing image')).toHaveCount(1);
  await showPlace(page,'library');await expect.poll(()=>page.evaluate(()=>window.__gw.tracingResidentCount)).toBe(0);
  await showPlace(page,'icon');await expect(page.locator('#gTracing image')).toHaveCount(1);
  await expect(page.locator('#gTracing image')).toHaveAttribute('pointer-events','none');
  expect(await page.evaluate(()=>!!(document.querySelector('#gTracing').compareDocumentPosition(document.querySelector('#gLayers'))&Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  expect(await page.evaluate(async()=>{const image=new Image();image.src=document.querySelector('#gTracing image').getAttribute('href');await image.decode();return image.naturalWidth;})).toBe(24);
  await openDisclosure(page,'[data-collapse="ioH"]');await page.locator('#expBaked').click();await expect(page.locator('#ioText')).not.toHaveValue(/<image|blob:/);
  expect(errors).toEqual([]);
});

test('corrupt required sources cannot replace a set, and unused payloads cannot overwrite another icon source',async({page})=>{
  await setup(page);await add(page);
  await openDisclosure(page,'[data-collapse="ioH"]');await page.locator('#expJson').click();
  await expect(page.locator('#ioText')).toHaveValue(/tracingAssets/);
  const saved=await page.locator('#ioText').inputValue(),before=await page.evaluate(()=>JSON.stringify(window.__gw.S.lib));
  const result=await page.evaluate(async text=>{
    const data=JSON.parse(text),id=data.glyphs[0].tracingImages[0].asset;
    const canvas=document.createElement('canvas');canvas.width=canvas.height=8;canvas.getContext('2d').fillRect(0,0,8,8);
    const wrong=canvas.toDataURL();data.tracingAssets[id]=wrong;
    const rejected=await window.__gw.importLibraryText(JSON.stringify(data),'corrupt.json','replace');
    const unchanged=JSON.stringify(window.__gw.S.lib);
    await window.__gw.importLibraryText(JSON.stringify({format:'glyph-workbench-library',version:1,glyphs:[{name:'Other',layers:[{id:'art',node:{shape:'circle',cx:12,cy:12,r:3}}]}],tracingAssets:{[id]:wrong}}),'unused.json');
    window.__gw.loadGlyph(window.__gw.idx('Tracing fixture'));
    return {rejected,unchanged};
  },saved);
  expect(result.rejected).toBeNull();expect(result.unchanged).toBe(before);
  await expect(page.locator('#gTracing image')).toHaveCount(1);
  expect(await page.evaluate(async()=>{const image=new Image();image.src=document.querySelector('#gTracing image').getAttribute('href');await image.decode();return image.naturalWidth;})).toBe(24);
});

test('multiple sources travel in the set references folder and load in a fresh browser profile',async({page,browser,baseURL})=>{
  await setup(page);await add(page);await add(page,'second.png');await expect(page.locator('#gTracing image')).toHaveCount(2);
  await page.locator('#tracingPanel').getByRole('button',{name:'Unload tracing image',exact:true}).first().click();await expect(page.locator('#gTracing image')).toHaveCount(1);
  const downloaded=page.waitForEvent('download');await page.evaluate(()=>window.__gw.exportLibrary('all'));
  const download=await downloaded,bytes=await readFile(await download.path()),files=unzipSync(new Uint8Array(bytes));
  expect(Object.keys(files).filter(path=>path.startsWith('references/'))).toHaveLength(1);
  expect(strFromU8(files['library.json'])).not.toContain('base64');
  const context=await browser.newContext({baseURL,viewport:{width:1500,height:1100}}),other=await context.newPage();
  try{
    await other.goto('/');await other.waitForFunction(()=>window.__gw?.ready);
    await openDisclosure(other,'[data-collapse="ioH"]');await other.locator('#impFile').setInputFiles({name:'set.zip',mimeType:'application/zip',buffer:bytes});
    await other.locator('#confirmImportBtn').click();await expect(other.locator('#gTracing image')).toHaveCount(2);
    expect(await other.evaluate(()=>window.__gw.S.glyph.tracingImages.map(r=>r.locked))).toEqual([true,true]);
  }finally{await context.close();}
});
