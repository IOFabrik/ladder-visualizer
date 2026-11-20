// @vitest-environment jsdom

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act } from 'react';
import { installTableLayout } from '../table-layout';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { AttributeTable, ConfigurationTable, ControllerInfo, ModuleInfoTable, ProgramNavigator, SourceAttributeInspector, TagTable } from '../../src/components';
import { parseString, parseDocumentString } from '../../src/parsers';

beforeAll(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  installTableLayout();
});
const controller = parseString(readFileSync(join(__dirname, '../fixtures/l5x/configuration/motion-message-v34.L5X'), 'utf8'), 'l5x').data!;
let root: ReturnType<typeof createRoot>;
function render(node: React.ReactNode) {
  const container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  act(() => root.render(node));
  return container;
}
afterEach(() => { act(() => root?.unmount()); document.body.replaceChildren(); });
const cells = (container: ParentNode) => [...container.querySelectorAll('tbody tr')]
  .map(row => [...row.querySelectorAll('td')].map(cell => cell.textContent));

describe('configuration attribute inspection', () => {
  it.each([false, true])('pins Name across every sort while preserving filtering, compare=%s', compare => {
    const attributes = { Alpha: 'z', Name: '', Zulu: 'a' };
    const container = render(<AttributeTable attributes={attributes} previousAttributes={{ ...attributes, Name: 'Old' }} compare={compare} pinName />);
    expect(cells(container)[0][0]).toBe('Name');
    for (const header of container.querySelectorAll<HTMLElement>('th')) {
      for (let click = 0; click < 2; click++) {
        act(() => header.click());
        expect(cells(container)[0][0]).toBe('Name');
        expect(cells(container)).toHaveLength(3);
      }
    }
    const input = container.querySelector('input')!;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'Alpha');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(cells(container).map(row => row[0])).toEqual(['Alpha']);
    act(() => root.render(<AttributeTable attributes={{ Alpha: 'z', Zulu: 'a' }} pinName />));
    expect(cells(container).some(row => row[0] === 'Name')).toBe(false);
  });

  it('keeps the default alphabetical order and pins removed names in opted-in comparisons', () => {
    const container = render(<AttributeTable attributes={{ Name: 'Test', Alpha: '1' }} />);
    expect(cells(container).map(row => row[0])).toEqual(['Alpha', 'Name']);
    act(() => root.render(<AttributeTable compare previousAttributes={{ Name: 'Removed', Alpha: '1' }} pinName />));
    expect(cells(container)[0]).toEqual(['Name', 'removed', 'Removed', 'Not present']);
  });

  it('renders, sorts and filters arbitrary attributes and keeps long, empty and escaped text', () => {
    const long = 'axis '.repeat(100);
    const container = render(<AttributeTable attributes={{ Z: long, Empty: '', Future: '<script>alert(1)</script>', Zero: '0' }} />);
    expect(cells(container)).toEqual([['Empty', '""'], ['Future', '<script>alert(1)</script>'], ['Z', long], ['Zero', '0']]);
    expect(container.querySelector('script')).toBeNull();
    act(() => (container.querySelector('th') as HTMLElement).click());
    expect(cells(container)[0][0]).toBe('Zero');
    const input = container.querySelector('input')!;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'alert');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(cells(container)).toEqual([['Future', '<script>alert(1)</script>']]);
    expect(container.textContent).toContain('1 of 4 attributes');
  });

  it('renders added, removed, modified and unchanged values without confusing empty and absent', () => {
    const container = render(<AttributeTable compare previousAttributes={{ Removed: '', Modified: '1.0', Same: '0' }}
      attributes={{ Added: '', Modified: '1', Same: '0' }} />);
    expect(cells(container)).toEqual([
      ['Added', 'added', 'Not present', '""'], ['Modified', 'modified', '1.0', '1'],
      ['Removed', 'removed', '""', 'Not present'], ['Same', 'unchanged', '0', '0'],
    ]);
  });

  it('compares entirely removed records and keeps repeated records separate', () => {
    const data = controller.tags[0].data!;
    const container = render(<ConfigurationTable compare previousData={[...data, ...data]} />);
    expect(container.querySelectorAll('table')).toHaveLength(2);
    expect(cells(container)).toHaveLength(48);
    expect(cells(container).every(row => row[1] === 'removed' && row[3] === 'Not present')).toBe(true);
  });

  it('expands configuration attributes in the existing tag table', () => {
    const container = render(<TagTable tags={[controller.tags[0]]} />);
    const expand = (label: string) => act(() => (container.querySelector(`button[aria-label="Expand ${label}"]`) as HTMLButtonElement).click());
    expand('Rx');
    expand('Rx.AxisParameters');
    const configuration = controller.tags[0].data!.flatMap(data => data.values).find(value => value.kind === 'configuration')!;
    if (configuration.kind !== 'configuration') throw new Error('Expected exported configuration');
    const viewport = container.querySelector<HTMLDivElement>('[data-continuous-viewport]')!;
    act(() => {
      viewport.scrollTop = (Object.keys(configuration.attributes).indexOf('AxisUpdateSchedule') + 2) * 34;
      viewport.dispatchEvent(new Event('scroll'));
    });
    expect(container.textContent).toContain('Rx.AxisParameters.@AxisUpdateSchedule');
    expect(container.textContent).toContain('Base');
  });
});

