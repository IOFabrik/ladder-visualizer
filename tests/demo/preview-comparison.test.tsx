// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { PreviewComparisonPanel } from '../../demo/PreviewComparisonPanel';
import * as api from '../../src';

it('keeps side jobs independent, retains failed opened objects and aborts both on unmount', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const jobs: Array<{ signal: AbortSignal; resolve: (revision: api.ExplodedPreviewRevision) => void }> = [];
  const opening = vi.spyOn(api, 'openExplodedPreview').mockImplementation((_source, options) => new Promise(resolve => jobs.push({ signal: options!.signal!, resolve })));
  const bytes = vi.spyOn(api, 'diffPreviewFiles').mockImplementation((previous, current) => ({ previous, current,
    projectFiles: [], metadataFiles: [], unavailable: [], diagnostics: [], source: { status: 'unavailable', fidelity: 'bytes' } }));
  const comparing = vi.spyOn(api, 'compareExplodedPreviews').mockImplementation((previous, current) => ({ previous, current,
    subjects: [], metadataFiles: [], diagnostics: [] }));
  const container = document.createElement('div'), root = createRoot(container); document.body.append(container);
  const select = async (side: string, name: string) => {
    const input = container.querySelector<HTMLInputElement>(`input[aria-label="${side} preview folder"]`)!;
    const file = new File(['{}'], 'manifest.json'); Object.defineProperty(file, 'webkitRelativePath', { value: `${name}/manifest.json` });
    Object.defineProperty(input, 'files', { configurable: true, value: [file] });
    await act(async () => input.dispatchEvent(new Event('change', { bubbles: true })));
  };
  let mounted = true;
  try {
    await act(async () => root.render(<PreviewComparisonPanel />));
    await select('Previous', 'old.preview'); await select('Current', 'current.preview');
    expect(jobs).toHaveLength(2); expect(jobs[0].signal.aborted).toBe(false); expect(jobs[1].signal.aborted).toBe(false);
    await select('Previous', 'replacement.preview');
    expect(jobs[0].signal.aborted).toBe(true); expect(jobs[1].signal.aborted).toBe(false);
    const failed = { entries: [], parseResult: { success: false }, diagnostics: [{ path: 'missing.xml', code: 'MISSING_PREVIEW_ENTRY', message: 'Missing original' }] } as unknown as api.ExplodedPreviewRevision;
    const healthy = { entries: [], parseResult: { success: true }, diagnostics: [] } as unknown as api.ExplodedPreviewRevision;
    await act(async () => { jobs[2].resolve(failed); jobs[1].resolve(healthy); });
    expect(comparing).toHaveBeenLastCalledWith(failed, healthy, []);
    expect(container.textContent).toContain('missing.xml');
    await act(async () => jobs[0].resolve(healthy));
    expect(comparing).toHaveBeenLastCalledWith(failed, healthy, []);
    act(() => root.unmount()); mounted = false;
    expect(jobs[1].signal.aborted).toBe(true); expect(jobs[2].signal.aborted).toBe(true);
  } finally {
    if (mounted) act(() => root.unmount()); container.remove(); opening.mockRestore(); comparing.mockRestore(); bytes.mockRestore(); vi.unstubAllGlobals();
  }
});

