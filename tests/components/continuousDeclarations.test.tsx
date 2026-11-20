// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { beforeAll, expect, it } from 'vitest';
import { AOILocalTagTable, AOIParameterTable, type AOIParameter } from '../../src';
import { installTableLayout } from '../table-layout';

beforeAll(() => { globalThis.IS_REACT_ACT_ENVIRONMENT = true; installTableLayout(); });

it.each(['parameters', 'locals'] as const)('searches complete %s header metadata without touching unvisited default bodies', async kind => {
  let reads = 0;
  const declarations = Array.from({ length: 600 }, (_, index): AOIParameter => ({
    name: `Declaration${index}`, tagType: 'Base', dataType: 'DINT', usage: 'Input',
    externalAccess: index === 599 ? 'Read Only' : 'None', ...(index === 599 ? { dimensions: [317, 19] } : {}),
    get defaultData() { reads += 1; return []; },
  }));
  const container = document.createElement('div'), root = createRoot(container);
  await act(async () => root.render(kind === 'parameters' ? <AOIParameterTable parameters={declarations} /> : <AOILocalTagTable localTags={declarations} />));
  expect(reads).toBe(0);
  expect(container.querySelectorAll('tbody[data-index]').length).toBeLessThan(40);
  const input = container.querySelector<HTMLInputElement>('input[type="search"]')!;
  for (const query of ['Read Only', '317,19']) {
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, query);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(container.querySelectorAll('tbody[data-index]').length).toBe(1);
    expect(container.textContent).toContain('Declaration599');
    expect(reads).toBe(0);
  }
  await act(async () => root.unmount());
});
