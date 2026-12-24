import { globSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

declare const checkRungs: (source: string) => { rungs: number; problems: string[] };
declare const showWideRung: (source: string) => void;

test('text and boxes of every fixture rung stay apart in the browser', async ({ page }) => {
  await page.goto('/tests/visual/rungs.html');
  await page.waitForFunction(() => 'checkRungs' in window);
  let rungs = 0;
  for (const file of globSync('tests/fixtures/**/*.L5X')) {
    const result = await page.evaluate(source => checkRungs(source), readFileSync(file, 'utf8'));
    expect(result.problems, file).toEqual([]);
    rungs += result.rungs;
  }
  expect(rungs).toBeGreaterThan(40);
});

test('a rung wider than the diagram scrolls by drag, by click and by keyboard', async ({ page }) => {
  await page.goto('/tests/visual/rungs.html');
  await page.waitForFunction(() => 'showWideRung' in window);
  const project = (count: number) => {
    const contacts = Array.from({ length: count }, (_, index) => `XIC(LongPermissiveName${index})`).join('');
    return `<RSLogix5000Content TargetType="Controller" TargetName="C" SoftwareRevision="34.01">
    <Controller Name="C" ProcessorType="1756-L73"><Programs><Program Name="P"><Routines><Routine Name="R" Type="RLL"><RLLContent>
      <Rung Number="0" Type="N"><Text><![CDATA[${contacts}OTE(Run);]]></Text></Rung>
    </RLLContent></Routine></Routines></Program></Programs></Controller></RSLogix5000Content>`;
  };
  await page.evaluate(source => showWideRung(source), project(12));
  const scroller = page.locator('.rung-scroll-container');
  const position = () => scroller.evaluate(element => element.scrollLeft);
  const left = page.getByRole('button', { name: 'Scroll rung 0 left' }), right = page.getByRole('button', { name: 'Scroll rung 0 right' });
  await expect(right).toBeVisible();
  await expect(left).toBeHidden();
  await page.mouse.move(250, 40);
  await page.mouse.down();
  await page.mouse.move(150, 40);
  await page.mouse.up();
  await page.mouse.move(100, 40);
  expect(await position()).toBe(100);
  await right.click();
  await expect.poll(position).toBe(250);
  await left.focus();
  await page.keyboard.press('Enter');
  await expect.poll(position).toBe(100);
  await scroller.evaluate(element => { element.scrollLeft = element.scrollWidth; });
  await expect(right).toBeHidden();
  // The next routine reuses this row for its own, wider rung.
  await page.evaluate(source => showWideRung(source), project(20));
  await expect(right).toBeVisible();
});