it('reports supported controller-property edits from file subjects without comparison totals', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const input = (name: string) => ({ state: 'present' as const, source: `<RSLogix5000Content TargetName="${name}" TargetType="Controller"><Controller Name="${name}"><Programs/></Controller></RSLogix5000Content>` });
  const documentDiff = api.diffDocuments(input('Previous'), input('Current'));
  expect(documentDiff.typed?.controllerInfo.changes.some(change => change.property === 'name'
    && change.oldValue === 'Previous' && change.newValue === 'Current')).toBe(true);
  const revision = { entries: [], parseResult: { success: true }, diagnostics: [] } as unknown as api.ExplodedPreviewRevision;
  const opening = vi.spyOn(api, 'openExplodedPreview').mockResolvedValue(revision);
  const path = 'RSLogix5000Content/RSLogix5000Content.xml';
  const evidence = { state: 'captured' as const, sizeBytes: 0 };
  const bytes = vi.spyOn(api, 'diffPreviewFiles').mockImplementation((previous, current) => ({ previous, current,
    projectFiles: [{ path, kind: 'modified', previous: evidence, current: evidence }], metadataFiles: [], unavailable: [], diagnostics: [],
    source: { status: 'different', fidelity: 'bytes' } }));
  const comparing = vi.spyOn(api, 'compareExplodedPreviews').mockReturnValue({ previous: revision, current: revision,
    subjects: [{ ...documentDiff, file: { path, status: 'modified' }, state: 'changed',
      previous: { path, evidence, owners: [] }, current: { path, evidence, owners: [] },
      source: { status: 'different', fidelity: 'bytes' }, routines: [], entries: [] }], metadataFiles: [], diagnostics: [] });
  const container = document.createElement('div'), root = createRoot(container); document.body.append(container);
  try {
    await act(async () => root.render(<PreviewComparisonPanel />));
    for (const side of ['Previous', 'Current']) {
      const element = container.querySelector<HTMLInputElement>(`input[aria-label="${side} preview folder"]`)!;
      const file = new File(['{}'], 'manifest.json'); Object.defineProperty(file, 'webkitRelativePath', { value: `${side}.preview/manifest.json` });
      Object.defineProperty(element, 'files', { configurable: true, value: [file] });
      await act(async () => { element.dispatchEvent(new Event('change', { bubbles: true })); });
    }
    expect(container.textContent).toContain('Controller properties changed.');
    expect(container.textContent).not.toContain('No supported logic changes');
  } finally { act(() => root.unmount()); container.remove(); opening.mockRestore(); comparing.mockRestore(); bytes.mockRestore(); vi.unstubAllGlobals(); }
});

