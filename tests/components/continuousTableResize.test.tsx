// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ContinuousTable } from '../../src/components/table/ContinuousTable';
import { TagTable } from '../../src/components/TagTable';
import type { NormalizedTag } from '../../src/types';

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

it('keeps descendant observation, measured height and focus attached to source rows when earlier branches expand', async () => {
  const reads = new Set<string>();
  const atomic = (name: string) => ({ kind: 'atomic' as const, name, dataType: 'DINT',
    get value() { reads.add(name); return '1'; } });
  const structure = (name: string) => ({ kind: 'structure' as const, name,
    members: [atomic('Child1'), atomic('Child2')] });
  const tag: NormalizedTag = { name: 'Root', scope: 'Controller', tagType: 'Base', dataType: 'UDT',
    data: [{ format: 'Decorated', values: [{ kind: 'structure', members: [structure('A'), structure('B'), atomic('C'),
      ...Array.from({ length: 600 }, (_, index) => atomic(`D${index}`))] }] }] };
  await act(async () => root.render(<TagTable tags={[tag]} />));
  const click = async (path: string) => {
    const button = container.querySelector<HTMLButtonElement>(`[aria-label="Expand ${path}"]`)!;
    expect(button).not.toBeNull();
    await act(async () => button.click());
  };
  const body = (path: string) => container.querySelector(`tr[data-tag-path="${path}"]`)?.closest('tbody');
  const observed = (target: Element) => observers.some(observer => observer.targets.has(target));
  await click('Root');
  const tall = body('Root.C')!;
  expect(observed(tall)).toBe(true);
  rowHeights.set(tall, 2809);
  await act(async () => deliverResize(tall, 2809));
  await nextAnimationFrame();
  await click('Root.B');
  expect(body('Root.C')).toBe(tall);
  expect(observed(tall)).toBe(true);
  const focused = container.querySelector<HTMLButtonElement>('[aria-label="Collapse Root.B"]')!;
  await act(async () => focused.focus());
  await click('Root.A');
  for (const path of ['Root.B', 'Root.B.Child1', 'Root.C']) {
    expect(observed(body(path)!)).toBe(true);
  }
  expect(reads.size).toBeLessThan(40);
  const viewport = container.querySelector<HTMLDivElement>('[data-continuous-viewport]')!;
  await act(async () => { viewport.scrollTop = 600; viewport.dispatchEvent(new Event('scroll')); });
  expect(body('Root.C')).toBe(tall);
  expect(document.activeElement).toBe(focused);

  await act(async () => { viewport.scrollTop = 10_000; viewport.dispatchEvent(new Event('scroll')); });
  expect(document.activeElement).toBe(focused);
  expect(focused.isConnected).toBe(true);
  expect(focused.getAttribute('aria-expanded')).toBe('true');
  expect(container.querySelectorAll('tbody[data-index]').length).toBeLessThan(40);
});
