import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const fixture = join(import.meta.dirname, '../fixtures/exploded-preview/day-of-week');
const relative = 'RSLogix5000Content/Programs/MainProgram/Routines/Test_DOW.xml';
const folder = (side: string) => join(fixture, `${side}.preview`);
const folderInput = (page: Page) => page.getByLabel('Open preview folder', { exact: true });
const fileInput = (page: Page) => page.getByLabel('Open project file', { exact: true });
async function navigate(page: Page, contact: string) {
  const tree = page.locator('aside');
  await expect(tree.getByRole('button', { name: 'MainTask', exact: true })).toBeVisible();
  await tree.getByRole('button', { name: 'MainTask', exact: true }).press('ArrowRight');
  await tree.getByRole('button', { name: 'MainProgram', exact: true }).press('ArrowRight');
  await tree.getByRole('button', { name: /^Test_DOW/ }).click();
  await expect(page.locator('.rung')).toHaveCount(4);
  await expect(page.locator('.ladder-diagram-container')).toContainText('Check the selected date.');
  await expect(page.locator(`.rung[data-rung-index="1"] .instruction[data-mnemonic="${contact}"]`)).toContainText('Test_CurrentDate');
}
async function source(page: Page, side: string) {
  await page.getByRole('button', { name: 'Select rung 1', exact: true }).press('Enter');
  await page.getByRole('button', { name: 'Open original XML', exact: true }).click();
  const region = page.getByRole('region', { name: 'Original preview XML', exact: true });
  await expect(region.getByRole('heading')).toHaveText(relative);
  expect(await region.locator('code').textContent()).toBe(readFileSync(join(folder(side), relative), 'utf8'));
}
async function deferredReads(page: Page, roots: string[]) {
  await page.addInitScript(selected => {
    const state = window as any;
    const original = File.prototype.arrayBuffer;
    state.pendingPreviewReads = {};
    state.releasePreviewRead = async (name: string, fail: boolean) => {
      const pending = state.pendingPreviewReads[name];
      if (fail) pending.reject(new Error('deliberate late read failure'));
      else pending.resolve(await original.call(pending.file));
    };
    File.prototype.arrayBuffer = function () {
      const root = this.webkitRelativePath.split('/')[0];
      if (this.name !== 'manifest.json' || !selected.includes(root)) return original.call(this);
      return new Promise<ArrayBuffer>((resolve, reject) => { state.pendingPreviewReads[root] = { file: this, resolve, reject }; });
    };
  }, roots);
}
async function pending(page: Page, root: string) {
  await expect.poll(() => page.evaluate(name => !!(window as any).pendingPreviewReads[name], root)).toBe(true);
}
async function release(page: Page, root: string, fail = false) {
  await page.evaluate(([name, rejected]) => (window as any).releasePreviewRead(name, rejected), [root, fail] as const);
}

test('opens DayOfWeek folders, exact selected-rung originals and a subsequent legacy L5X', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await folderInput(page).setInputFiles(folder('previous'), { timeout: 3_000 });
  await expect(page.locator('header')).toContainText('previous.preview');
  await navigate(page, 'XIC'); await source(page, 'previous');
  await folderInput(page).setInputFiles(folder('current'));
  await expect(page.getByRole('region', { name: 'Original preview XML' })).toHaveCount(0);
  await expect(page.locator('header')).toContainText('current.preview');
  await navigate(page, 'XIO'); await source(page, 'current');
  await fileInput(page).setInputFiles(join(fixture, 'previous.L5X'));
  await expect(page.locator('header')).toContainText('previous.L5X');
  await navigate(page, 'XIC');
  await expect(page.getByRole('region', { name: 'Original preview XML' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Open original XML' })).toHaveCount(0);
  expect(errors).toEqual([]);
});

for (const fail of [false, true]) test(`a stale folder ${fail ? 'failure' : 'completion'} cannot clear a newer folder loading state`, async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await deferredReads(page, ['previous.preview', 'current.preview']);
  await page.goto('/');
  await folderInput(page).setInputFiles(folder('previous'), { timeout: 3_000 }); await pending(page, 'previous.preview');
  await folderInput(page).setInputFiles(folder('current')); await pending(page, 'current.preview');
  await release(page, 'previous.preview', fail);
  await expect(page.getByRole('status', { name: 'Loading project', exact: true })).toBeVisible();
  await expect(page.getByText('Error Loading Controller Data', { exact: true })).toHaveCount(0);
  await release(page, 'current.preview');
  await expect(page.locator('header')).toContainText('current.preview');
  await navigate(page, 'XIO'); await source(page, 'current');
  expect(errors).toEqual([]);
});

for (const destination of ['file', 'demo']) for (const fail of [false, true]) test(`a pending folder cannot replace ${destination} after late ${fail ? 'failure' : 'completion'}`, async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await deferredReads(page, ['previous.preview']); await page.goto('/');
  await folderInput(page).setInputFiles(folder('previous'), { timeout: 3_000 }); await pending(page, 'previous.preview');
  if (destination === 'file') await fileInput(page).setInputFiles(join(fixture, 'current.L5X'));
  else await page.getByRole('button', { name: 'Load Demo', exact: true }).click();
  await expect(page.locator('header')).toContainText(destination === 'file' ? 'current.L5X' : 'Demo Data');
  await expect(page.getByRole('status', { name: 'Loading project', exact: true })).toHaveCount(0);
  await release(page, 'previous.preview', fail);
  await expect(page.locator('header')).toContainText(destination === 'file' ? 'current.L5X' : 'Demo Data');
  if (destination === 'file') await navigate(page, 'XIO');
  else await expect(page.locator('aside').getByRole('button', { name: 'Controller ACDTests', exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Original preview XML' })).toHaveCount(0);
  expect(errors).toEqual([]);
});
