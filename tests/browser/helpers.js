export async function showPlace(page, place, section) {
  await closeExport(page);
  const current = await page.locator('main.app').getAttribute('data-place');
  const libraryClosed = place === 'library' && !await page.locator('#libraryPlace').isVisible();
  if (current !== place || libraryClosed) await page.getByRole('group', { name: 'Place', exact: true }).getByRole('button', { name: place === 'library' ? 'Library' : 'Icon', exact: true }).click();
  if (place === 'library' && section) await page.locator(`#libraryPlace nav [data-library-section="${section}"]`).click();
}

async function revealPlaceFor(page, locator) {
  if (!await locator.count()) return null;
  const location = await locator.evaluate(el => ({
    inLibrary: !!el.closest('#libraryPlace'),
    section: el.closest('#libraryPlace [data-library-section]:not(button)')?.dataset.librarySection,
  }));
  await showPlace(page, location.inLibrary ? 'library' : 'icon', location.section);
}

export async function openDisclosure(page, selector) {
  const disclosure = page.locator(selector);
  if (!await disclosure.count()) throw new Error(`Disclosure not found: ${selector}`);
  await revealPlaceFor(page, disclosure.first());
  if (await disclosure.evaluate(el => el.tagName) === 'DETAILS' && await disclosure.getAttribute('open') === null) await disclosure.locator(':scope > summary').click();
  return disclosure;
}

export async function openDisclosures(page, ...selectors) {
  for (const selector of selectors) await openDisclosure(page, selector);
}

export async function openExport(page, scope, format) {
  const sheetButton = page.locator('#exportSheetBtn');
  if (await sheetButton.count()) {
    const sheet = page.locator('dialog#exportSheet');
    if (await sheet.getAttribute('open') === null) await sheetButton.click();
    await sheet.locator(`input[name="exportScope"][value="${scope}"]`).check();
    await sheet.locator(`input[name="exportFormat"][value="${format}"]`).check();
    return sheet;
  }
  return openDisclosure(page, format === 'zip' ? '.export-options' : '[data-collapse="ioH"]');
}

export async function importPasted(page, text) {
  await openExport(page, 'icon', 'text');
  await page.locator('#ioText').fill(text);
  await page.locator('#importBtn').click();
}

export async function closeExport(page) {
  const sheet = page.locator('dialog#exportSheet[open]');
  if (await sheet.count()) {
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('dialog#exportSheet')?.open);
  }
}

export async function openDrawingControls(page) {
  await showPlace(page, 'icon');
  const toggle = page.getByRole('button', { name: 'Drawing controls', exact: true });
  if ((await toggle.getAttribute('aria-expanded')) === 'false') await toggle.click();
}

export async function revealControl(page, selector) {
  const control = page.locator(selector).first();
  if (!await control.count()) return null;
  const exportLocations = {
    '#exportStructure': ['icon', 'zip'], '#exportRoot': ['icon', 'zip'], '#exportSVGs': ['icon', 'zip'], '#exportPNGs': ['icon', 'zip'],
    '#expOne': ['icon', 'zip'], '#expEdited': ['edited', 'zip'], '#expAll': ['library', 'zip'],
    '#expJson': ['icon', 'text'], '#expSvg': ['icon', 'text'], '#expBaked': ['icon', 'text'], '#downloadSvg': ['icon', 'svg-fixed'], '#downloadPng': ['icon', 'png'],
    '#copyBtn': ['icon', 'text'], '#importBtn': ['icon', 'text'], '#ioText': ['icon', 'text'], '#statsLine': ['icon', 'text'],
  };
  if (exportLocations[selector] && await page.locator('#exportSheetBtn').count()) { await openExport(page, ...exportLocations[selector]); return control; }
  await closeExport(page);
  await revealPlaceFor(page, control);
  const disclosures = control.locator('xpath=ancestor::details');
  for (let index = 0; index < await disclosures.count(); index++) {
    const disclosure = disclosures.nth(index);
    if (await disclosure.getAttribute('open') === null) await disclosure.locator(':scope > summary').click();
  }
  const canvasOptions = control.locator('xpath=ancestor::*[contains(concat(" ", normalize-space(@class), " "), " canvas-options ")]').first();
  if (await canvasOptions.count() && (await canvasOptions.getAttribute('data-expanded')) !== 'true') await openDrawingControls(page);
  return control;
}