const routinePath = 'RSLogix5000Content/Programs/P/Routines/Logic.xml';
const body = (type: 'RLL' | 'ST', label: string | undefined, text: string) => {
  const attribute = label === undefined ? '' : ` OnlineEditType="${label}"`;
  return type === 'RLL'
    ? `<RLLContent${attribute}>${text ? `<Rung Number="0" Type="N"><Text><![CDATA[${text}]]></Text></Rung>` : ''}</RLLContent>`
    : `<STContent${attribute}>${text ? `<Line Number="0"><![CDATA[${text}]]></Line>` : ''}</STContent>`;
};
async function authoredRevision(type: 'RLL' | 'ST', content?: string, description = '') {
  const { createHash } = await import('node:crypto');
  const encode = (value: string) => new Uint8Array(new TextEncoder().encode(value));
  const hash = (value: Uint8Array) => createHash('sha256').update(value).digest('hex');
  const options = 'RSLogix5000Content/export-options.yaml';
  const files: Record<string, Uint8Array> = {
    [options]: encode('schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n'),
    'RSLogix5000Content/RSLogix5000Content.xml': encode('<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="35.01" TargetName="C" TargetType="Controller"><Controller Name="C" ProcessorType="1756-L85E"><Programs/></Controller></RSLogix5000Content>'),
    'RSLogix5000Content/Programs/P/P.xml': encode('<Program Name="P"><Routines/></Program>'),
  };
  if (content !== undefined) files[routinePath] = encode(`<Routine Name="Logic" Type="${type}"><Description>${description}</Description>${content}</Routine>`);
  files['manifest.json'] = encode(JSON.stringify({ schemaVersion: 2, fixture: { testGenerated: true },
    source: { path: 'Authored.ACD', sizeBytes: 0, sha256: hash(new Uint8Array()) },
    generator: { helperVersion: 'test', vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82', formatVersion: 2, configurationSha256: hash(files[options]) },
    files: Object.entries(files).map(([path, data]) => ({ path, sizeBytes: data.byteLength, sha256: hash(data) })),
  }));
  const revision = await api.openExplodedPreview({ entries: Object.entries(files).map(([path, data]) => ({ path, sizeBytes: data.length })), readBytes: async path => files[path] });
  expect(revision.parseResult.success, JSON.stringify(revision.diagnostics)).toBe(true);
  return revision;
}
async function inspectPair(previous: api.ExplodedPreviewRevision, current: api.ExplodedPreviewRevision,
  inspect: (container: HTMLDivElement, observations: { opening: ReturnType<typeof vi.spyOn>; comparing: ReturnType<typeof vi.spyOn>; rendering: ReturnType<typeof vi.spyOn> }) => Promise<void>) {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const opening = vi.spyOn(api, 'openExplodedPreview').mockResolvedValueOnce(previous).mockResolvedValueOnce(current);
  const comparing = vi.spyOn(api, 'compareExplodedPreviews');
  const rendering = vi.spyOn(api, 'InlineDiffRung');
  const container = document.createElement('div'), root = createRoot(container); document.body.append(container);
  try {
    await act(async () => root.render(<PreviewComparisonPanel />));
    for (const side of ['Previous', 'Current']) {
      const input = container.querySelector<HTMLInputElement>(`input[aria-label="${side} preview folder"]`)!;
      const file = new File(['{}'], 'manifest.json'); Object.defineProperty(file, 'webkitRelativePath', { value: `${side}.preview/manifest.json` });
      Object.defineProperty(input, 'files', { configurable: true, value: [file] });
      await act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })); });
    }
    await inspect(container, { opening, comparing, rendering });
  } finally { act(() => root.unmount()); container.remove(); opening.mockRestore(); comparing.mockRestore(); rendering.mockRestore(); vi.unstubAllGlobals(); }
}
const focusedRoutine = (container: HTMLDivElement) => container.querySelector<HTMLElement>('section[aria-label="Focused routine"]')!;
function editPicker(container: HTMLDivElement) {
  const select = container.querySelector<HTMLSelectElement>('select[aria-label="Edit body"]');
  expect(select, 'the edit body selector must have an accessible name').not.toBeNull();
  return select!;
}
async function chooseBody(select: HTMLSelectElement, label: string) {
  const option = [...select.options].find(option => option.textContent?.startsWith(label));
  expect(option, `an explicit option for ${label}`).toBeDefined();
  await act(async () => { select.value = option!.value; select.dispatchEvent(new Event('change', { bubbles: true })); });
}

