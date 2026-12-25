// @vitest-environment jsdom

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act } from 'react';
import { installTableLayout } from '../table-layout';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it } from 'vitest';
import { TagTable } from '../../src/components';
import type { NormalizedDataType, NormalizedTag } from '../../src/types';
import { createPredefinedDataTypes } from '../../src/data-types/predefined';
import { parseController } from '../parse-controller';

const fixtureDirectory = join(__dirname, '../fixtures/l5x');
const versions = ['33', '34', '35'] as const;

beforeAll(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  installTableLayout();
});

function fixtureTags(version: string): NormalizedTag[] {
  const source = readFileSync(join(fixtureDirectory, `tag-values-v${version}.L5X`), 'utf-8');
  const result = parseController(source);
  expect(result.success).toBe(true);
  return result.data!.tags;
}

function findRow(container: ParentNode, path: string): HTMLTableRowElement | undefined {
  return Array.from(container.querySelectorAll<HTMLTableRowElement>('tr[data-tag-path]'))
    .find((row) => row.dataset.tagPath === path);
}

function cellText(row: HTMLTableRowElement): string[] {
  return Array.from(row.querySelectorAll('td')).map((cell, index) => {
    if (index !== 0) return cell.textContent?.trim() ?? '';
    const nameCell = cell.cloneNode(true) as HTMLElement;
    nameCell.querySelector('button')?.remove();
    return nameCell.textContent?.trim() ?? '';
  });
}

function visiblePaths(container: ParentNode): string[] {
  return Array.from(container.querySelectorAll<HTMLTableRowElement>('tr[data-tag-path]'))
    .map((row) => row.dataset.tagPath!);
}

async function renderInteractive(
  tags: NormalizedTag[],
  dataTypes?: readonly NormalizedDataType[]
): Promise<{
  container: HTMLDivElement;
  root: Root;
}> {
  const container = document.createElement('div');
  const root = createRoot(container);
  await act(async () => {
    root.render(<TagTable tags={tags} dataTypes={dataTypes} />);
  });
  return { container, root };
}

async function clickExpansion(container: ParentNode, path: string): Promise<void> {
  const button = Array.from(container.querySelectorAll<HTMLButtonElement>('button'))
    .find((candidate) => candidate.getAttribute('aria-label') === `Expand ${path}`);
  expect(button).toBeDefined();
  await act(async () => {
    button!.click();
  });
}

