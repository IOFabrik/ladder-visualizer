import { expect, test, type Page } from '@playwright/test';

/** Position and zoom of the sheet, read from the drawing. */
async function view(page: Page) {
  const transform = await page.locator('.fbd-sheet-content').getAttribute('transform');
  const [x, y, zoom] = transform!.match(/-?[\d.]+(?:e-?\d+)?/g)!.map(Number);
  return { x, y, zoom };
}

/** Sheet coordinates under a page position. */
async function under(page: Page, x: number, y: number) {
  const box = (await page.locator('.fbd-sheet').boundingBox())!;
  const now = await view(page);
  return { x: (x - box.x - now.x) / now.zoom, y: (y - box.y - now.y) / now.zoom };
}

async function open(page: Page) {
  await page.goto('/tests/visual/fbd.html');
  const box = (await page.locator('.fbd-sheet').boundingBox())!;
  // Wheel events carry whole pixels.
  return { x: Math.round(box.x + box.width / 2) + 60, y: Math.round(box.y + box.height / 2) - 40 };
}

const dispatch = (page: Page, events: { type: string; init: PointerEventInit }[]) =>
  page.locator('.fbd-sheet').evaluate((sheet, list) => {
    sheet.setPointerCapture = () => {};
    for (const { type, init } of list) sheet.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerType: 'touch', ...init }));
  }, events);

for (const button of ['left', 'middle', 'right'] as const) {
  test(`dragging with the ${button} button ${button === 'right' ? 'does nothing' : 'moves the sheet'}`, async ({ page }) => {
    const point = await open(page);
    const before = await view(page);
    await page.mouse.move(point.x, point.y);
    await page.mouse.down({ button });
    await page.mouse.move(point.x + 70, point.y + 30, { steps: 4 });
    await expect(page.locator('.fbd-sheet.dragging')).toHaveCount(button === 'right' ? 0 : 1);
    await page.mouse.up({ button });
    await expect(page.locator('.fbd-sheet.dragging')).toHaveCount(0);
    await page.mouse.move(point.x, point.y);
    const after = await view(page);
    const moved = button === 'right' ? 0 : 1;
    expect(after.x - before.x).toBeCloseTo(70 * moved, 1);
    expect(after.y - before.y).toBeCloseTo(30 * moved, 1);
    expect(after.zoom).toBe(before.zoom);
  });
}

