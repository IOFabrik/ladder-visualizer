import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const fixture = join(import.meta.dirname, '../fixtures/exploded-preview/day-of-week');
const root = 'RSLogix5000Content', routine = `${root}/Programs/MainProgram/Routines/Test_DOW.xml`, skeleton = `${root}/${root}.xml`;
const binary = `${root}/Future/binary.xml`, empty = `${root}/Future/empty.xml`, extra = `${root}/Tags/Extra.xml`, unreadable = `${root}/DataTypes/FixtureRecord.xml`;
const st = `${root}/Programs/MainProgram/Routines/Test_DOW.st`;
const folder = (side: string) => join(fixture, `${side}.preview`);
const files = (side: string): Record<string, Buffer> => {
  const directory = folder(side), manifest = readFileSync(join(directory, 'manifest.json'));
  return { 'manifest.json': manifest, ...Object.fromEntries(JSON.parse(manifest.toString()).files.map(({ path }: { path: string }) => [path, readFileSync(join(directory, path))])) };
};
let directory: string;
const variants: Record<string, string> = {};
function variant(name: string, edit: (data: Record<string, Buffer>) => void, refresh = true) {
  const data = files('previous'); edit(data);
  if (refresh) {
    const manifest = JSON.parse(data['manifest.json'].toString());
    manifest.files = Object.entries(data).filter(([path]) => path !== 'manifest.json').map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength, sha256: createHash('sha256').update(bytes).digest('hex') }));
    data['manifest.json'] = Buffer.from(JSON.stringify(manifest, null, 2));
  }
  const destination = join(directory, `${name}.preview`);
  for (const [path, bytes] of Object.entries(data)) { const target = join(destination, path); mkdirSync(dirname(target), { recursive: true }); writeFileSync(target, bytes); }
  variants[name] = destination;
}
test.beforeAll(() => {
  directory = mkdtempSync(join(tmpdir(), 'ladder-original-files-146-'));
  variant('BOM', data => { data[routine] = Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), data[routine]]); });
  variant('CRLF', data => { data[routine] = Buffer.from(data[routine].toString().replace(/\r?\n/g, '\r\n')); });
  variant('formatting', data => { data[routine] = Buffer.concat([data[routine], Buffer.from('\n')]); });
  variant('metadata', data => { const manifest = JSON.parse(data['manifest.json'].toString()); manifest.generator.helperVersion = 'metadata-only'; data['manifest.json'] = Buffer.from(JSON.stringify(manifest, null, 4)); }, false);
  variant('missing', data => { delete data[routine]; }, false);
  variant('digest', data => { data[routine] = Buffer.from(data[routine].toString().replace('XIC(Test_CurrentDate)', 'XIO(Test_CurrentDate)')); }, false);
  variant('unknown', data => { data[`${root}/Future/unknown.xml`] = Buffer.from('<Future/>'); });
  variant('invalid', data => { data[binary] = Buffer.from([0xff, 0x0d, 0x0a, 0x00]); });
  variant('empty', data => { data[empty] = Buffer.alloc(0); });
  variant('unreadable', () => {});
  variant('malformed', data => { data['manifest.json'] = Buffer.from('{broken'); }, false);
  variant('extra', data => { data[extra] = Buffer.from('<Tag Name="Extra" TagType="Base" DataType="BOOL"/>'); });
  variant('old-ST', data => { data[st] = Buffer.from('// café\r\nResult := 0;\r\n'); });
  variant('new-ST', data => { data[st] = Buffer.from('\uFEFF// café\r\nResult := 1;\r\n'); });
});
test.afterAll(() => { rmSync(directory, { recursive: true, force: true }); });
async function pair(page: Page, previous = folder('previous'), current = folder('current')) {
  await page.goto('/'); await page.getByRole('button', { name: 'Compare preview folders', exact: true }).click();
  await page.getByLabel('Previous preview folder', { exact: true }).setInputFiles(previous);
  await page.getByLabel('Current preview folder', { exact: true }).setInputFiles(current);
}
const project = (page: Page) => page.getByRole('region', { name: 'Original project files', exact: true });
const metadata = (page: Page) => page.getByRole('region', { name: 'Packaging metadata', exact: true });
const gaps = (page: Page) => page.getByRole('region', { name: 'Unavailable evidence', exact: true });
const original = (page: Page, side: string) => page.getByRole('region', { name: `${side} original`, exact: true });