it('defaults to a changed RLL edit body and switches distinct bodies without reopening or recomparing', async () => {
  const previous = await authoredRevision('RLL', body('RLL', undefined, 'XIC(UnmarkedOnly)OTE(UnmarkedCoil);')
    + body('RLL', 'Current', 'XIC(CurrentOnly)OTE(CurrentCoil);') + body('RLL', 'PendingEdits', 'XIC(PendingOnly)OTE(PendingCoil);'));
  const current = await authoredRevision('RLL', body('RLL', undefined, 'XIC(UnmarkedOnly)OTE(UnmarkedCoil);')
    + body('RLL', 'Current', 'XIO(CurrentOnly)OTE(CurrentCoil);') + body('RLL', 'PendingEdits', 'XIO(PendingOnly)OTE(PendingCoil);'));
  await inspectPair(previous, current, async (container, { opening, comparing, rendering }) => {
    const select = editPicker(container), focused = focusedRoutine(container);
    expect([...select.options].map(option => option.textContent)).toEqual(['Unmarked — unchanged', 'Current — changed', 'PendingEdits — changed']);
    expect(select.selectedOptions[0].textContent).toBe('Current — changed');
    expect(focused.querySelector('svg')?.textContent).toContain('CurrentOnly');
    expect(focused.querySelector('svg')?.textContent).not.toMatch(/PendingOnly|UnmarkedOnly/);
    const edit = comparing.mock.results[0].value.subjects[0].routines[0].diff.editComparisons!.find((edit: api.RoutineEditComparison) => edit.onlineEditType === 'Current')!;
    const props = rendering.mock.calls.at(-1)![0] as api.InlineDiffRungProps;
    const node = props.model.nodes.find(node => node.kind === 'instruction')!;
    expect(node.kind).toBe('instruction');
    if (node.kind === 'instruction') {
      expect(node.oldInstruction).toBe(edit.previous!.rungs[0].instructions[0]);
      expect(node.newInstruction).toBe(edit.current!.rungs[0].instructions[0]);
      expect(node.oldInstruction?.binding).toBe(edit.previous!.rungs[0].instructions[0].binding);
      expect(node.newInstruction?.binding).toBe(edit.current!.rungs[0].instructions[0].binding);
    }
    await chooseBody(select, 'PendingEdits');
    expect(focused.querySelector('svg')?.textContent).toContain('PendingOnly');
    expect(focused.querySelector('svg')?.textContent).not.toMatch(/CurrentOnly|UnmarkedOnly/);
    await chooseBody(select, 'Unmarked');
    expect(focused.querySelector('svg')?.textContent).toContain('UnmarkedOnly');
    expect(focused.querySelector('svg')?.textContent).not.toMatch(/CurrentOnly|PendingOnly/);
    expect(container.querySelector('nav[aria-label="Focused original files"] button')?.textContent).toBe(routinePath);
    await act(async () => { container.querySelector<HTMLButtonElement>('nav[aria-label="Focused original files"] button')!.click(); });
    expect(container.querySelector('pre[aria-label="Previous original text"] code')?.textContent).toBe(new TextDecoder().decode(previous.readRaw(routinePath)));
    expect(container.querySelector('pre[aria-label="Current original text"] code')?.textContent).toBe(new TextDecoder().decode(current.readRaw(routinePath)));
    expect(opening.mock.calls.map(call => call[0])).toHaveLength(2);
    expect(comparing).toHaveBeenCalledTimes(1);
  });
});

it.each(['added', 'removed'] as const)('keeps %s unmarked, explicit-empty and Current RLL bodies separate', async kind => {
  const full = await authoredRevision('RLL', body('RLL', undefined, 'XIC(UnmarkedOnly)OTE(UnmarkedCoil);')
    + body('RLL', '', 'XIC(EmptyLabelOnly)OTE(EmptyLabelCoil);') + body('RLL', 'Current', 'XIC(CurrentOnly)OTE(CurrentCoil);'));
  const absent = await authoredRevision('RLL');
  const previous = kind === 'added' ? absent : full, current = kind === 'added' ? full : absent;
  await inspectPair(previous, current, async (container, { comparing, rendering }) => {
    const select = editPicker(container), focused = focusedRoutine(container);
    expect([...select.options].map(option => option.textContent)).toEqual(['Unmarked — changed', 'Empty label — changed', 'Current — changed']);
    for (const [label, operand] of [['Unmarked', 'UnmarkedOnly'], ['Empty label', 'EmptyLabelOnly'], ['Current', 'CurrentOnly']]) {
      await chooseBody(select, label);
      expect(focused.querySelector('svg')?.getAttribute('data-state')).toBe(kind);
      expect(focused.querySelector('svg')?.textContent).toContain(operand);
      for (const other of ['UnmarkedOnly', 'EmptyLabelOnly', 'CurrentOnly'].filter(value => value !== operand)) expect(focused.querySelector('svg')?.textContent).not.toContain(other);
      expect(rendering.mock.calls.at(-1)![0].instructionContext).toBe((kind === 'added' ? current : previous).parseResult.context);
    }
    expect(comparing).toHaveBeenCalledTimes(1);
  });
});

