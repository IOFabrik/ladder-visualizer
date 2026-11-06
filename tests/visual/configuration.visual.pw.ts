import { readFileSync } from 'node:fs';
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

test('opens shared properties from motion navigation and the tag table', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await page.getByLabel('Open project file', { exact: true }).setInputFiles('tests/fixtures/l5x/configuration/motion-message-v34.L5X');
  await page.getByRole('button', { name: 'MotionGroup', exact: true }).click();
  await expect(page.getByRole('table', { name: 'Tag: MotionGroup attributes' })).toContainText('MOTION_GROUP');
  const inspector = page.getByRole('region', { name: 'Exported attributes' });
  await inspector.getByRole('button', { name: /^Data\b/ }).click();
  await inspector.getByRole('button', { name: /^MotionGroupParameters/ }).click();
  await expect(page.getByRole('table', { name: 'MotionGroupParameters attributes' })).toContainText('CoarseUpdatePeriod');
  await page.getByRole('button', { name: /Controller Tags/ }).click();
  await page.locator('tr[data-tag-path="CF_Present_Message"]').click();
  await expect(page.getByRole('table', { name: 'Tag: CF_Present_Message attributes' })).toContainText('MESSAGE');
  await inspector.getByRole('button', { name: /^Data\b/ }).click();
  await inspector.getByRole('button', { name: /^MessageParameters/ }).click();
  await expect(page.getByRole('table', { name: 'MessageParameters attributes' })).toContainText('ServiceCode');
  expect(errors).toEqual([]);
});

test('inspects arbitrary controller, task, program, routine and nested attributes in the demo', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await page.getByLabel('Open project file', { exact: true }).setInputFiles('tests/fixtures/l5x/program-navigator-tasks-v35.L5X');
  await page.getByRole('button', { name: 'Periodic100msec', exact: true }).click();
  const inspector = page.getByRole('region', { name: 'Exported attributes' });
  await expect(inspector.getByRole('table', { name: 'Task: Periodic100msec attributes' })).toContainText('Rate');
  await page.getByRole('button', { name: 'Periodic100msec', exact: true }).press('ArrowRight');
  await page.getByRole('button', { name: 'ProcessSimulation', exact: true }).click();
  await expect(inspector.getByRole('table', { name: 'Program: ProcessSimulation attributes' })).toContainText('ExecutingTaskName');
  await page.getByRole('button', { name: 'ProcessSimulation', exact: true }).press('ArrowRight');
  await page.getByRole('button', { name: /SimulateProcess/ }).click();
  await page.locator('summary').filter({ hasText: /^Properties$/ }).click();
  await expect(page.getByRole('button', { name: 'Attributes', exact: true })).toHaveCount(0);
  await expect(inspector.getByRole('table', { name: 'Routine: SimulateProcess attributes' })).toContainText('RLL');
  await inspector.getByRole('textbox', { name: 'Find exported element' }).fill('ScheduledProgram[');
  await inspector.getByRole('button', { name: /ScheduledProgram: ProcessSimulation/ }).click();
  await expect(inspector.getByRole('table')).toContainText('ProcessSimulation');
  await inspector.getByRole('button', { name: 'Export root' }).click();
  await expect(inspector.getByRole('table')).toContainText('SoftwareRevision');
  await inspector.getByRole('button', { name: /Controller: ProgramNavigatorTasks/ }).click();
  await expect(inspector.getByRole('table')).toContainText('Use');
  expect(errors).toEqual([]);
  await page.screenshot({ path: test.info().outputPath('source-attributes-demo.png'), fullPage: true });
});


test('controller and module selections show unknown attributes directly, including nested port fields', async ({ page }) => {
  const source = readFileSync('examples/ACDTestsWithAOI.L5X', 'utf8')
    .replace('<Controller Use=', '<Controller FutureController="  exact  " Use=')
    .replace('<Module Name="Local"', '<Module FutureModule="0001" Name="Local"')
    .replace('<Port Id="1" Address="0"', '<Port FuturePort="" Id="1" Address="0"');
  await page.goto('/');
  await page.getByLabel('Open project file', { exact: true }).setInputFiles({ name: 'future-attributes.L5X', mimeType: 'application/xml', buffer: Buffer.from(source) });
  await page.locator('aside').getByRole('button', { name: 'Controller ACDTests', exact: true }).click();
  await expect(page.getByRole('table', { name: 'Controller: ACDTests attributes' })).toContainText('FutureController');
  await expect(page.getByRole('definition')).toHaveCount(6);
  await page.locator('aside').getByRole('button', { name: /^Local \(1756-L85E\)/ }).click();
  const inspector = page.getByRole('region', { name: 'Exported attributes' });
  await expect(inspector.getByRole('table')).toContainText('FutureModule');
  await expect(inspector.getByRole('row').filter({ hasText: 'FutureModule' })).toContainText('0001');
  await inspector.getByRole('button', { name: /^Ports/ }).click();
  await inspector.getByRole('button', { name: /^Port\b/ }).first().click();
  await expect(inspector.getByRole('row').filter({ hasText: 'FuturePort' })).toContainText('""');
  await expect(page.getByRole('button', { name: 'Attributes', exact: true })).toHaveCount(0);
  await page.screenshot({ path: test.info().outputPath('module-shared-properties.png'), fullPage: true });
});

test('JSON controller and module properties remain available through the same table', async ({ page }) => {
  const source = JSON.stringify({ serial_number: '123', comm_path: 'LegacyController', created_date: '', modified_date: '',
    data_types: [], tags: [], programs: [], aois: [], sfc_execution_control: 'CurrentActive',
    map_devices: [{ module_id: 1, parent_module: 0, slot_no: 2, vendor_id: 1, product_type: 12, product_code: 166, comments: [] }] });
  await page.goto('/');
  await page.getByLabel('Open project file', { exact: true }).setInputFiles({ name: 'legacy.json', mimeType: 'application/json', buffer: Buffer.from(source) });
  await page.locator('aside').getByRole('button', { name: 'Controller LegacyController', exact: true }).click();
  await expect(page.getByRole('table', { name: 'Normalized properties' })).toContainText('123');
  await page.locator('summary').filter({ hasText: /^vendorMetadata$/ }).click();
  await expect(page.getByRole('table', { name: 'Normalized properties' }).nth(1)).toContainText('CurrentActive');
  await page.locator('aside').getByRole('button', { name: /Module_1/ }).click();
  await expect(page.getByRole('table', { name: 'Normalized properties' })).toContainText('productCode');
  await expect(page.getByRole('row').filter({ hasText: /^slot/ })).toContainText('2');
  await expect(page.getByRole('region', { name: 'Exported attributes' })).toHaveCount(0);
});
