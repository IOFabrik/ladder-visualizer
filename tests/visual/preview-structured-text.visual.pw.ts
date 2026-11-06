import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const root = 'RSLogix5000Content', sidecar = `${root}/Programs/P/Routines/Logic.st`, routine = `${root}/Programs/P/Routines/Logic.xml`;
const cases = JSON.parse(readFileSync(join(import.meta.dirname, '../fixtures/exploded-preview/structured-text/cases.json'), 'utf8'));
let directory: string;
const folders: Record<string, string> = {};
test.beforeAll(() => {
  directory = mkdtempSync(join(tmpdir(), 'ladder-st-preview-149-'));
  for (const [side, value] of [['previous', '1'], ['current', '2']]) {
    const files: Record<string, string> = { ...cases.find((row: { id: string }) => row.id === 'zero-byte-program').files };
    files[sidecar] = `  Count := ${value};\r\nText := ']]>';\r\n`;
    files[`${root}/Tasks/MainTask.xml`] = '<Task Name="MainTask" Type="CONTINUOUS"><ScheduledPrograms><ScheduledProgram Name="P"/></ScheduledPrograms></Task>';
    const hash = (text: string) => createHash('sha256').update(Buffer.from(text)).digest('hex');
    const manifest = { schemaVersion: 2, fixture: { testGenerated: true }, source: { path: 'Authored.ACD', sizeBytes: 0, sha256: hash('') },
      generator: { helperVersion: 'test', vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82', formatVersion: 2, configurationSha256: hash(files[`${root}/export-options.yaml`]) },
      files: Object.entries(files).map(([path, text]) => ({ path, sizeBytes: Buffer.byteLength(text), sha256: hash(text) })) };
    files['manifest.json'] = JSON.stringify(manifest);
    folders[side] = join(directory, `${side}.preview`);
    for (const [path, text] of Object.entries(files)) {
      const output = join(folders[side], path); mkdirSync(dirname(output), { recursive: true }); writeFileSync(output, text);
    }
  }
});
test.afterAll(() => rmSync(directory, { recursive: true, force: true }));
async function navigate(page: Page, value: string) {
  const tree = page.locator('aside');
  await tree.getByRole('button', { name: 'MainTask', exact: true }).press('ArrowRight');
  await tree.getByRole('button', { name: 'P', exact: true }).press('ArrowRight');
  await tree.getByRole('button', { name: /^Logic/ }).click();
  await expect(page.locator('main')).toContainText(`Count := ${value};`);
  await expect(page.locator('main')).toContainText(`Text := ']]>';`);
}
test('browses valid ST in both selected revisions and opens each exact original sidecar and descriptor', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto('/'); await page.getByRole('button', { name: 'Compare preview folders', exact: true }).click();
  await page.getByLabel('Previous preview folder', { exact: true }).setInputFiles(folders.previous);
  await page.getByLabel('Current preview folder', { exact: true }).setInputFiles(folders.current);
  await expect(page.getByRole('region', { name: 'Supported project summary' })).toContainText('Routines changed: 1');
  for (const [side, value] of [['previous', '1'], ['current', '2']]) {
    await page.getByRole('button', { name: `Browse ${side} revision`, exact: true }).click();
    await navigate(page, value);
    await page.getByRole('button', { name: 'Open original ST', exact: true }).click();
    const original = page.getByRole('region', { name: 'Original preview ST', exact: true });
    await expect(original.getByRole('heading')).toHaveText(sidecar);
    expect(await original.locator('code').textContent()).toBe(readFileSync(join(folders[side], sidecar), 'utf8'));
    await page.getByRole('button', { name: 'Return to comparison', exact: true }).click();
  }
  await page.getByRole('region', { name: 'Original project files', exact: true }).getByRole('button', { name: sidecar, exact: true }).click();
  for (const [label, side] of [['Previous', 'previous'], ['Current', 'current']]) {
    expect(await page.getByRole('region', { name: `${label} original`, exact: true }).locator('code').textContent()).toBe(readFileSync(join(folders[side], sidecar), 'utf8'));
  }
  // The descriptor still maps to XML independently of its restored line origins.
  await page.getByRole('button', { name: 'Browse current revision', exact: true }).click();
  await navigate(page, '2'); await page.getByRole('button', { name: 'Open original XML', exact: true }).click();
  expect(await page.getByRole('region', { name: 'Original preview XML', exact: true }).locator('code').textContent()).toBe(readFileSync(join(folders.current, routine), 'utf8'));
  expect(errors).toEqual([]);
});