it('selects removed and added bodies inside one modified routine without borrowing Current rungs', async () => {
  const previous = await authoredRevision('RLL', body('RLL', 'Current', 'XIC(StableOnly)OTE(StableCoil);')
    + body('RLL', 'Original', 'XIC(RemovedOnly)OTE(RemovedCoil);'));
  const current = await authoredRevision('RLL', body('RLL', 'Current', 'XIC(StableOnly)OTE(StableCoil);')
    + body('RLL', 'PendingEdits', 'XIC(AddedOnly)OTE(AddedCoil);'));
  await inspectPair(previous, current, async (container, { comparing, rendering }) => {
    const select = editPicker(container), focused = focusedRoutine(container);
    expect(select.selectedOptions[0].textContent).toBe('Original — changed');
    expect(focused.querySelector('svg')?.getAttribute('data-state')).toBe('removed');
    expect(focused.querySelector('svg')?.textContent).toContain('RemovedOnly');
    expect(focused.querySelector('svg')?.textContent).not.toMatch(/StableOnly|AddedOnly/);
    expect(rendering.mock.calls.at(-1)![0].instructionContext).toBe(previous.parseResult.context);
    await chooseBody(select, 'PendingEdits');
    expect(focused.querySelector('svg')?.getAttribute('data-state')).toBe('added');
    expect(focused.querySelector('svg')?.textContent).toContain('AddedOnly');
    expect(focused.querySelector('svg')?.textContent).not.toMatch(/StableOnly|RemovedOnly/);
    expect(rendering.mock.calls.at(-1)![0].instructionContext).toBe(current.parseResult.context);
    expect(comparing.mock.results[0].value.subjects[0].routines[0].diff.kind).toBe('modified');
    expect(comparing).toHaveBeenCalledTimes(1);
  });
});

it('retains a declared-empty RLL edit body instead of borrowing another body', async () => {
  const previous = await authoredRevision('RLL');
  const current = await authoredRevision('RLL', body('RLL', 'Current', '') + body('RLL', 'PendingEdits', 'XIC(PendingOnly)OTE(PendingCoil);'));
  await inspectPair(previous, current, async container => {
    const select = editPicker(container), focused = focusedRoutine(container);
    expect(select.selectedOptions[0].textContent).toBe('Current — changed');
    expect(focused.querySelector('svg')).toBeNull();
    expect(focused.textContent).toContain('This edit body has no ladder rungs.');
    await chooseBody(select, 'PendingEdits');
    expect(focused.querySelector('svg')?.textContent).toContain('PendingOnly');
  });
});

it('retains Raw access for uncertain RLL edit bodies without rendering flattened rungs', async () => {
  const content = body('RLL', 'Current', 'XIC(FirstDuplicate)OTE(A);') + body('RLL', 'Current', 'XIC(SecondDuplicate)OTE(B);');
  const previous = await authoredRevision('RLL', content, 'Before'), current = await authoredRevision('RLL', content, 'After');
  await inspectPair(previous, current, async container => {
    const focused = focusedRoutine(container);
    expect(focused.querySelector('svg')).toBeNull();
    expect(focused.textContent).toContain('Routine body comparison is unavailable. Inspect the original files.');
    expect(container.querySelector('nav[aria-label="Focused original files"] button')?.textContent).toBe(routinePath);
  });
});