describe('motion group navigation', () => {
  it('accepts alias tags whose exports omit DataType', () => {
    const source = '<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="34.01" TargetType="Controller" TargetName="Test"><Controller Name="Test"><Tags><Tag Name="Alias" TagType="Alias" AliasFor="OtherTag" /></Tags></Controller></RSLogix5000Content>';
    const parsed = parseString(source, 'l5x').data!;
    const container = render(<ProgramNavigator controller={parsed} programs={[]} />);
    expect(container.textContent).toContain('Motion Groups');
  });

  it('selects groups and members, expands by keyboard, and exposes unresolved references', () => {
    const selected = vi.fn();
    const container = render(<ProgramNavigator controller={controller} programs={[]} onMotionTagSelect={selected} />);
    const item = (name: string) => [...container.querySelectorAll<HTMLElement>('[role="button"]')]
      .find(element => [...element.children].some(child => child.tagName === 'SPAN' && child.textContent === name))!;
    expect(item('Rx')).toBeUndefined();
    act(() => item('MotionGroup').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })));
    expect(item('Rx')).toBeDefined();
    act(() => item('Rx').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));
    expect(selected).toHaveBeenLastCalledWith(controller.tags[0], 0);
    act(() => item('Robot').click());
    expect(selected).toHaveBeenLastCalledWith(controller.tags[6], 6);
    expect(container.textContent).toContain('Unassigned or unresolved');
    expect(item('Axis_S5_N1')).toBeDefined();
  });

  it('matches group names case-insensitively and keeps ambiguous members out of both groups', () => {
    const axis = { ...controller.tags[0], data: [{ format: 'Axis', values: [{ kind: 'configuration' as const,
      elementName: 'AxisParameters', attributes: { MotionGroup: 'MOTIONGROUP' } }] }] };
    const tags = [axis, controller.tags[1]];
    const container = render(<ProgramNavigator controller={{ ...controller, tags }} programs={[]}
      initialExpanded={new Set(['motion-groups', 'motion-tag-1'])} />);
    expect(container.textContent).toContain('Rx');
    expect(container.textContent).not.toContain('Unassigned or unresolved');
    act(() => root.render(<ProgramNavigator controller={{ ...controller, tags: [...tags, { ...tags[1], name: 'MOTIONGROUP' }] }} programs={[]}
      initialExpanded={new Set(['motion-groups', 'motion-tag-1', 'motion-tag-2'])} />));
    expect(container.textContent).toContain('Unassigned or unresolved');
    expect([...container.querySelectorAll('span')].filter(span => span.textContent === 'Rx')).toHaveLength(1);
  });
});


