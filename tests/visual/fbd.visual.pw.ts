import { expect, test } from '@playwright/test';

test('shows a visible keyboard focus indicator with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/tests/visual/fbd.html');
  const firstTab = page.getByRole('tab', { name: /Sheet 1/ });
  await firstTab.focus();
  await expect(firstTab).toBeFocused();
  await expect(page.locator('#stage')).toHaveScreenshot('fbd-focus-light.png', {
    animations: 'disabled',
  });
  const motion = await firstTab.evaluate((element) => {
    const styles = getComputedStyle(element);
    return { animationDuration: styles.animationDuration, transitionDuration: styles.transitionDuration };
  });
  expect(motion).toEqual({ animationDuration: '1e-05s', transitionDuration: '1e-05s' });
});

test('visually regresses the native zoomed viewport', async ({ page }) => {
  await page.goto('/tests/visual/fbd.html');
  await page.getByRole('button', { name: 'Zoom In' }).click();
  await page.getByRole('button', { name: 'Zoom In' }).click();
  await expect(page.locator('#stage')).toHaveScreenshot('fbd-zoomed-light.png', {
    animations: 'disabled',
  });
});

for (const sheet of [0, 1]) {
  for (const theme of ['light', 'dark'] as const) {
    test(`level-control sheet ${sheet + 1} ${theme}`, async ({ page }) => {
      await page.goto(`/tests/visual/fbd.html?sheet=${sheet}&theme=${theme}`);
      const stage = page.locator('#stage');
      await expect(stage.locator('.fbd-diagram')).toHaveCount(1);
      await expect(stage).toHaveScreenshot(`fbd-sheet-${sheet + 1}-${theme}.png`, {
        animations: 'disabled',
      });
    });
  }
}

for (const theme of ['light', 'dark'] as const) {
  test(`extended element families ${theme}`, async ({ page }) => {
    await page.goto(`/tests/visual/fbd.html?fixture=elements&theme=${theme}`);
    const stage = page.locator('#stage');
    await expect(stage.locator('.fbd-element-function')).toHaveCount(1);
    await expect(stage.locator('.fbd-element-add-on-instruction')).toHaveCount(1);
    await expect(stage.locator('.fbd-element-routine-control')).toHaveCount(3);
    await expect(stage.locator('.fbd-element-placeholder')).toHaveCount(1);
    await expect(stage).toHaveScreenshot(`fbd-element-families-${theme}.png`, {
      animations: 'disabled',
    });
  });
}