test('opens real focused XML and separate original manifest without changing the one-rung summary', async ({ page }) => {
  await pair(page);
  await expect(page.getByRole('region', { name: 'Supported project summary' })).toContainText('Rungs changed: 1');
  await project(page).getByRole('button', { name: routine, exact: true }).click({ timeout: 3_000 });
  const viewer = page.getByRole('region', { name: 'Original file comparison', exact: true });
  await expect(viewer.getByRole('heading', { name: routine, exact: true })).toBeVisible();
  expect(await original(page, 'Previous').locator('code').textContent()).toBe(readFileSync(join(folder('previous'), routine), 'utf8'));
  expect(await original(page, 'Current').locator('code').textContent()).toBe(readFileSync(join(folder('current'), routine), 'utf8'));
  await page.getByRole('navigation', { name: 'Focused original files' }).getByRole('button', { name: routine, exact: true }).click();
  await metadata(page).getByRole('button', { name: 'manifest.json', exact: true }).click();
  expect(await original(page, 'Previous').locator('code').textContent()).toBe(readFileSync(join(folder('previous'), 'manifest.json'), 'utf8'));
  expect(await original(page, 'Current').locator('code').textContent()).toBe(readFileSync(join(folder('current'), 'manifest.json'), 'utf8'));
  await expect(page.getByRole('region', { name: 'Supported project summary' })).toContainText('Rungs changed: 1');
});

for (const kind of ['BOM', 'CRLF', 'formatting']) test(`${kind} changes remain physical with zero supported logic edits`, async ({ page }) => {
  await pair(page, folder('previous'), variants[kind]);
  await expect(page.getByRole('region', { name: 'Supported project summary' })).toContainText('No supported logic changes');
  await project(page).getByRole('button', { name: routine, exact: true }).click();
  expect(await original(page, 'Current').locator('code').textContent()).toBe(readFileSync(join(variants[kind], routine), 'utf8'));
  await expect(original(page, 'Current')).toContainText(`${readFileSync(join(variants[kind], routine)).byteLength} bytes`);
  if (kind === 'BOM') await expect(original(page, 'Current')).toContainText('UTF-8 BOM present');
  if (kind === 'CRLF') await expect(original(page, 'Current')).toContainText('CRLF:');
  await expect(metadata(page).getByRole('button', { name: 'manifest.json', exact: true })).toBeVisible();
});

test('manifest-only edits leave project files and supported logic empty while preserving exact metadata text', async ({ page }) => {
  await pair(page, folder('previous'), variants.metadata);
  await expect(page.getByRole('region', { name: 'Supported project summary' })).toContainText('No supported logic changes');
  await expect(project(page).getByRole('button')).toHaveCount(0);
  await metadata(page).getByRole('button', { name: 'manifest.json', exact: true }).click();
  expect(await original(page, 'Current').locator('code').textContent()).toBe(readFileSync(join(variants.metadata, 'manifest.json'), 'utf8'));
});