describe('generic source attribute inspection', () => {
  it('browses unknown nested elements, scopes repeated names, pages long child lists and returns to the parent', () => {
    const source = `<RSLogix5000Content TargetType="Controller" TargetName="Test"><Controller Name="Test"><Future>${Array.from({ length: 51 }, (_, index) => `<Entry Name="Same" Position="${index}"/>`).join('')}</Future></Controller></RSLogix5000Content>`;
    const document = parseDocumentString(source, 'l5x').data!;
    const path = '/RSLogix5000Content/Controller[1]/Future[1]';
    const container = render(<SourceAttributeInspector document={document} initialPath={path} />);
    expect(container.textContent).toContain('50 of 51 child elements');
    const button = (name: string) => [...container.querySelectorAll('button')].find(button => button.textContent === name)!;
    act(() => button('Show next 50').click());
    expect(container.textContent).toContain('51 of 51 child elements');
    const entries = container.querySelectorAll('nav li button');
    act(() => (entries[50] as HTMLButtonElement).click());
    expect(cells(container)).toEqual([['Name', 'Same'], ['Position', '50']]);
    act(() => button('Parent element').click());
    expect(container.textContent).toContain('50 of 51 child elements');
    expect(container.querySelector('table')?.textContent).not.toContain('Position');
    act(() => button('Export root').click());
    expect(cells(container)).toEqual([['TargetName', 'Test'], ['TargetType', 'Controller']]);
  });

  it('reports missing source data for legacy documents instead of inventing attributes', () => {
    const document = parseDocumentString('<RSLogix5000Content TargetType="Controller" TargetName="Test"><Controller Name="Test"/></RSLogix5000Content>', 'l5x').data!;
    delete document.sourceElements;
    const container = render(<SourceAttributeInspector document={document} />);
    expect(container.textContent).toBe('Exported attributes are unavailable for this selection.');
    expect(container.querySelector('table')).toBeNull();
  });
});


