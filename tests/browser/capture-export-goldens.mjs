import { createHash } from 'node:crypto';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { unzipSync } from 'fflate';

const baseURL = process.env.TEST_URL || 'http://127.0.0.1:8012';
const goldenDirectory = new URL('./fixtures/export-goldens/', import.meta.url);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const pngSize = bytes => ({ width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) });

async function open(page, selector) {
  const details = page.locator(selector);
  if (!(await details.getAttribute('open'))) await details.locator(':scope > summary').click();
}

async function download(page, selector) {
  const pending = page.waitForEvent('download');
  await page.locator(selector).click();
  const file = await pending;
  return { filename: file.suggestedFilename(), bytes: await readFile(await file.path()) };
}

async function zipEntries(page, selector) {
  const archive = await download(page, selector);
  return Object.keys(unzipSync(archive.bytes)).sort();
}

const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {});
const page = await browser.newPage();
try {
  await page.goto(baseURL);
  await page.waitForFunction(() => window.__gw?.ready);
  await open(page, '[data-collapse="ioH"]');
  await page.locator('#expJson').click();
  const json = await page.locator('#ioText').inputValue();
  await page.locator('#expSvg').click();
  const svgLive = await page.locator('#ioText').inputValue();
  await page.locator('#expBaked').click();
  const svgFixed = await page.locator('#ioText').inputValue();
  const svg = await download(page, '#downloadSvg');
  const pngFirst = await download(page, '#downloadPng');
  const pngSecond = await download(page, '#downloadPng');

  await open(page, '.export-options');
  const one = await zipEntries(page, '#expOne');
  await page.evaluate(() => {
    const workbench = window.__gw;
    workbench.S.glyph.weight += 0.1;
    workbench.commit();
    workbench.refresh(true);
  });
  const edited = await zipEntries(page, '#expEdited');
  const all = await zipEntries(page, '#expAll');
  const firstPngHash = sha256(pngFirst.bytes);
  const secondPngHash = sha256(pngSecond.bytes);
  const png = {
    filename: pngFirst.filename,
    ...pngSize(pngFirst.bytes),
    ...(firstPngHash === secondPngHash ? { sha256: firstPngHash } : {}),
  };

  await mkdir(goldenDirectory, { recursive: true });
  await Promise.all([
    writeFile(new URL('json.txt', goldenDirectory), json),
    writeFile(new URL('svg-live.svg', goldenDirectory), svgLive),
    writeFile(new URL('svg-fixed.svg', goldenDirectory), svgFixed),
    writeFile(new URL('download-svg.svg', goldenDirectory), svg.bytes),
    writeFile(new URL('download-svg.json', goldenDirectory), JSON.stringify({ filename: svg.filename }, null, 2) + '\n'),
    writeFile(new URL('download-png.json', goldenDirectory), JSON.stringify(png, null, 2) + '\n'),
    writeFile(new URL('zip-entries.json', goldenDirectory), JSON.stringify({ one, edited, all }, null, 2) + '\n'),
  ]);
  console.log(JSON.stringify({ svg: svg.filename, png, zipEntries: { one, edited, all } }, null, 2));
} finally {
  await browser.close();
}
