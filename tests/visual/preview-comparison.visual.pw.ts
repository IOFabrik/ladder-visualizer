import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const fixture = join(import.meta.dirname, '../fixtures/exploded-preview/day-of-week');
const folder = (side: string) => join(fixture, `${side}.preview`);
const input = (page: Page, side: string) => page.getByLabel(`${side} preview folder`, { exact: true });
const comparison = (page: Page) => page.getByRole('region', { name: 'Preview comparison', exact: true });
const summary = (page: Page) => page.getByRole('region', { name: 'Supported project summary', exact: true });
async function enter(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Compare preview folders', exact: true }).click({ timeout: 3_000 });
}
async function pair(page: Page, previous: string, current: string) {
  await input(page, 'Previous').setInputFiles(previous);
  await input(page, 'Current').setInputFiles(current);
}
async function changed(page: Page, previous = 'XIC', current = 'XIO', owner = 'MainProgram / Test_DOW') {
  await expect(summary(page)).toContainText('Supported project changes are available in the selected file subjects.');
  await expect(summary(page)).not.toContainText(/(?:Programs|Routines|Rungs) changed:\s*\d/);
  const focus = page.getByRole('region', { name: 'Focused routine', exact: true });
  await expect(focus.getByRole('heading')).toHaveText(`Program ${owner}`);
  await expect(focus.locator('[data-inline-diff-rung]')).toHaveCount(4);
  const modified = focus.locator('[data-inline-diff-rung="1"]');
  await expect(modified).toHaveAttribute('data-state', 'modified');
  await expect(modified.locator(`[data-inline-diff-segment="old"][data-state="removed"] .contact-${previous.toLowerCase()}`)).toHaveCount(1);
  await expect(modified.locator(`[data-inline-diff-segment="new"][data-state="added"] .contact-${current.toLowerCase()}`)).toHaveCount(1);
  for (const number of [0, 2, 3]) await expect(focus.locator(`[data-inline-diff-rung="${number}"]`)).toHaveAttribute('data-state', 'unchanged');
}
let ownersDirectory: string;
function authoredOwners(current: boolean) {
  const root = 'RSLogix5000Content';
  const files: Record<string, Buffer> = {
    [`${root}/export-options.yaml`]: readFileSync(join(folder('previous'), root, 'export-options.yaml')),
    [`${root}/${root}.xml`]: Buffer.from('<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="34.01" TargetName="Fixture" TargetType="Controller"><Controller Name="Fixture" ProcessorType="1756-L73"><Programs/></Controller></RSLogix5000Content>'),
  };
  for (const [directory, name] of [['A', 'One'], ['B', 'Two']]) {
    files[`${root}/Programs/${directory}/${directory}.xml`] = Buffer.from(`<Program Name="${name}" MainRoutineName="Logic"><Tags/><Routines/></Program>`);
    for (const tag of ['Ready', 'Result']) files[`${root}/Programs/${directory}/Tags/${tag}.xml`] = Buffer.from(
      `<Tag Name="${tag}" TagType="Base" DataType="BOOL"><Data Format="Decorated"><DataValue DataType="BOOL" Value="0"/></Data></Tag>`);
    files[`${root}/Programs/${directory}/Routines/Logic.xml`] = Buffer.from(`<Routine Name="Logic" Type="RLL"><RLLContent>${[0, 1, 2, 3].map(number =>
      `<Rung Type="N"><Text>${number === 1 ? `${current && directory === 'B' ? 'XIO' : 'XIC'}(Ready)OTE(Result);` : 'NOP();'}</Text></Rung>`).join('')}</RLLContent></Routine>`);
  }
  const hash = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
  files['manifest.json'] = Buffer.from(JSON.stringify({ schemaVersion: 2, fixture: { testGenerated: true },
    source: { path: 'authored.ACD', sizeBytes: 0, sha256: hash(Buffer.from(String(current))) },
    generator: { helperVersion: 'test', vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82', formatVersion: 2, configurationSha256: hash(files[`${root}/export-options.yaml`]) },
    files: Object.entries(files).map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength, sha256: hash(bytes) })) }));
  const destination = join(ownersDirectory, current ? 'owners-current.preview' : 'owners-previous.preview');
  for (const [path, bytes] of Object.entries(files)) { const target = join(destination, path); mkdirSync(dirname(target), { recursive: true }); writeFileSync(target, bytes); }
  return destination;
}
test.beforeAll(() => { ownersDirectory = mkdtempSync(join(tmpdir(), 'ladder-preview-owners-145-')); authoredOwners(false); authoredOwners(true); });
test.afterAll(() => { rmSync(ownersDirectory, { recursive: true, force: true }); });