describe('standard property views', () => {
  const source = `<RSLogix5000Content TargetType="Controller" TargetName="Test"><Controller Name="Test" FutureController="  kept  ">
    <Modules><Module Name="Local" CatalogNumber="1756-L85E" FutureModule="0001"><Ports><Port Id="1" Type="Ethernet" FuturePort=""/></Ports></Module></Modules>
    </Controller></RSLogix5000Content>`;
  const parsed = parseDocumentString(source, 'l5x').data!;
  const model = parsed.resources.find(resource => resource.kind === 'controller')!.data;

  it('renders only the supplied table after browsing elsewhere, and follows selection and document changes', () => {
    const container = render(<SourceAttributeInspector document={parsed} value={model.modules[0]} />);
    act(() => [...container.querySelectorAll('button')].find(button => button.textContent === 'Export root')!.click());
    act(() => root.render(<SourceAttributeInspector document={parsed} value={model.modules[0]} tableOnly pinName className="host-table" />));
    expect(cells(container)[0]).toEqual(['Name', 'Local']);
    expect(container.querySelectorAll('table')).toHaveLength(1);
    expect(container.querySelector('nav, h3')).toBeNull();
    expect(container.querySelector('input[aria-label="Find exported element"]')).toBeNull();
    expect(container.textContent).not.toMatch(/RSLogix5000Content|Export root|Parent element|child elements|FuturePort/);
    expect(container.querySelector('.host-table table')).not.toBeNull();
    act(() => root.render(<SourceAttributeInspector document={parsed} initialPath={parsed.resources[0].sourcePath} tableOnly pinName />));
    expect(cells(container)[0]).toEqual(['Name', 'Test']);
    const refreshed = parseDocumentString(source.replace('FutureController="  kept  "', 'FutureController="new"'), 'l5x').data!;
    act(() => root.render(<SourceAttributeInspector document={refreshed} value={refreshed.resources.find(resource => resource.kind === 'controller')!.data} tableOnly />));
    expect(cells(container)).toContainEqual(['FutureController', 'new']);
    act(() => root.render(<SourceAttributeInspector document={refreshed} value={{ name: 'Missing' }} tableOnly />));
    expect(container.querySelector('table')).toBeNull();
    expect(container.textContent).toContain('unavailable');
  });

  it('uses the same options in controller, module, configuration and normalized views', () => {
    const container = render(<ControllerInfo controller={model} document={parsed} tableOnly pinName />);
    expect(container.querySelector('[aria-label="Project summary"]')).not.toBeNull();
    expect(container.querySelector('nav')).toBeNull();
    expect(cells(container)[0]).toEqual(['Name', 'Test']);
    act(() => root.render(<ModuleInfoTable module={model.modules[0]} document={parsed} tableOnly pinName />));
    expect(container.querySelector('nav')).toBeNull();
    expect(cells(container)[0]).toEqual(['Name', 'Local']);
    act(() => root.render(<ConfigurationTable pinName data={[{ values: [{ kind: 'configuration', elementName: 'Settings', attributes: { Alpha: '1', Name: 'Settings' } }] }]} />));
    expect(cells(container)[0]).toEqual(['Name', 'Settings']);
    act(() => root.render(<SourceAttributeInspector value={{ name: 'Catalog', category: 'Predefined' }} tableOnly pinName />));
    expect(cells(container)[0]).toEqual(['name', 'Catalog']);
    expect(container.textContent).toContain('Normalized properties');
  });

  it('replaces manual controller and module rows with all exported attributes and retains the summary', () => {
    const container = render(<ControllerInfo controller={model} document={parsed} />);
    expect(cells(container)).toContainEqual(['FutureController', '  kept  ']);
    expect(container.querySelector('[aria-label="Project summary"]')?.textContent).toContain('I/O Modules1');
    act(() => root.render(<ModuleInfoTable module={model.modules[0]} document={parsed} />));
    expect(cells(container)).toContainEqual(['FutureModule', '0001']);
    expect(cells(container).some(row => row[0] === 'Inhibited' || row[0] === 'inhibited')).toBe(false);
  });

  it('resets the selected header when the owner changes and never substitutes the export root for a missing owner', () => {
    const container = render(<SourceAttributeInspector document={parsed} value={model.modules[0]} />);
    const button = [...container.querySelectorAll('nav li button')][0] as HTMLButtonElement;
    act(() => button.click());
    act(() => root.render(<SourceAttributeInspector document={parsed} value={model} />));
    expect(cells(container)).toContainEqual(['FutureController', '  kept  ']);
    act(() => root.render(<SourceAttributeInspector document={parsed} value={{ name: 'Missing' }} />));
    expect(container.querySelector('table')).toBeNull();
    expect(container.textContent).toContain('unavailable');
  });

  it('keeps JSON/legacy metadata, false/zero/empty values and nested structures without claiming XML fidelity', async () => {
    const container = render(<ControllerInfo controller={{ ...model, vendorMetadata: { FutureJSON: 'kept' } }} />);
    expect(cells(container)).toContainEqual(['name', 'Test']);
    expect(container.textContent).toContain('Normalized properties');
    expect(container.textContent).not.toContain('Exported attributes');
    const details = [...container.querySelectorAll('details')].find(detail => detail.firstElementChild?.textContent === 'vendorMetadata')!;
    expect(container.textContent).not.toContain('FutureJSON');
    await act(async () => { details.open = true; details.dispatchEvent(new Event('toggle')); });
    expect(cells(container)).toContainEqual(['FutureJSON', 'kept']);
    act(() => root.render(<ModuleInfoTable module={model.modules[0]} />));
    expect(cells(container)).toContainEqual(['inhibited', 'false']);
    act(() => root.render(<SourceAttributeInspector value={{ Empty: '', Zero: 0, False: false, Missing: undefined, Date: new Date('2026-01-01T00:00:00Z') }} />));
    expect(cells(container)).toEqual([['Date', '2026-01-01T00:00:00.000Z'], ['Empty', '\"\"'], ['False', 'false'], ['Zero', '0']]);
  });
});
