import { expect, test } from '@playwright/test';

test('inspects motion groups, coordinates and messages with exact attribute comparisons', async ({ page }) => {
  await page.goto('/preview/configuration.html');
  const inspector = page.getByRole('region', { name: 'Configuration inspector' });
  await expect(inspector.getByRole('table')).toContainText('AxisUpdateSchedule');
  await page.getByRole('button', { name: 'MotionGroup', exact: true }).click();
  await expect(inspector.getByRole('table')).toContainText('3000');
  await page.getByRole('checkbox', { name: 'Compare example changes' }).check();
  await expect(inspector.getByRole('row').filter({ hasText: 'CoarseUpdatePeriod' })).toContainText('modified');
  await expect(inspector.getByRole('row').filter({ hasText: 'CoarseUpdatePeriod' })).toContainText('4000');
  await page.getByRole('combobox', { name: 'Tag' }).selectOption('0');
  await inspector.getByRole('textbox').fill('FutureAttribute');
  await expect(inspector.getByRole('row').nth(1)).toContainText('added');
  await expect(inspector.getByRole('row').nth(1)).toContainText('Not present');
  await expect(inspector.getByRole('row').nth(1)).toContainText('""');
  await page.getByRole('combobox', { name: 'Tag' }).selectOption('5');
  await inspector.getByRole('textbox').fill('Axes');
  await expect(inspector.getByRole('row').nth(1)).toContainText('X Y Z Rx Ry Rz');
  await page.getByRole('combobox', { name: 'Tag' }).selectOption('7');
  await expect(inspector.getByRole('table')).toContainText('16#0004');
  await page.getByRole('checkbox', { name: 'Dark theme' }).check();
  await expect(page.locator('main')).toHaveClass(/ladder-visualizer-dark/);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(inspector.getByRole('table')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: test.info().outputPath('configuration-dark-mobile.png'), fullPage: true });
  await page.setViewportSize({ width: 1280, height: 820 });
  await page.getByRole('checkbox', { name: 'Dark theme' }).uncheck();
  await page.getByRole('combobox', { name: 'Tag' }).selectOption('0');
  await page.screenshot({ path: test.info().outputPath('configuration-comparison.png'), fullPage: true });
});

test('opens configuration tabs from the normal demo navigator and tag table', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await page.locator('input[type="file"]').setInputFiles('tests/fixtures/l5x/configuration/motion-message-v34.L5X');
  await page.getByRole('button', { name: 'MotionGroup', exact: true }).click();
  await expect(page.getByRole('table', { name: 'MotionGroupParameters attributes' })).toBeVisible();
  await page.getByRole('button', { name: /Controller Tags/ }).click();
  await page.locator('tr[data-tag-path="CF_Present_Message"]').click();
  await expect(page.getByRole('table', { name: 'MessageParameters attributes' })).toBeVisible();
  expect(errors).toEqual([]);
});
