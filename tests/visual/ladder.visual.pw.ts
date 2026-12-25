import { expect, test } from '@playwright/test';

test.skip(process.platform !== 'linux', 'The ladder pictures are stored for Linux only.');

for (const rungs of ['plain', 'changed']) {
  for (const theme of ['light', 'dark']) {
    test(`${rungs} ladder rungs ${theme}`, async ({ page }) => {
      await page.goto(`/tests/visual/ladder.html?rungs=${rungs}&theme=${theme}`);
      await expect(page.locator('#stage svg').first()).toBeVisible();
      await expect(page.locator('#stage')).toHaveScreenshot(`ladder-${rungs}-${theme}.png`, { animations: 'disabled' });
    });
  }
}