async function defer(page: Page) {
  await page.addInitScript(() => {
    const state = window as any, original = File.prototype.arrayBuffer;
    state.previewReads = [];
    state.holdPreviewReads = true;
    state.releasePreviewRead = async (index: number, fail: boolean) => {
      const read = state.previewReads[index];
      if (fail) read.reject(new Error('deliberate stale side failure')); else read.resolve(await original.call(read.file));
    };
    File.prototype.arrayBuffer = function () {
      if (!state.holdPreviewReads || this.name !== 'manifest.json') return original.call(this);
      return new Promise<ArrayBuffer>((resolve, reject) => state.previewReads.push({ file: this, resolve, reject }));
    };
  });
}
const waitReads = (page: Page, count: number) => expect.poll(() => page.evaluate(() => (window as any).previewReads.length)).toBe(count);
const release = (page: Page, index: number, fail = false) => page.evaluate(([number, rejected]) => (window as any).releasePreviewRead(number, rejected), [index, fail] as const);

test('compares the real DayOfWeek pair with its owner, changed contact and neighboring rungs', async ({ page }) => {
  await enter(page); await pair(page, folder('previous'), folder('current')); await changed(page);
  await expect(page.getByText('One-Rung Inline Diff', { exact: true })).toHaveCount(0);
});
test('reverses real instructions while retaining one changed owner/rung', async ({ page }) => {
  await enter(page); await pair(page, folder('current'), folder('previous')); await changed(page, 'XIO', 'XIC');
});
test('self comparison has zero supported changes and no fabricated focus', async ({ page }) => {
  await enter(page); await pair(page, folder('current'), folder('current'));
  await expect(summary(page)).toContainText('No supported logic changes');
  await expect(page.getByRole('region', { name: 'Focused routine' })).toHaveCount(0);
  await expect(comparison(page).locator('[data-inline-diff-rung]')).toHaveCount(0);
});
test('same-named routines focus only the original changed program owner', async ({ page }) => {
  await enter(page); await pair(page, join(ownersDirectory, 'owners-previous.preview'), join(ownersDirectory, 'owners-current.preview'));
  await changed(page, 'XIC', 'XIO', 'Two / Logic');
});
test('previous/current reads are independent when both inputs load simultaneously', async ({ page }) => {
  await defer(page); await enter(page); await pair(page, folder('previous'), folder('current')); await waitReads(page, 2);
  await release(page, 0);
  await expect(page.getByRole('group', { name: 'Previous revision', exact: true })).toContainText('previous.preview');
  await expect(page.getByRole('status', { name: 'Loading current revision' })).toBeVisible();
  await release(page, 1); await changed(page);
});
for (const fail of [false, true]) test(`same-side replacement ignores older ${fail ? 'failure' : 'completion'} without canceling its opposite`, async ({ page }) => {
  await defer(page); await enter(page);
  await input(page, 'Previous').setInputFiles(folder('current')); await waitReads(page, 1);
  await input(page, 'Current').setInputFiles(folder('current')); await waitReads(page, 2);
  await input(page, 'Previous').setInputFiles(folder('previous')); await waitReads(page, 3);
  await release(page, 0, fail);
  await expect(page.getByRole('status', { name: 'Loading previous revision' })).toBeVisible();
  await expect(page.getByRole('status', { name: 'Loading current revision' })).toBeVisible();
  await release(page, 1); await release(page, 2); await changed(page);
});
for (const destination of ['file', 'folder', 'demo']) for (const fail of [false, true]) test(`leaving pair mode for ${destination} rejects late paired ${fail ? 'failure' : 'completion'}`, async ({ page }) => {
  await defer(page); await enter(page); await pair(page, folder('previous'), folder('current')); await waitReads(page, 2);
  if (destination === 'file') await page.getByLabel('Open project file', { exact: true }).setInputFiles(join(fixture, 'current.L5X'));
  else if (destination === 'folder') {
    await page.evaluate(() => { (window as any).holdPreviewReads = false; });
    await page.getByLabel('Open preview folder', { exact: true }).setInputFiles(folder('current'));
  } else await page.getByRole('button', { name: 'Load Demo', exact: true }).click();
  await expect(comparison(page)).toHaveCount(0);
  await release(page, 0, fail); await release(page, 1, fail);
  await expect(comparison(page)).toHaveCount(0);
  await expect(page.locator('header')).toContainText(destination === 'file' ? 'current.L5X' : destination === 'folder' ? 'current.preview' : 'Demo Data');
  await expect(page.locator('aside')).toBeVisible();
});
for (const fail of [false, true]) test(`entering pair mode invalidates a pending browse ${fail ? 'failure' : 'completion'}`, async ({ page }) => {
  await defer(page); await page.goto('/');
  await page.getByLabel('Open preview folder', { exact: true }).setInputFiles(folder('previous')); await waitReads(page, 1);
  await page.getByRole('button', { name: 'Compare preview folders', exact: true }).click();
  await page.evaluate(() => { (window as any).holdPreviewReads = false; });
  await pair(page, folder('current'), folder('current'));
  await expect(summary(page)).toContainText('No supported logic changes');
  await release(page, 0, fail);
  await expect(summary(page)).toContainText('No supported logic changes');
  await expect(comparison(page)).toBeVisible();
});
