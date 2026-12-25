import { expect, test } from '@playwright/test';

for (const theme of ['light', 'dark']) {
  test(`RLL ${theme}: verified bindings, neutral fallback and comparison fit their measured boxes`, async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setViewportSize({ width: 1440, height: 1200 });
    await page.goto(`/tests/visual/rll.html?theme=${theme}`);
    const verified = page.locator('[data-rll-preview="verified"]');
    await expect(verified.locator('.contact-xic')).toHaveCount(1);
    await expect(verified.locator('.coil-ote')).toHaveCount(1);
    await expect(verified.getByText('DelayTimer.PRE', { exact: true })).toBeVisible();
    await expect(verified.getByText('DelayTimer.ACC', { exact: true })).toBeVisible();
    await expect(verified.getByText('RawInput', { exact: true })).toBeVisible();
    const fallback = page.locator('[data-rll-preview="fallback"]');
    await expect(fallback.locator('.contact-xic')).toHaveCount(1);
    await expect(fallback.locator('.box-xic')).toHaveCount(0);
    await expect(fallback.locator('.box-custom_block [data-rll-diagnostic]')).toHaveCount(1);
    const partial = page.locator('[data-rll-preview="partial"]');
    await expect(partial.getByText('Param 2', { exact: true })).toBeVisible();
    await expect(partial.getByText('Param 3', { exact: true })).toBeVisible();
    await expect(partial.locator('[data-rll-member-reference]')).toHaveCount(0);
    await expect(page.locator('[data-inline-diff-operand-index="2"]')).toBeVisible();
    const clipped = await page.locator('.box-instruction').evaluateAll(boxes => boxes.flatMap((box, index) => {
      const outline = box.querySelector(':scope > rect') as SVGRectElement;
      const rect = outline.getBBox();
      return [...box.querySelectorAll('text')].filter(text => {
        const bounds = text.getBBox();
        return bounds.x < rect.x - 0.5 || bounds.x + bounds.width > rect.x + rect.width + 0.5
          || bounds.y < rect.y - 0.5 || bounds.y + bounds.height > rect.y + rect.height + 0.5;
      }).map(text => ({ box: index, text: text.textContent }));
    }));
    expect(clipped).toEqual([]);
    expect(errors).toEqual([]);
    const screenshot = await page.locator('#stage').screenshot({ path: testInfo.outputPath(`rll-bindings-${theme}.png`), animations: 'disabled' });
    await testInfo.attach(`RLL bindings ${theme}`, { body: screenshot, contentType: 'image/png' });
  });
}