async function setFilter(container: ParentNode, query: string): Promise<void> {
  const input = container.querySelector<HTMLInputElement>('input[placeholder="Filter tags..."]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, query);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

describe('TagTable', () => {
  it('matches the Studio 5000 tag column names and order', () => {
    const markup = renderToStaticMarkup(<TagTable tags={fixtureTags('33')} />);
    const container = document.createElement('div');
    container.innerHTML = markup;

    expect(Array.from(container.querySelectorAll('th')).map((header) => header.textContent?.trim()))
      .toEqual([
        'Name ▲',
        'Value',
        'Force Mask',
        'Style',
        'Data Type',
        'Description',
        'Constant',
      ]);
  });

  it.each(versions)('expands v%s structured tags into qualified Studio-style rows', async (version) => {
    const recipe = fixtureTags(version).find((tag) => tag.name === 'Recipe')!;
    const { container, root } = await renderInteractive([recipe]);

    expect(cellText(findRow(container, 'Recipe')!)).toEqual([
      'Recipe',
      '{...}',
      '{...}',
      '-',
      'RecipeType',
      '-',
      '',
    ]);
    expect(findRow(container, 'Recipe.Count')).toBeUndefined();

    await clickExpansion(container, 'Recipe');
    expect(visiblePaths(container)).toEqual(['Recipe', 'Recipe.Nested', 'Recipe.Count']);
    expect(cellText(findRow(container, 'Recipe.Count')!)).toEqual([
      'Recipe.Count',
      '2',
      '-',
      'Decimal',
      'DINT',
      'Recipe count',
      '',
    ]);
    expect(findRow(container, 'Recipe.Nested')).toBeDefined();
    expect(findRow(container, 'Recipe.Nested.Enabled')).toBeUndefined();

    await clickExpansion(container, 'Recipe.Nested');
    expect(visiblePaths(container)).toEqual([
      'Recipe',
      'Recipe.Nested',
      'Recipe.Nested.Steps',
      'Recipe.Nested.Enabled',
      'Recipe.Count',
    ]);
    expect(cellText(findRow(container, 'Recipe.Nested.Enabled')!)).toEqual([
      'Recipe.Nested.Enabled',
      '1',
      '-',
      'Decimal',
      'BOOL',
      'Nested enabled flag',
      '',
    ]);
    expect(cellText(findRow(container, 'Recipe.Nested.Steps')!)).toEqual([
      'Recipe.Nested.Steps',
      '{...}',
      '{...}',
      'Decimal',
      'DINT[2]',
      '-',
      '',
    ]);

    await clickExpansion(container, 'Recipe.Nested.Steps');
    expect(cellText(findRow(container, 'Recipe.Nested.Steps[1]')!)).toEqual([
      'Recipe.Nested.Steps[1]',
      '4',
      '5',
      'Decimal',
      'DINT',
      'Second recipe step',
      '',
    ]);

    await act(async () => root.unmount());
  });

  it.each(versions)('expands v%s raw-only UDT arrays from the declared type catalog', async (version) => {
    const source = readFileSync(join(fixtureDirectory, `raw-udt-array-v${version}.L5X`), 'utf8');
    const controller = parseController(source).data!;
    const raw = controller.programs[0].tags.find((tag) => tag.name === 'RawEvents')!;
    const { container, root } = await renderInteractive([raw], controller.dataTypes);

    expect(cellText(findRow(container, 'RawEvents')!)).toEqual([
      'RawEvents', '{...}', '{...}', '-', 'SOE_Data[2]', '-', '',
    ]);
    await clickExpansion(container, 'RawEvents');
    expect(visiblePaths(container)).toEqual(['RawEvents', 'RawEvents[0]', 'RawEvents[1]']);

    await clickExpansion(container, 'RawEvents[0]');
    expect(visiblePaths(container)).toContain('RawEvents[0].Events');
    expect(visiblePaths(container)).toContain('RawEvents[0].Timestamps');
    expect(visiblePaths(container)).toContain('RawEvents[0].Enabled');
    expect(visiblePaths(container)).not.toContain('RawEvents[0].ZZZZZZZZZZSOE_Data0');
    expect(cellText(findRow(container, 'RawEvents[0].Enabled')!)).toEqual([
      'RawEvents[0].Enabled', '-', '-', 'Decimal', 'BOOL', '-', '',
    ]);

    await clickExpansion(container, 'RawEvents[0].Events');
    await clickExpansion(container, 'RawEvents[0].Events[0]');
    expect(findRow(container, 'RawEvents[0].Events[0].Value')).toBeDefined();
    await act(async () => root.unmount());
  });

  it('keeps decorated values authoritative when a declared catalog is also available', async () => {
    const source = readFileSync(join(fixtureDirectory, 'raw-udt-array-v33.L5X'), 'utf8');
    const controller = parseController(source).data!;
    const decorated = controller.programs[0].tags.find((tag) => tag.name === 'DecoratedEvents')!;
    const { container, root } = await renderInteractive([decorated], controller.dataTypes);

    await clickExpansion(container, 'DecoratedEvents');
    await clickExpansion(container, 'DecoratedEvents[0]');
    await clickExpansion(container, 'DecoratedEvents[0].Events');
    await clickExpansion(container, 'DecoratedEvents[0].Events[0]');
    expect(cellText(findRow(container, 'DecoratedEvents[0].Events[0].Value')!)[1]).toBe('7');
    await act(async () => root.unmount());
  });

  it('does not build member rows for a large raw array until an element is expanded', async () => {
    let memberReads = 0;
    const dataType: NormalizedDataType = {
      name: 'SOE_Data', class: 'User',
      get members() {
        memberReads += 1;
        return [{ name: 'EventData', dataType: 'DINT', dimension: 0 }];
      },
    };
    const tag: NormalizedTag = {
      name: 'Events', tagType: 'Base', dataType: 'SOE_Data', dimensions: [300], scope: 'Program',
    };
    const { container, root } = await renderInteractive([tag], [dataType]);

    // Inspect the schema once to distinguish an empty exported definition from
    // a structure. Member rows still wait until an array element is expanded.
    expect(memberReads).toBeLessThan(20);
    await setFilter(container, 'Events');
    expect(memberReads).toBeLessThan(20);
    expect(visiblePaths(container)).toEqual(['Events']);
    await setFilter(container, '');
    await clickExpansion(container, 'Events');
    expect(memberReads).toBeLessThan(20);
    expect(visiblePaths(container).length).toBeLessThan(40);
    await clickExpansion(container, 'Events[0]');
    expect(memberReads).toBeLessThan(25);
    expect(findRow(container, 'Events[0].EventData')).toBeDefined();

    await setFilter(container, 'Events');
    expect(memberReads).toBeLessThan(25);
    expect(findRow(container, 'Events[0].EventData')).toBeDefined();
    expect(findRow(container, 'Events[1].EventData')).toBeUndefined();
    await act(async () => root.unmount());
  });

  it('prefers instance operand comments over declared member descriptions', async () => {
    const dataType: NormalizedDataType = {
      name: 'RecipeType',
      class: 'User',
      members: [{
        name: 'Count', dataType: 'DINT', dimension: 0, description: 'Generic count',
      }],
    };
    const tag: NormalizedTag = {
      name: 'Recipe', tagType: 'Base', dataType: 'RecipeType', scope: 'Controller',
      comments: [{
        operand: '.Count', text: 'Instance count', values: ['Instance count'], localizedTexts: [],
      }],
    };
    const { container, root } = await renderInteractive([tag], [dataType]);

    await clickExpansion(container, 'Recipe');
    expect(cellText(findRow(container, 'Recipe.Count')!)[5]).toBe('Instance count');
    await act(async () => root.unmount());
  });

  it('treats a declared zero dimension as a scalar leaf', async () => {
    const dataType: NormalizedDataType = {
      name: 'SOE_Data',
      class: 'User',
      members: [{
        name: 'EventNumber',
        dataType: 'DINT',
        dimension: 0,
        dimensions: [0],
        radix: 'Decimal',
      }],
    };
    const tag: NormalizedTag = {
      name: 'Events', tagType: 'Base', dataType: 'SOE_Data', scope: 'Program',
      data: [{ text: '00 00 00 00', values: [] }],
    };
    const { container, root } = await renderInteractive([tag], [dataType]);

    await clickExpansion(container, 'Events');
    expect(cellText(findRow(container, 'Events.EventNumber')!)).toEqual([
      'Events.EventNumber', '-', '-', 'Decimal', 'DINT', '-', '',
    ]);
    expect(container.querySelector('button[aria-label="Expand Events.EventNumber"]')).toBeNull();
    await act(async () => root.unmount());
  });

  it('does not render opaque raw bytes as a scalar value', () => {
    const tag: NormalizedTag = {
      name: 'RawCounter', tagType: 'Base', dataType: 'DINT', scope: 'Controller',
      data: [{ text: '00 00 00 2A', values: [] }],
    };
    const markup = renderToStaticMarkup(<TagTable tags={[tag]} />);
    const container = document.createElement('div');
    container.innerHTML = markup;

    expect(cellText(findRow(container, 'RawCounter')!)[1]).toBe('-');
    expect(markup).not.toContain('00 00 00 2A');
  });

  it('maps scalar value, force, style, type, description, and constant columns', () => {
    const scalar = fixtureTags('33').find((tag) => tag.name === 'ConstantCounter')!;
    const markup = renderToStaticMarkup(<TagTable tags={[scalar]} />);
    const container = document.createElement('div');
    container.innerHTML = markup;
    const row = findRow(container, 'ConstantCounter')!;

    expect(cellText(row)).toEqual([
      'ConstantCounter',
      '10',
      '11',
      'Decimal',
      'DINT',
      'Constant counter',
      '',
    ]);
    expect(row.querySelector<HTMLInputElement>('input[type="checkbox"]')?.checked).toBe(true);
  });

  it('uses the String representation for STRING tag values', () => {
    const stringValue = fixtureTags('33').find((tag) => tag.name === 'StringValue')!;
    const markup = renderToStaticMarkup(<TagTable tags={[stringValue]} dataTypes={createPredefinedDataTypes()} />);
    const container = document.createElement('div');
    container.innerHTML = markup;

    expect(cellText(findRow(container, 'StringValue')!)[1]).toBe("'0042'");
    expect(findRow(container, 'StringValue')!.querySelector('button')).toBeNull();
  });

  it('preserves scalar values and leaves MODULE/date-time types memberless with the full catalog', () => {
    const tags: NormalizedTag[] = ['DINT', 'MODULE', 'DT', 'LTIME', 'TIME32'].map((dataType) => ({
      name: dataType, dataType, tagType: 'Base', scope: 'Controller', value: 42,
    }));
    const container = document.createElement('div');
    const catalog = createPredefinedDataTypes();
    // Explicit exported atomic definitions are Declared, not bundled Atomic.
    catalog.find((type) => type.name === 'DINT')!.resolution = 'Declared';
    container.innerHTML = renderToStaticMarkup(<TagTable tags={tags} dataTypes={catalog} />);
    for (const tag of tags) {
      const row = findRow(container, tag.name)!;
      expect(cellText(row)[1]).toBe('42');
      expect(row.querySelector('button')).toBeNull();
    }
  });

  it('expands catalog-only TIMER and STRING members without manufacturing values', async () => {
    const tags: NormalizedTag[] = ['TIMER', 'STRING'].map((dataType) => ({
      name: dataType, dataType, tagType: 'Base', scope: 'Controller',
    }));
    const { container, root } = await renderInteractive(tags, createPredefinedDataTypes());
    await clickExpansion(container, 'TIMER');
    expect(visiblePaths(container)).toContain('TIMER.DN');
    expect(cellText(findRow(container, 'TIMER.ACC')!)[1]).toBe('-');
    await clickExpansion(container, 'STRING');
    expect(cellText(findRow(container, 'STRING.LEN')!)[1]).toBe('-');
    expect(cellText(findRow(container, 'STRING.DATA')!)[4]).toBe('SINT[82]');
    await act(async () => root.unmount());
  });

  it('searches metadata without materializing unloaded member names or values', async () => {
    const recipe = fixtureTags('33').find(tag => tag.name === 'Recipe')!;
    const { container, root } = await renderInteractive([recipe]);
    await setFilter(container, 'Count');
    expect(visiblePaths(container)).toEqual([]);
    await setFilter(container, 'Recipe');
    expect(visiblePaths(container)).toEqual(['Recipe']);
    await clickExpansion(container, 'Recipe');
    expect(visiblePaths(container)).toContain('Recipe.Count');
    await act(async () => root.unmount());
  });

  it('searches all metadata beyond former limits while bounding mounted rows and value reads', async () => {
    const visited = new Set<number>();
    const tags: NormalizedTag[] = Array.from({ length: 2000 }, (_, index) => ({
      name: `Tag${index}`, tagType: 'Base', dataType: index === 1999 ? 'NeedleType' : 'DINT', scope: 'Controller',
      get value() { visited.add(index); return index; },
    }));
    const { container, root } = await renderInteractive(tags);
    expect(visiblePaths(container).length).toBeLessThan(40);
    expect(visited.size).toBeLessThan(40);
    expect(container.textContent).not.toMatch(/Previous|Next|Page/);
    await setFilter(container, 'NeedleType');
    expect(visiblePaths(container)).toEqual(['Tag1999']);
    expect(visited.has(1999)).toBe(true);
    expect(visited.has(500)).toBe(false);
    await act(async () => root.unmount());
  });

  it('finds unvisited alias and dimensions metadata without reading tag values', async () => {
    const visited = new Set<number>();
    const tags = Array.from({ length: 600 }, (_, index): NormalizedTag => ({
      name: `Tag${index}`, tagType: 'Alias', dataType: 'DINT', scope: 'Controller',
      ...(index === 599 ? { aliasFor: 'RemoteTarget', dimensions: [317, 19] } : {}),
      get value() { visited.add(index); return 100000 + index; },
    }));
    const { container, root } = await renderInteractive(tags);
    expect(visited.has(599)).toBe(false);
    for (const query of ['RemoteTarget', '317,19']) {
      await setFilter(container, query);
      expect(visiblePaths(container)).toEqual(['Tag599']);
      expect(visited.has(500)).toBe(false);
    }
    visited.clear();
    await setFilter(container, '100599');
    expect(visiblePaths(container)).toEqual([]);
    expect(visited.size).toBe(0);
    expect(container.querySelector('[aria-label="Sort by Value"]')).toBeNull();
    await act(async () => root.unmount());
  });

  it('reaches later rows by scrolling', async () => {
    const tags: NormalizedTag[] = Array.from({ length: 600 }, (_, index) => ({
      name: `Tag${index}`, tagType: 'Base', dataType: 'DINT', scope: 'Controller',
    }));
    const container = document.createElement('div');
    const root = createRoot(container);
    await act(async () => root.render(<TagTable tags={tags} />));
    const viewport = container.querySelector<HTMLDivElement>('[data-continuous-viewport]')!;
    await act(async () => { viewport.scrollTop = 550 * 34; viewport.dispatchEvent(new Event('scroll')); });
    expect(findRow(container, 'Tag550')).toBeDefined();
    expect(visiblePaths(container).length).toBeLessThan(40);
    await act(async () => root.unmount());
  });

  it('keeps one expanded owner and nested state across sorting, then releases hidden detail', async () => {
    const recipe = { ...fixtureTags('33').find(tag => tag.name === 'Recipe')!, description: 'OnlyNeedle' };
    const other = { ...recipe, name: 'Other', description: 'Other metadata' };
    const { container, root } = await renderInteractive([recipe, other]);
    await clickExpansion(container, 'Recipe');
    await clickExpansion(container, 'Recipe.Nested');
    await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Sort by Name"]')!.click());
    expect(visiblePaths(container)).toContain('Recipe.Nested.Enabled');
    await clickExpansion(container, 'Other');
    expect(visiblePaths(container)).not.toContain('Recipe.Nested.Enabled');
    expect(visiblePaths(container)).toContain('Other.Count');
    await setFilter(container, 'OnlyNeedle');
    await setFilter(container, '');
    expect(visiblePaths(container)).not.toContain('Other.Count');
    await act(async () => root.unmount());
  });

  it('rejects enormous declared member lists before allocating virtual measurements', async () => {
    const tag: NormalizedTag = { name: 'Huge', tagType: 'Base', dataType: 'DINT', dimensions: [1_000_000_000], scope: 'Controller' };
    const { container, root } = await renderInteractive([tag], [{ name: 'DINT', class: 'User', members: [] }]);
    await clickExpansion(container, 'Huge');
    expect(container.textContent).toContain('The expanded member list exceeds the display limit');
    expect(visiblePaths(container)).toEqual(['Huge']);
    await act(async () => root.unmount());
  });

  it('keeps a focused member control mounted while its row leaves the visible range', async () => {
    const tag: NormalizedTag = { name: 'Events', tagType: 'Base', dataType: 'Event', dimensions: [600], scope: 'Controller' };
    const { container, root } = await renderInteractive([tag], [{ name: 'Event', class: 'User',
      members: [{ name: 'Count', dataType: 'DINT', dimension: 0 }] }]);
    document.body.append(container);
    await clickExpansion(container, 'Events');
    const focused = container.querySelector<HTMLButtonElement>('[aria-label="Expand Events[0]"]')!;
    await act(async () => focused.focus());
    const viewport = container.querySelector<HTMLDivElement>('[data-continuous-viewport]')!;
    await act(async () => { viewport.scrollTop = 500 * 34; viewport.dispatchEvent(new Event('scroll')); });
    expect(document.activeElement).toBe(focused);
    expect(focused.isConnected).toBe(true);
    expect(visiblePaths(container).length).toBeLessThan(40);
    await act(async () => root.unmount()); container.remove();
  });

  it('sorts by metadata through accessible column buttons', async () => {
    const alpha: NormalizedTag = { name: 'Alpha', tagType: 'Base', dataType: 'REAL', scope: 'Controller' };
    const beta: NormalizedTag = { name: 'Beta', tagType: 'Base', dataType: 'DINT', scope: 'Controller' };
    const { container, root } = await renderInteractive([alpha, beta]);
    await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Sort by Data Type"]')!.click());
    expect(visiblePaths(container)).toEqual(['Beta', 'Alpha']);
    expect(container.querySelector('th[aria-sort="ascending"]')?.textContent).toContain('Data Type');
    await act(async () => root.unmount());
  });

  it('renders the legacy scalar value when typed tag data is absent', () => {
    const tag: NormalizedTag = {
      name: 'Counter',
      tagType: 'Base',
      dataType: 'DINT',
      scope: 'Controller',
      value: 42,
    };

    const markup = renderToStaticMarkup(<TagTable tags={[tag]} />);
    const container = document.createElement('div');
    container.innerHTML = markup;

    expect(cellText(findRow(container, 'Counter')!)[1]).toBe('42');
  });

  it('expands a tag and a member that write their data types in another letter case', () => {
    const type = (name: string, member: string, dataType: string): NormalizedDataType =>
      ({ name, family: 'NoFamily', class: 'User', members: [{ name: member, dataType, dimension: 0 }] });
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);
    act(() => root.render(<TagTable tags={[{ name: 'Tank1', tagType: 'Base', dataType: 'tank', scope: 'Controller' }]}
      dataTypes={[type('Tank', 'Inlet', 'VALVE'), type('Valve', 'Open', 'BOOL')]} />));
    for (const path of ['Tank1', 'Tank1.Inlet']) act(() => findRow(container, path)!.querySelector('button')!.click());
    expect(visiblePaths(container)).toEqual(['Tank1', 'Tank1.Inlet', 'Tank1.Inlet.Open']);
    act(() => root.unmount());
    container.remove();
  });
});
