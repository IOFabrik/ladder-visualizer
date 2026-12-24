import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const fixtures = join(import.meta.dirname, '../fixtures');
const folder = (side: string) => join(fixtures, `exploded-preview/day-of-week/${side}.preview`);
const errors: string[] = [];

test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
});
test.afterEach(() => { expect(errors).toEqual([]); });

const choose = (page: Page, label: string, files: string | { name: string; mimeType: string; buffer: Buffer }) =>
  page.getByLabel(label, { exact: true }).setInputFiles(files);
const select = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Project items' }).getByRole('button', { name, exact: true }).click();

test('opens a preview folder and compares it with the previous one', async ({ page }) => {
  await choose(page, 'Open preview folder', folder('current'));
  await select(page, 'MainProgram / Test_DOW');
  await expect(page.locator('.rung')).toHaveCount(4);
  await expect(page.locator('.rung[data-rung-index="1"] .instruction[data-mnemonic="XIO"]')).toContainText('Test_CurrentDate');

  await choose(page, 'Compare with folder', folder('previous'));
  await select(page, 'RSLogix5000Content/Programs/MainProgram/Routines/Test_DOW.xml');
  const rung = (number: number) => page.locator(`[data-inline-diff-rung="${number}"]`);
  await expect(rung(1)).toHaveAttribute('data-state', 'modified');
  await expect(rung(1).locator('[data-inline-diff-segment="old"][data-state="removed"] .contact-xic')).toHaveCount(1);
  await expect(rung(1).locator('[data-inline-diff-segment="new"][data-state="added"] .contact-xio')).toHaveCount(1);
  for (const number of [0, 2, 3]) await expect(rung(number)).toHaveAttribute('data-state', 'unchanged');
});

test('shows the complete SFC source of routines with the same name in two programs', async ({ page }) => {
  const file = join(fixtures, 'l5x/sfc-raw-v35.L5X');
  const source = readFileSync(file, 'utf8');
  await choose(page, 'Open project file', file);
  const xml = (name: string) => page.getByRole('region', { name: `${name} XML source` }).locator('code');
  await select(page, 'First / Sequence');
  const start = source.indexOf('<Routine Name="Sequence" Type=');
  await expect(xml('Sequence')).toHaveText(source.slice(start, source.indexOf('<Routine Name="Empty"', start)).trimEnd());
  await select(page, 'Second / Sequence');
  await expect(xml('Sequence')).toHaveText('<Routine Name="Sequence" Type="SFC"><SFCContent SheetOrientation="Portrait"><Step ID="99" X="0" Y="0" /></SFCContent></Routine>');
  await select(page, 'First / Empty');
  await expect(xml('Empty')).toHaveText('<Routine Name="Empty" Type="SFC" />');
});

test('shows unknown attributes of a module and of its ports', async ({ page }) => {
  const source = readFileSync('examples/ACDTestsWithAOI.L5X', 'utf8')
    .replace('<Module Name="Local"', '<Module FutureModule="0001" Name="Local"')
    .replace('<Port Id="1" Address="0"', '<Port FuturePort="" Id="1" Address="0"');
  await choose(page, 'Open project file', { name: 'future-attributes.L5X', mimeType: 'application/xml', buffer: Buffer.from(source) });
  await select(page, 'Local (module)');
  const inspector = page.getByRole('region', { name: 'Exported attributes' });
  await expect(inspector.getByRole('row').filter({ hasText: 'FutureModule' })).toContainText('0001');
  await inspector.getByRole('button', { name: /^Ports/ }).click();
  await inspector.getByRole('button', { name: /^Port\b/ }).first().click();
  await expect(inspector.getByRole('row').filter({ hasText: 'FuturePort' })).toContainText('""');
});
