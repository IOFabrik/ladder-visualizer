// @vitest-environment jsdom
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import App from '../../demo/App';
import { installTableLayout } from '../table-layout';

const fixture = join(__dirname, '../fixtures/exploded-preview/day-of-week');
let container: HTMLDivElement;
let root: Root;

beforeAll(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  installTableLayout();
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
});
afterAll(() => vi.unstubAllGlobals());
beforeEach(async () => {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root.render(<App />));
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

function file(path: string): File {
  const bytes = readFileSync(path);
  const result = new File([bytes], path.split('/').pop()!);
  result.arrayBuffer = async () => new Uint8Array(bytes).buffer;
  result.text = async () => bytes.toString('utf8');
  return result;
}
function folder(side: 'previous' | 'current'): File[] {
  const directory = join(fixture, `${side}.preview`);
  return readdirSync(directory, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile()).map(entry => {
    const path = join(entry.parentPath, entry.name), result = file(path);
    Object.defineProperty(result, 'webkitRelativePath', { value: `${side}.preview/${relative(directory, path)}` });
    return result;
  });
}
async function choose(label: string, files: File[]) {
  const input = [...container.querySelectorAll('label')].find(element => element.textContent === label)!.querySelector('input')!;
  Object.defineProperty(input, 'files', { configurable: true, value: files });
  await act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })); });
}
const item = (name: string) => [...container.querySelectorAll<HTMLButtonElement>('nav button')].find(button => button.textContent === name);
async function select(name: string) {
  await expect.poll(() => item(name)).toBeDefined();
  await act(async () => item(name)!.click());
}
const changedRungs = () => [...container.querySelectorAll('[data-inline-diff-rung]')]
  .filter(rung => rung.getAttribute('data-state') !== 'unchanged').map(rung => rung.getAttribute('data-inline-diff-rung'));

it('opens the example and shows its exported attributes', async () => {
  await select('ACDTests (controller)');
  await expect.poll(() => container.querySelector('main')?.textContent).toContain('ProcessorType');
});

it('opens a preview folder and loads the selected routine', async () => {
  await choose('Open preview folder', folder('current'));
  await select('MainProgram / Test_DOW');
  await expect.poll(() => container.querySelector('main')?.textContent).toContain('Test_CurrentDate');
});

it('compares two files', async () => {
  await choose('Open project file', [file(join(fixture, 'current.L5X'))]);
  await choose('Compare with file', [file(join(fixture, 'previous.L5X'))]);
  await select('MainProgram / Test_DOW');
  await expect.poll(changedRungs).toEqual(['1']);
});

it('compares two preview folders', async () => {
  await choose('Open preview folder', folder('current'));
  await choose('Compare with folder', folder('previous'));
  await select('RSLogix5000Content/Programs/MainProgram/Routines/Test_DOW.xml');
  await expect.poll(changedRungs).toEqual(['1']);
});

it('reports a folder that is not a preview', async () => {
  const other = file(join(fixture, 'previous.L5X'));
  Object.defineProperty(other, 'webkitRelativePath', { value: 'other/previous.L5X' });
  await choose('Open preview folder', [other]);
  await expect.poll(() => container.querySelector('[role="alert"]')).not.toBeNull();
});
