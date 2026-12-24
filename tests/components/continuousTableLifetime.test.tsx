// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { ContinuousTable, MetadataTable } from '../../src/components/table/ContinuousTable';
import { installTableLayout } from '../table-layout';

let container: HTMLDivElement;
let root: Root | undefined;

beforeAll(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  installTableLayout();
});
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  if (root) await act(async () => root!.unmount());
  container.remove();
  vi.useRealTimers();
});

async function renderAndScroll() {
  await act(async () => root!.render(<ContinuousTable count={600} rowAt={index => `Tag${index}`}
    getKey={row => row} columns={[{ key: 'name', label: 'Name', value: row => row }]} label="Lifetime regression" />));
  const viewport = container.querySelector<HTMLDivElement>('[data-continuous-viewport]')!;
  await act(async () => {
    viewport.scrollTop = 300 * 34;
    viewport.dispatchEvent(new Event('scroll'));
  });
  expect(container.querySelector('tbody[data-index="300"]')).not.toBeNull();
}

it('keeps scroll notifications active while the table is mounted', async () => {
  await renderAndScroll();
  expect(vi.getTimerCount()).toBeGreaterThan(0);
  await act(async () => vi.runOnlyPendingTimers());
  expect(container.querySelector('tbody[data-index="300"]')).not.toBeNull();
});

it('retires pending scroll notifications before the desktop window environment closes', async () => {
  await renderAndScroll();
  await act(async () => root!.unmount());
  root = undefined;
  const windowDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'window')!;
  expect(windowDescriptor).toBeDefined();
  expect(Reflect.deleteProperty(globalThis, 'window')).toBe(true);
  try {
    // Execute the real TanStack debounce after unmount, when teardown has removed window.
    expect(() => vi.runOnlyPendingTimers()).not.toThrow();
  } finally {
    Object.defineProperty(globalThis, 'window', windowDescriptor);
  }
});

it('does not visit every row again when a table renders with the same rows', async () => {
  const rows = Array.from({ length: 600 }, (_, index) => `Tag${index}`);
  const columns = [{ key: 'name', label: 'Name', value: (row: string) => row }];
  const searchValues = (row: string) => [row];
  const getKey = vi.fn((row: string) => row);
  const table = (className: string) => <MetadataTable rows={rows} getKey={getKey} searchValues={searchValues}
    columns={columns} label="Stable rows" className={className} />;
  await act(async () => root!.render(table('first')));
  getKey.mockClear();
  await act(async () => root!.render(table('second')));
  expect(getKey.mock.calls.length).toBeLessThan(200);
});
