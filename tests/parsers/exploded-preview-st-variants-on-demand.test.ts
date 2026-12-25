import { describe, expect, it } from 'vitest';
import { indexExplodedPreview, loadExplodedPreviewRoutine } from '../../src';

const root = 'RSLogix5000Content';
const program = `${root}/Programs/P`;
const aoi = `${root}/AddOnInstructionDefinitions/A`;
const descriptor = `${program}/Routines/Logic.xml`;
const options = 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n';

function preview(overrides: Record<string, string>) {
  const files = new Map(Object.entries({
    [`${root}/export-options.yaml`]: options,
    [`${root}/RSLogix5000Content.xml`]: '<RSLogix5000Content><Controller Name="Test"/></RSLogix5000Content>',
    [`${program}/P.xml`]: '<Program Name="P"><Tags><Tag Name="Count" DataType="DINT"/></Tags></Program>',
    ...overrides,
  }).map(([path, text]) => [path, new TextEncoder().encode(text)]));
  const reads: string[] = [];
  return {
    reads,
    source: {
      entries: Array.from(files, ([path, data]) => ({ path, sizeBytes: data.byteLength })),
      async readBytes(path: string, range: { offset: number; length: number }) {
        reads.push(path);
        return files.get(path)!.slice(range.offset, range.offset + range.length);
      },
    },
  };
}