for (const bad of ['missing', 'digest', 'unknown']) for (const side of ['Previous', 'Current']) test(`${side} ${bad} evidence retains originals and the healthy cached navigator`, async ({ page }) => {
  await pair(page, side === 'Previous' ? variants[bad] : folder('previous'), side === 'Current' ? variants[bad] : folder('previous'));
  await expect(page.getByRole('region', { name: 'Supported project summary' })).toContainText('Supported comparison is unavailable');
  const path = bad === 'unknown' ? `${root}/Future/unknown.xml` : routine;
  await expect(page.getByRole('region', { name: 'Revision diagnostics' })).toContainText(side);
  await expect(page.getByRole('region', { name: 'Revision diagnostics' })).toContainText(path);
  if (bad === 'missing') {
    await expect(project(page).getByRole('button', { name: routine, exact: true })).toHaveCount(0);
    await gaps(page).getByRole('button', { name: routine, exact: true }).click();
    await expect(original(page, side)).toContainText('Expected file missing');
  } else await project(page).getByRole('button', { name: path, exact: true }).click();
  const healthy = side === 'Current' ? 'Previous' : 'Current';
  await page.getByRole('group', { name: `${side} revision`, exact: true }).getByText('Readable originals', { exact: true }).click();
  await page.getByRole('group', { name: `${side} revision`, exact: true }).getByRole('button', { name: skeleton, exact: true }).click();
  expect(await original(page, side).locator('code').textContent()).toBe(readFileSync(join(variants[bad], skeleton), 'utf8'));
  await page.getByRole('button', { name: `Browse ${healthy.toLowerCase()} revision`, exact: true }).click();
  await expect(page.locator('aside').getByRole('button', { name: 'MainProgram', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Return to comparison', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Supported project summary' })).toContainText('Supported comparison is unavailable');
  await expect(page.getByRole('region', { name: 'Original file comparison' }).getByRole('heading', { name: skeleton, exact: true })).toBeVisible();
});

test('captured empty and invalid UTF8 files remain distinct from confirmed absence', async ({ page }) => {
  await pair(page, folder('previous'), variants.empty);
  await project(page).getByRole('button', { name: empty, exact: true }).click();
  await expect(original(page, 'Previous')).toContainText('Confirmed absent');
  await expect(original(page, 'Current')).toContainText('Captured empty file');
  await expect(original(page, 'Current')).toContainText('0 bytes');
  await page.getByLabel('Current preview folder', { exact: true }).setInputFiles(variants.invalid);
  await expect(page.getByRole('region', { name: 'Original file comparison' })).toHaveCount(0);
  await project(page).getByRole('button', { name: binary, exact: true }).click();
  await expect(original(page, 'Current')).toContainText('Invalid UTF-8');
  await expect(original(page, 'Current')).toContainText('ff 0d 0a 00');
  expect(await original(page, 'Current').textContent()).not.toContain('\ufffd');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download current original', exact: true }).click();
  const result = await download; expect(readFileSync((await result.path())!)).toEqual(Buffer.from([0xff, 0x0d, 0x0a, 0x00]));
});

test('unreadable and unknown membership are explicit rather than empty or deleted originals', async ({ page }) => {
  await page.addInitScript(() => {
    const original = File.prototype.arrayBuffer;
    File.prototype.arrayBuffer = function () {
      return this.webkitRelativePath.startsWith('unreadable.preview/') && this.name === 'FixtureRecord.xml' ? Promise.reject(new Error('authored read failure')) : original.call(this);
    };
  });
  await pair(page, folder('previous'), variants.unreadable);
  await gaps(page).getByRole('button', { name: unreadable, exact: true }).click();
  await expect(original(page, 'Current')).toContainText('Unreadable file');
  await expect(original(page, 'Current').locator('code')).toHaveCount(0);
  await page.getByLabel('Previous preview folder', { exact: true }).setInputFiles(variants.extra);
  await page.getByLabel('Current preview folder', { exact: true }).setInputFiles(variants.malformed);
  await gaps(page).getByRole('button', { name: extra, exact: true }).click();
  await expect(original(page, 'Current')).toContainText('Unknown membership');
  await expect(original(page, 'Previous').locator('code')).toContainText('Extra');
});

