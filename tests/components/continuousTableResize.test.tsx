// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ContinuousTable } from '../../src/components/table/ContinuousTable';

let container: HTMLDivElement;
let root: Root;
let observers: TestResizeObserver[];
let frames: Map<number, FrameRequestCallback>;
let nextFrame: number;
let originalHeight: PropertyDescriptor | undefined;
let originalWidth: PropertyDescriptor | undefined;
let rowHeights: WeakMap<Element, number>;

class TestResizeObserver {
  targets = new Set<Element>();
  constructor(readonly callback: ResizeObserverCallback) { observers.push(this); }
  observe(target: Element) { this.targets.add(target); }
  unobserve(target: Element) { this.targets.delete(target); }
  disconnect() { this.targets.clear(); }
}

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  observers = [];
  frames = new Map();
  nextFrame = 0;
  rowHeights = new WeakMap();
  vi.stubGlobal('ResizeObserver', TestResizeObserver);
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.set(++nextFrame, callback);
    return nextFrame;
  });
  vi.stubGlobal('cancelAnimationFrame', (frame: number) => frames.delete(frame));
  originalHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
  originalWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get() {
    if (this.hasAttribute('data-continuous-viewport')) return 360;
    if (this.tagName === 'TBODY') return rowHeights.get(this) ?? 34;
    return originalHeight?.get?.call(this) ?? 0;
  } });
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get() {
    return this.hasAttribute('data-continuous-viewport') ? 800 : originalWidth?.get?.call(this) ?? 0;
  } });
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  if (originalHeight) Object.defineProperty(HTMLElement.prototype, 'offsetHeight', originalHeight);
  else delete (HTMLElement.prototype as Partial<HTMLElement>).offsetHeight;
  if (originalWidth) Object.defineProperty(HTMLElement.prototype, 'offsetWidth', originalWidth);
  else delete (HTMLElement.prototype as Partial<HTMLElement>).offsetWidth;
  vi.unstubAllGlobals();
});

function deliverResize(target: Element, height: number) {
  const listeners = observers.filter(observer => observer.targets.has(target));
  expect(listeners.length).toBeGreaterThan(0);
  const entry = { target, borderBoxSize: [{ inlineSize: 800, blockSize: height }] } as unknown as ResizeObserverEntry;
  for (const observer of listeners) observer.callback([entry], observer as unknown as ResizeObserver);
}

async function nextAnimationFrame() {
  const pending = [...frames.values()];
  frames.clear();
  await act(async () => pending.forEach(callback => callback(0)));
}

it.each(['viewport', 'row'] as const)('defers %s resize-driven table changes until the next animation frame', async targetKind => {
  await act(async () => root.render(<ContinuousTable count={600} rowAt={index => `Tag_${index}`}
    getKey={row => row} columns={[{ key: 'name', label: 'Name', value: row => row }]}
    label="Resize regression" />));
  const mountedRows = () => container.querySelectorAll('tbody[data-index]').length;
  const before = mountedRows();
  expect(before).toBeGreaterThan(1);
  expect(before).toBeLessThan(40);
  const target = container.querySelector(targetKind === 'viewport' ? '[data-continuous-viewport]' : 'tbody[data-index]')!;
  const height = targetKind === 'viewport' ? 720 : 340;
  if (targetKind === 'row') rowHeights.set(target, height);

  // WebKit reports undelivered observations when measurement updates change
  // table layout during ResizeObserver delivery. Exercise the actual TanStack
  // observers and React adapter, rather than asserting an options object.
  await act(async () => deliverResize(target, height));
  expect(mountedRows()).toBe(before);
  expect(frames.size).toBeGreaterThan(0);

  await nextAnimationFrame();
  expect(targetKind === 'viewport' ? mountedRows() > before : mountedRows() < before).toBe(true);
  expect(mountedRows()).toBeLessThan(40);
});