describe('on-demand ST edit variants', () => {
  it.each([undefined, 'Pending', 'Original', ''])('restores exactly one %s sidecar and returns its exact Raw source', async variant => {
    const sidecar = `${program}/Routines/Logic${variant === undefined ? '' : '.' + variant}.st`;
    const text = variant === '' ? '' : '\uFEFF  Count := 1;\r\n\r\n';
    const { source, reads } = preview({
      [descriptor]: `<Routine Name="Logic" Type="ST"><STContent${variant === undefined ? '' : ` OnlineEditType="${variant}"`}/></Routine>`,
      [sidecar]: text,
    });
    const index = await indexExplodedPreview(source);
    expect(reads.some(path => path.endsWith('.st'))).toBe(false);
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, descriptor);
    expect(result.diagnostics).toEqual([]);
    expect(result.routine?.stContent).toEqual(variant === '' ? [{ number: 0, text: '' }] : [
      { number: 0, text: '  Count := 1;' }, { number: 1, text: '' }, { number: 2, text: '' },
    ]);
    expect(result.structuredText).toBe(text);
    expect(result.sourcePath).toBe(descriptor);
    expect(result.structuredTextPath).toBe(sidecar);
    expect(result.structuredTextSources).toEqual([{ path: sidecar, ...(variant === undefined ? {} : { onlineEditType: variant }) }]);
    expect(reads).toEqual([descriptor, sidecar]);
  });

  it.each([
    ['the only body', '<STContent/>', {}],
    ['one of two bodies', '<STContent OnlineEditType="Original"/><STContent OnlineEditType="Pending"/>', { [`${program}/Routines/Logic.Pending.st`]: 'Count := 1;' }],
  ])('reports a missing text file for %s instead of an empty routine', async (_label, body, files) => {
    const { source } = preview({ [descriptor]: `<Routine Name="Logic" Type="ST">${body}</Routine>`, ...files });
    const result = await loadExplodedPreviewRoutine(source, await indexExplodedPreview(source), descriptor);
    expect(result.routine).toBeUndefined();
    expect(result.diagnostics).toEqual([{ code: 'MISSING_PREVIEW_ST', path: descriptor,
      message: 'The Structured Text file of this routine is missing from the preview.' }]);
  });

  it('restores every semantic sidecar in descriptor body order within the selected owner', async () => {
    const physical = `${program}/Routines/Physical.xml`;
    const original = `${program}/Routines/Logic.Original.st`;
    const pending = `${program}/Routines/Logic.PendingEdits.st`;
    const aoiDescriptor = `${aoi}/Routines/Logic.xml`;
    const aoiSidecar = `${aoi}/Routines/Logic.st`;
    const { source, reads } = preview({
      [physical]: '<Routine Name="Logic" Type="ST"><STContent OnlineEditType="PendingEdits"/><STContent OnlineEditType="Original"/></Routine>',
      [original]: 'Count := 1;\r\n', [pending]: 'Count := 2;\n',
      [`${aoi}/A.xml`]: '<AddOnInstructionDefinition Name="A"><LocalTags><LocalTag Name="Count" DataType="BOOL"/></LocalTags></AddOnInstructionDefinition>',
      [aoiDescriptor]: '<Routine Name="Logic" Type="ST"><STContent/></Routine>', [aoiSidecar]: 'Count := TRUE;',
    });
    const index = await indexExplodedPreview(source);
    expect(index.diagnostics).toEqual([]);
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, physical);
    expect(result.diagnostics.map(issue => issue.message)).toEqual(['Routine Logic has online edits. These bodies are not shown: PendingEdits.']);
    expect(result.routine?.stContent).toEqual([{ number: 0, text: 'Count := 1;' }, { number: 1, text: '' }]);
    expect(result.routine?.editBodies).toEqual([
      { onlineEditType: 'PendingEdits', rungs: [], stContent: [{ number: 0, text: 'Count := 2;' }, { number: 1, text: '' }] },
      { onlineEditType: 'Original', rungs: [], stContent: result.routine?.stContent },
    ]);
    expect(result.structuredTextPath).toBeUndefined();
    expect(result.structuredText).toBeUndefined();
    expect(result.structuredTextSources).toEqual([
      { path: original, onlineEditType: 'Original' }, { path: pending, onlineEditType: 'PendingEdits' },
    ]);
    expect(reads).toEqual([physical, original, pending]);
    reads.length = 0;
    const other = await loadExplodedPreviewRoutine(source, index, aoiDescriptor);
    expect(other.diagnostics).toEqual([]);
    expect(other.structuredText).toBe('Count := TRUE;');
    expect(other.structuredTextSources).toEqual([{ path: aoiSidecar }]);
    expect(reads).toEqual([aoiDescriptor, aoiSidecar]);
  });

  it('keeps the absent edit variant distinct from a present-empty variant', async () => {
    const plain = `${program}/Routines/Logic.st`;
    const empty = `${program}/Routines/Logic..st`;
    const { source } = preview({
      [descriptor]: '<Routine Name="Logic" Type="ST"><STContent/><STContent OnlineEditType=""/></Routine>',
      [plain]: 'Count := 4;', [empty]: 'Count := 5;',
    });
    const index = await indexExplodedPreview(source);
    const result = await loadExplodedPreviewRoutine(source, index, descriptor);
    expect(result.diagnostics.map(issue => issue.code)).toEqual(['HIDDEN_PREVIEW_ONLINE_EDITS']);
    expect(result.routine?.stContent).toEqual([{ number: 0, text: 'Count := 4;' }]);
    expect(result.routine?.editBodies?.map(body => [body.onlineEditType, body.stContent?.[0].text])).toEqual([[undefined, 'Count := 4;'], ['', 'Count := 5;']]);
    expect(result.structuredTextSources).toEqual([{ path: empty, onlineEditType: '' }, { path: plain }]);
    expect(result.structuredTextPath).toBeUndefined();
  });

  it('keeps the same-stem variant fallback when the XML routine name differs', async () => {
    const physical = `${program}/Routines/Physical.xml`;
    const sidecar = `${program}/Routines/Physical.Pending.st`;
    const { source, reads } = preview({
      [physical]: '<Routine Name="Logic" Type="ST"><STContent OnlineEditType="Pending"/></Routine>',
      [sidecar]: 'Count := 6;',
    });
    const index = await indexExplodedPreview(source);
    expect(index.diagnostics).toEqual([]);
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, physical);
    expect(result.diagnostics).toEqual([]);
    expect(result.routine?.stContent).toEqual([{ number: 0, text: 'Count := 6;' }]);
    expect(result.structuredTextSources).toEqual([{ path: sidecar, onlineEditType: 'Pending' }]);
    expect(result.structuredTextPath).toBe(sidecar);
    expect(reads).toEqual([physical, sidecar]);
  });

  it('accepts a prior index with only the singular sidecar property', async () => {
    const sidecar = `${program}/Routines/Logic.Pending.st`;
    const { source } = preview({
      [descriptor]: '<Routine Name="Logic" Type="ST"><STContent OnlineEditType="Pending"/></Routine>',
      [sidecar]: 'Count := 1;',
    });
    const index = await indexExplodedPreview(source);
    const legacy = { ...index, programs: index.programs.map(owner => ({ ...owner,
      routines: owner.routines.map(({ structuredTextSources: _, ...routine }) => routine),
    })) };
    const result = await loadExplodedPreviewRoutine(source, legacy, descriptor);
    expect(result.diagnostics).toEqual([]);
    expect(result.structuredText).toBe('Count := 1;');
    expect(result.routine?.stContent).toEqual([{ number: 0, text: 'Count := 1;' }]);
  });
});