test('shows exact old and new ST sidecars while structured reconstruction remains unavailable', async ({ page }) => {
  await pair(page, variants['old-ST'], variants['new-ST']);
  await expect(page.getByRole('region', { name: 'Supported project summary' })).toContainText('Supported comparison is unavailable');
  await project(page).getByRole('button', { name: st, exact: true }).click();
  for (const side of ['Previous', 'Current']) expect(await original(page, side).locator('code').textContent())
    .toBe(readFileSync(join(variants[side === 'Previous' ? 'old-ST' : 'new-ST'], st), 'utf8'));
  await expect(original(page, 'Current')).toContainText('UTF-8 BOM present');
  await expect(original(page, 'Current')).toContainText('CRLF: 2');
});

test('cached browse returns without rereading and reset/replacement clear selected file evidence', async ({ page }) => {
  await page.addInitScript(() => { const state = window as any, read = File.prototype.arrayBuffer; state.previewReadCount = 0; File.prototype.arrayBuffer = function () { state.previewReadCount++; return read.call(this); }; });
  await pair(page); await project(page).getByRole('button', { name: routine, exact: true }).click();
  const reads = await page.evaluate(() => (window as any).previewReadCount);
  await page.getByRole('button', { name: 'Browse previous revision', exact: true }).click();
  await expect(page.locator('aside').getByRole('button', { name: 'MainProgram', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Return to comparison', exact: true }).click();
  expect(await page.evaluate(() => (window as any).previewReadCount)).toBe(reads);
  await expect(page.getByRole('region', { name: 'Original file comparison' }).getByRole('heading', { name: routine, exact: true })).toBeVisible();
  await page.getByLabel('Current preview folder', { exact: true }).setInputFiles(folder('previous'));
  await expect(page.getByRole('region', { name: 'Original file comparison' })).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Supported project summary' })).toContainText('No supported logic changes');
  await page.getByRole('button', { name: 'Load Demo', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Return to comparison', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Compare preview folders', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Original file comparison' })).toHaveCount(0);
});

for (const reject of [false, true]) test(`cached browse survives a pending opposite ${reject ? 'failure' : 'completion'} and replacement hides selected evidence before read settles`, async ({ page }) => {
  await page.addInitScript(() => {
    const state = window as any, read = File.prototype.arrayBuffer;
    state.holdOriginals = false; state.heldOriginals = [];
    state.releaseOriginal = async (fail: boolean) => {
      const pending = state.heldOriginals[0];
      if (fail) pending.reject(new Error('authored opposite failure')); else pending.resolve(await read.call(pending.file));
    };
    File.prototype.arrayBuffer = function () {
      if (!state.holdOriginals || this.name !== 'manifest.json') return read.call(this);
      return new Promise<ArrayBuffer>((resolve, reject) => state.heldOriginals.push({ file: this, resolve, reject }));
    };
  });
  await pair(page); await project(page).getByRole('button', { name: routine, exact: true }).click();
  await page.evaluate(() => { (window as any).holdOriginals = true; });
  await page.getByLabel('Current preview folder', { exact: true }).setInputFiles(folder('previous'));
  await expect.poll(() => page.evaluate(() => (window as any).heldOriginals.length)).toBe(1);
  await expect(page.getByRole('region', { name: 'Original file comparison' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Browse previous revision', exact: true }).click();
  await expect(page.locator('aside').getByRole('button', { name: 'MainProgram', exact: true })).toBeVisible();
  await page.evaluate(fail => (window as any).releaseOriginal(fail), reject);
  await expect(page.getByRole('button', { name: 'Return to comparison', exact: true })).toBeVisible();
  await expect(page.locator('header')).toContainText('previous.preview');
  await page.getByRole('button', { name: 'Return to comparison', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Supported project summary' })).toContainText(reject ? 'Supported comparison is unavailable' : 'No supported logic changes');
  await expect(page.getByRole('region', { name: 'Original file comparison' })).toHaveCount(0);
});
