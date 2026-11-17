import { expect, test } from '@playwright/test';

test('selects typed task, program and parameter details without hiding Raw', async ({ page }) => {
  await page.goto('/preview/comparison.html');
  await page.getByRole('button', { name: 'Task PeriodicTask modified' }).click();
  await expect(page.getByRole('table', { name: 'Property comparison' })).toContainText('rate');
  const attributes = page.getByRole('table', { name: 'Exported attribute comparison' });
  await expect(attributes.getByRole('row').filter({ hasText: 'Rate' })).toContainText('050.0');
  await expect(attributes.getByRole('row').filter({ hasText: 'FutureSetting' })).toContainText('added');
  await expect(page.getByRole('table', { name: 'scheduledProgramNames' })).toContainText('PeriodicProgramB');
  const navigator = page.getByRole('navigation', { name: 'Changed entries' });
  await expect(navigator.getByRole('heading', { name: 'Tasks', exact: true })).toBeVisible();
  await expect(navigator.getByRole('heading', { name: 'Programs', exact: true })).toBeVisible();
  await expect(navigator.getByRole('img')).toHaveCount(0);
  await navigator.getByRole('button', { name: 'Program ProgramParamsV35 modified' }).click();
  await expect(page.getByRole('table', { name: 'Property comparison' })).toContainText('disabled');
  await expect(attributes.getByRole('row').filter({ hasText: 'Disabled' })).toContainText('modified');
  await navigator.getByRole('button', { name: 'ProgramParamsV35 / Recipe modified' }).click();
  await expect(page.getByRole('table', { name: 'Property comparison' })).toContainText('defaultData');
  await page.getByRole('button', { name: 'View Raw' }).click();
  await expect(page.getByRole('region', { name: 'Original source' }).locator('pre')).toHaveCount(2);
  await page.getByRole('checkbox', { name: 'Dark theme' }).check();
  await expect(page.locator('main')).toHaveClass(/ladder-visualizer-dark/);
});

test('shows source-only evidence without comparison count badges', async ({ page }) => {
  await page.goto('/preview/comparison.html');
  await page.getByRole('combobox', { name: 'Example' }).selectOption('source');
  await expect(page.getByRole('region', { name: 'Comparison status' })).toContainText('Original source different');
  await expect(page.getByRole('navigation', { name: 'Changed entries' }).getByRole('img')).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Inspector' })).toContainText('No typed changes detected');
  await page.getByRole('button', { name: 'View Raw' }).click();
  await expect(page.getByRole('region', { name: 'Original source' }).locator('pre').nth(1))
    .toContainText('<!-- Source review note: fixture revision B. -->');
});

test('shows unavailable input without deleted logic or empty source', async ({ page }) => {
  await page.goto('/preview/comparison.html');
  await page.getByRole('combobox', { name: 'Example' }).selectOption('unavailable');
  await expect(page.getByRole('region', { name: 'Inspector' })).toContainText('Typed comparison is unavailable');
  await expect(page.getByRole('navigation', { name: 'Changed entries' }).getByRole('button')).toHaveCount(0);
  await page.getByRole('button', { name: 'View Raw' }).click();
  const raw = page.getByRole('region', { name: 'Original source' });
  await expect(raw.locator('pre')).toHaveCount(1);
  await expect(raw).toContainText('Unavailable. The fixture simulates a failed file read.');
});
