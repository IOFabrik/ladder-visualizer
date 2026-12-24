import { expect, test } from '@playwright/test';

test('renders the production FBD workload within budget', async ({ page }) => {
  await page.goto('/tests/visual/fbd.html?fixture=benchmark');
  await expect(page.locator('html')).toHaveAttribute('data-fbd-ready', 'true');
  const renderMs = Number(await page.locator('html').getAttribute('data-fbd-render-ms'));

  expect(await page.locator('.fbd-element').count()).toBe(150);
  console.info(`FBD render: ${renderMs.toFixed(1)} ms`);
  expect(renderMs).toBeLessThan(200);
});

test('keeps cached sheet switching and active viewport interaction within budget', async ({ page }) => {
  await page.goto('/tests/visual/fbd.html?fixture=benchmark');
  await expect(page.locator('html')).toHaveAttribute('data-fbd-ready', 'true');

  const switchMs = await page.evaluate(async () => {
    const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    tabs[1].click();
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    const startedAt = performance.now();
    tabs[0].click();
    await new Promise<void>((resolve) => {
      const check = () => {
        if (document.querySelectorAll('.fbd-element').length === 150) resolve();
        else requestAnimationFrame(check);
      };
      requestAnimationFrame(check);
    });
    return performance.now() - startedAt;
  });
  console.info(`FBD cached sheet switch: ${switchMs.toFixed(1)} ms`);
  expect(switchMs).toBeLessThan(150);

  const viewportPerformance = await page.evaluate(async () => {
    const pane = document.querySelector('.fbd-sheet');
    const viewport = document.querySelector('.fbd-sheet-content');
    if (!pane) throw new Error('expected sheet');
    if (!viewport) throw new Error('expected sheet content');
    const startedAt = performance.now();
    let changedFrames = 0;
    let lastTransform = viewport.getAttribute('transform');
    await new Promise<void>((resolve) => {
      const step = () => {
        const currentTransform = viewport.getAttribute('transform');
        if (currentTransform !== lastTransform) {
          changedFrames += 1;
          lastTransform = currentTransform;
        }
        pane.dispatchEvent(new WheelEvent('wheel', {
          bubbles: true,
          cancelable: true,
          deltaY: changedFrames % 2 === 0 ? 8 : -8,
          clientX: 640,
          clientY: 410,
        }));
        if (performance.now() - startedAt >= 500) resolve();
        else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    const elapsedSeconds = (performance.now() - startedAt) / 1_000;
    return {
      changedFrames,
      fps: changedFrames / elapsedSeconds,
    };
  });
  console.info(`FBD active viewport: ${viewportPerformance.fps.toFixed(1)} FPS`);
  expect(viewportPerformance.changedFrames).toBeGreaterThan(0);
  expect(viewportPerformance.fps).toBeGreaterThanOrEqual(30);
});