test('the wheel moves the sheet and not the page', async ({ page }) => {
  const point = await open(page);
  await page.addStyleTag({ content: 'body { min-height: 3000px }' });
  const before = await view(page);
  await page.mouse.move(point.x, point.y);
  await page.mouse.wheel(20, 60);
  await expect.poll(async () => (await view(page)).y - before.y).toBeCloseTo(-30, 1);
  expect((await view(page)).x - before.x).toBeCloseTo(-10, 1);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('Ctrl and wheel, and a trackpad pinch, zoom about the pointer', async ({ page }) => {
  const point = await open(page);
  const before = await view(page), target = await under(page, point.x, point.y);
  await page.mouse.move(point.x, point.y);
  await page.keyboard.down('Control');
  await page.mouse.wheel(0, -200);
  await page.keyboard.up('Control');
  await expect.poll(async () => (await view(page)).zoom / before.zoom).toBeCloseTo(2 ** 0.4, 3);
  const after = await under(page, point.x, point.y);
  expect(after.x).toBeCloseTo(target.x, 1);
  expect(after.y).toBeCloseTo(target.y, 1);
});

test('the pinch events of Safari zoom about the pointer', async ({ page }) => {
  const point = await open(page);
  const before = await view(page), target = await under(page, point.x, point.y);
  const prevented = await page.locator('.fbd-sheet').evaluate((sheet, { x, y }) => [
    ['gesturestart', 1], ['gesturechange', 1.2], ['gesturechange', 1.5], ['gestureend', 1.5],
  ].map(([type, scale]) => !sheet.dispatchEvent(Object.assign(
    new Event(String(type), { bubbles: true, cancelable: true }), { scale, clientX: x, clientY: y },
  ))), point);
  expect(prevented).toEqual([true, true, true, true]);
  await expect.poll(async () => (await view(page)).zoom / before.zoom).toBeCloseTo(1.5, 3);
  expect((await under(page, point.x, point.y)).x).toBeCloseTo(target.x, 1);
});

test('the wheel still works after a Safari pinch that ends while a button is down', async ({ page }) => {
  const point = await open(page);
  await page.mouse.move(point.x, point.y);
  const gesture = (type: string) => page.locator('.fbd-sheet').evaluate((sheet, [name, x, y]) => {
    sheet.dispatchEvent(Object.assign(new Event(String(name), { cancelable: true }), { scale: 1, clientX: x, clientY: y }));
  }, [type, point.x, point.y]);
  await gesture('gesturestart');
  await page.mouse.down();
  await gesture('gestureend');
  await page.mouse.up();
  const before = await view(page);
  await page.mouse.wheel(0, 60);
  await expect.poll(async () => (await view(page)).y - before.y).toBeCloseTo(-30, 1);
});

test('Ctrl and click does not start a drag', async ({ page }) => {
  const point = await open(page);
  const before = await view(page);
  await dispatch(page, [
    { type: 'pointerdown', init: { pointerType: 'mouse', pointerId: 1, ctrlKey: true, clientX: point.x, clientY: point.y } },
    { type: 'pointermove', init: { pointerType: 'mouse', pointerId: 1, clientX: point.x + 50, clientY: point.y } },
  ]);
  await expect(page.locator('.fbd-sheet.dragging')).toHaveCount(0);
  expect(await view(page)).toEqual(before);
});

test('one finger moves and two fingers zoom', async ({ page }) => {
  const { x, y } = await open(page);
  const start = await view(page);
  const finger = (type: string, pointerId: number, clientX: number, clientY: number) => ({ type, init: { pointerId, clientX, clientY } });
  await dispatch(page, [finger('pointerdown', 1, x, y), finger('pointermove', 1, x + 25, y + 15)]);
  await expect.poll(async () => (await view(page)).x - start.x).toBeCloseTo(25, 1);
  const before = await view(page), target = await under(page, x + 75, y + 15);
  await dispatch(page, [
    finger('pointerdown', 2, x + 125, y + 15),
    finger('pointermove', 1, x, y + 15), finger('pointermove', 2, x + 150, y + 15),
    finger('pointerup', 1, x, y + 15), finger('pointerup', 2, x + 150, y + 15),
  ]);
  await expect.poll(async () => (await view(page)).zoom / before.zoom).toBeCloseTo(1.5, 3);
  expect((await under(page, x + 75, y + 15)).x).toBeCloseTo(target.x, 0);
  await expect(page.locator('.fbd-sheet.dragging')).toHaveCount(0);
});

test('a double-click zooms in and with Shift zooms out', async ({ page }) => {
  const point = await open(page);
  const before = await view(page), target = await under(page, point.x, point.y);
  await page.mouse.dblclick(point.x, point.y);
  await expect.poll(async () => (await view(page)).zoom / before.zoom).toBeCloseTo(2, 3);
  expect((await under(page, point.x, point.y)).x).toBeCloseTo(target.x, 1);
  await page.keyboard.down('Shift');
  await page.mouse.dblclick(point.x, point.y);
  await page.keyboard.up('Shift');
  await expect.poll(async () => (await view(page)).zoom / before.zoom).toBeCloseTo(1, 3);
});

test('the buttons zoom to the limits and Fit View restores the first position, also from the keyboard', async ({ page }) => {
  await open(page);
  const first = await view(page);
  const zoomIn = page.getByRole('button', { name: 'Zoom In' }), zoomOut = page.getByRole('button', { name: 'Zoom Out' });
  await zoomIn.focus();
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await view(page)).zoom / first.zoom).toBeCloseTo(1.2, 3);
  while (await zoomIn.isEnabled()) await zoomIn.click();
  expect((await view(page)).zoom).toBe(4);
  while (await zoomOut.isEnabled()) await zoomOut.click();
  expect((await view(page)).zoom).toBeCloseTo(0.1);
  await page.keyboard.press('Tab');
  await page.getByRole('button', { name: 'Fit View' }).focus();
  await page.keyboard.press('Space');
  expect(await view(page)).toEqual(first);
});

test('another sheet is fitted when it opens, and a new size keeps the position', async ({ page }) => {
  const point = await open(page);
  await page.mouse.move(point.x, point.y);
  await page.mouse.wheel(0, 90);
  const first = await view(page);
  await page.locator('.fbd-diagram').evaluate(diagram => { (diagram as HTMLElement).style.width = '700px'; });
  expect(await view(page)).toEqual(first);
  await page.getByRole('tab', { name: /Sheet 2/ }).click();
  await expect(page.locator('.fbd-diagram')).toHaveAttribute('data-sheet-number', '2');
  const second = await view(page);
  await page.getByRole('button', { name: 'Fit View' }).click();
  expect(await view(page)).toEqual(second);
});