it('renders the selected ST body through shared highlighting without reopening or flattening variants', async () => {
  const previous = await authoredRevision('ST', body('ST', 'Current', 'CurrentOnly := 1;') + body('ST', 'PendingEdits', 'PendingOnly := 1;'));
  const current = await authoredRevision('ST', body('ST', 'Current', 'CurrentOnly := 2;') + body('ST', 'PendingEdits', 'PendingOnly := 2;'));
  await inspectPair(previous, current, async (container, { opening, comparing }) => {
    const select = editPicker(container), focused = focusedRoutine(container);
    expect(focused.querySelector('table[aria-label="Structured Text comparison"]')).not.toBeNull();
    expect(focused.textContent).toContain('CurrentOnly := 1;');
    expect(focused.textContent).toContain('CurrentOnly := 2;');
    expect(focused.textContent).not.toContain('PendingOnly');
    await chooseBody(select, 'PendingEdits');
    expect(focused.querySelector('svg')).toBeNull();
    expect(focused.textContent).toContain('PendingOnly := 1;');
    expect(focused.textContent).toContain('PendingOnly := 2;');
    expect(focused.textContent).not.toContain('CurrentOnly');
    expect(focused.querySelector('.st-number')?.textContent).toBe('1');
    expect(opening).toHaveBeenCalledTimes(2); expect(comparing).toHaveBeenCalledTimes(1);
  });
});

it.each(['added', 'removed'] as const)('renders %s ST variants from only the selected captured body', async kind => {
  const full = await authoredRevision('ST', body('ST', 'Current', 'CurrentOnly := 1;') + body('ST', 'PendingEdits', 'PendingOnly := 2;'));
  const absent = await authoredRevision('ST');
  await inspectPair(kind === 'added' ? absent : full, kind === 'added' ? full : absent, async (container, { opening, comparing }) => {
    const select = editPicker(container), focused = focusedRoutine(container);
    for (const [label, text] of [['Current', 'CurrentOnly := 1;'], ['PendingEdits', 'PendingOnly := 2;']]) {
      await chooseBody(select, label);
      const table = focused.querySelector('table[aria-label="Structured Text comparison"]');
      expect(table).not.toBeNull();
      expect([...table!.querySelectorAll('code')].map(code => code.textContent)).toEqual([text]);
      expect([...table!.querySelectorAll('tbody tr')].every(row => row.getAttribute('data-change') === kind)).toBe(true);
      expect(focused.querySelector('svg')).toBeNull();
    }
    expect(opening).toHaveBeenCalledTimes(2); expect(comparing).toHaveBeenCalledTimes(1);
  });
});

it('keeps captured empty ST variants distinct from absent bodies and neighboring content', async () => {
  const previous = await authoredRevision('ST');
  const current = await authoredRevision('ST', body('ST', 'Current', '') + body('ST', 'PendingEdits', 'PendingOnly := 2;'));
  await inspectPair(previous, current, async container => {
    const select = editPicker(container), focused = focusedRoutine(container);
    const table = () => focused.querySelector('table[aria-label="Structured Text comparison"]')!;
    expect(table()).not.toBeNull();
    expect(table().textContent).toContain('Not present');
    expect(table().textContent).toContain('Empty Structured Text');
    expect(table().querySelectorAll('code')).toHaveLength(0);
    await chooseBody(select, 'PendingEdits');
    expect(table().textContent).toContain('PendingOnly := 2;');
    await chooseBody(select, 'Current');
    expect(table().querySelectorAll('code')).toHaveLength(0);
    expect(table().textContent).not.toContain('PendingOnly');
  });
});

it('keeps uncertain ST body labels in Raw instead of rendering flattened text', async () => {
  const content = body('ST', 'Current', 'FirstOnly := 1;') + body('ST', 'Current', 'SecondOnly := 2;');
  const previous = await authoredRevision('ST', content, 'Before'), current = await authoredRevision('ST', content, 'After');
  await inspectPair(previous, current, async container => {
    const focused = focusedRoutine(container);
    expect(focused.querySelector('table[aria-label="Structured Text comparison"]')).toBeNull();
    expect(focused.textContent).toContain('Routine body comparison is unavailable. Inspect the original files.');
    expect(focused.textContent).not.toMatch(/FirstOnly|SecondOnly/);
    expect(container.querySelector('nav[aria-label="Focused original files"] button')?.textContent).toBe(routinePath);
  });
});
