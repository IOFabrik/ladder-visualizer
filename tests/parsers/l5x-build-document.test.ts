import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { parseDocumentString, type ParseResult } from '../../src/parsers';
import { readXml } from '../../src/parsers/l5x/read-xml';
import type { PlcDocument } from '../../src/types';
import { parseController } from '../parse-controller';

const fixture = (name: string) => readFileSync(join(__dirname, '../fixtures/l5x', `${name}.L5X`), 'utf8');
const paired = (side: string) => readFileSync(join(__dirname, '../fixtures/exploded-preview/day-of-week', `${side}.L5X`), 'utf8');
const comparable = (result: ParseResult<PlcDocument>) => ({
  success: result.success, status: result.status, data: result.data, warnings: result.warnings, errors: result.errors,
});
const scoped = (aoi = 'FixtureAOI', parameter = 'Input') => `
<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="34.01" TargetName="C" TargetType="Controller" ContainsContext="false">
  <Controller Name="C" ProcessorType="1756-L73">
    <Tags><Tag Name="ScopedTimer" TagType="Base" DataType="REAL" /></Tags>
    <AddOnInstructionDefinitions><AddOnInstructionDefinition Name="${aoi}" Class="Standard">
      <Parameters><Parameter Name="${parameter}" TagType="Base" DataType="DINT" Usage="Input" Required="true" Visible="true" /></Parameters>
      <LocalTags /><Routines><Routine Name="Logic" Type="RLL"><RLLContent /></Routine></Routines>
    </AddOnInstructionDefinition></AddOnInstructionDefinitions>
    <Programs><Program Name="P"><Tags>
      <Tag Name="ScopedTimer" TagType="Base" DataType="TIMER" /><Tag Name="Instance" TagType="Base" DataType="${aoi}" />
    </Tags><Routines><Routine Name="Main" Type="RLL"><RLLContent>
      <Rung Number="0" Type="N"><Text><![CDATA[TON(ScopedTimer,?,?);]]></Text></Rung>
      <Rung Number="1" Type="N"><Text><![CDATA[${aoi}(Instance,ScopedTimer.PRE);]]></Text></Rung>
    </RLLContent></Routine></Routines></Program></Programs>
  </Controller>
</RSLogix5000Content>`;

describe('captured public document construction behavior', () => {
  it('keeps synchronous controller parsing compatible and binds the final owner scope', () => {
    const result = parseController(scoped());
    expect(result).not.toBeInstanceOf(Promise);
    expect(result.success).toBe(true);
    expect(result.data?.programs[0].routines[0].rungs[0].instructions[0].binding?.operands[1])
      .toMatchObject({ raw: '?', memberReference: 'ScopedTimer.PRE' });
    expect(result.context?.instructionRegistry.getParameterLabels('FixtureAOI')).toEqual(['Instance', 'Input']);
    expect(parseController(scoped()).data).toEqual(result.data);
  });

  it('preserves a protected target as opaque rather than fabricating decoded resources', () => {
    const result = parseDocumentString(fixture('encoded-aoi-v35'), 'l5x');
    expect(result.success).toBe(true);
    expect(result.status).toBe('partial');
    expect(result.data?.encodedData).toHaveLength(1);
    expect(result.data?.targetIds).toEqual([result.data?.encodedData[0].sourcePath]);
    expect(result.data?.resources.some(resource => resource.kind === 'aoi')).toBe(false);
  });
});

describe('shared L5X document builder', () => {
  it.each(['previous', 'current'])('matches every normalized and source field of the %s paired reference', async side => {
    const { buildDocument } = await import('../../src/parsers/l5x/build-document');
    const source = paired(side);
    const decoded = readXml(source);
    expect(decoded.success).toBe(true);
    const result = buildDocument(decoded.data!);
    expect(comparable(result)).toEqual(comparable(parseDocumentString(source, 'l5x')));
    expect(result.data?.sourceElements).toBe(decoded.data?.sourceElements);
    expect(result.data?.encodedData).toBe(decoded.data?.encodedData);
    expect(result.context?.rll).toMatchObject({ softwareRevision: '34.01', processorType: '1756-L73' });
  });

  it('finalizes scoped operands and AOI interfaces without leaking between controllers', async () => {
    const { buildDocument } = await import('../../src/parsers/l5x/build-document');
    const first = buildDocument(readXml(scoped()).data!);
    const controller = first.data!.resources.find(resource => resource.kind === 'controller')!;
    if (controller.kind !== 'controller') throw new Error('Missing controller');
    const rungs = controller.data.programs[0].routines[0].rungs;
    expect(rungs[0].instructions[0].binding?.operands[1]).toMatchObject({ memberReference: 'ScopedTimer.PRE' });
    expect(rungs[1].instructions[0].category).toBe('aoi');
    expect(first.context?.instructionRegistry.getParameterLabels('FixtureAOI')).toEqual(['Instance', 'Input']);
    const second = buildDocument(readXml(scoped('OtherAOI', 'OtherInput')).data!);
    expect(second.success).toBe(true);
    expect(second.context?.instructionRegistry.getParameterLabels('OtherAOI')).toEqual(['Instance', 'OtherInput']);
    expect(second.context?.instructionRegistry.has('FixtureAOI')).toBe(false);
    expect(first.context?.instructionRegistry.has('OtherAOI')).toBe(false);
    expect(first.context?.instructionRegistry.getParameterLabels('FixtureAOI')).toEqual(['Instance', 'Input']);
    expect(first.context?.instructionRegistry).not.toBe(second.context?.instructionRegistry);
    expect(rungs[0].instructions[0].binding?.operands[1]).toMatchObject({ memberReference: 'ScopedTimer.PRE' });
  });

  it.each(['encoded-aoi-v35', 'protected-routine-v35', 'sfc-raw-v35'])('preserves %s source evidence and coverage', async name => {
    const { buildDocument } = await import('../../src/parsers/l5x/build-document');
    const source = '\uFEFF' + fixture(name).replaceAll('\n', '\r\n');
    const result = buildDocument(readXml(source).data!);
    expect(comparable(result)).toEqual(comparable(parseDocumentString(source, 'l5x')));
    expect(result.status).toBe('partial');
    for (const resource of result.data!.resources) {
      if (resource.kind !== 'routine' || !resource.data.rawSource) continue;
      const raw = resource.data.rawSource;
      expect(source.slice(raw.startOffset, raw.endOffset)).toBe(raw.text);
    }
    if (name === 'sfc-raw-v35') expect(result.data?.resources.some(resource => resource.kind === 'routine'
      && resource.data.rawSource?.text.includes('\r\n'))).toBe(true);
  });

  it('distinguishes an empty supported RLL body from an omitted body in source accounting', async () => {
    const { buildDocument } = await import('../../src/parsers/l5x/build-document');
    const source = paired('previous');
    const body = /<RLLContent>[\s\S]*?<\/RLLContent>/;
    const empty = buildDocument(readXml(source.replace(body, '<RLLContent />')).data!);
    const omitted = buildDocument(readXml(source.replace(body, '')).data!);
    expect(empty.success).toBe(true);
    expect(omitted.success).toBe(true);
    expect(empty.data?.sourceElements?.some(element => element.name === 'RLLContent')).toBe(true);
    expect(omitted.data?.sourceElements?.some(element => element.name === 'RLLContent')).toBe(false);
    expect(comparable(empty)).toEqual(comparable(parseDocumentString(source.replace(body, '<RLLContent />'), 'l5x')));
    expect(comparable(omitted)).toEqual(comparable(parseDocumentString(source.replace(body, ''), 'l5x')));
  });

  it('gives no document when the deadline passes while it is built', async () => {
    const { buildDocument } = await import('../../src/parsers/l5x/build-document');
    const decoded = readXml(scoped()).data!;
    const now = vi.spyOn(performance, 'now').mockReturnValueOnce(0).mockReturnValue(100);
    const result = buildDocument(decoded, { deadlineMs: 50 });
    now.mockRestore();
    expect(result).toMatchObject({ success: false, errors: [{ code: 'PARSE_TIMEOUT' }] });
    expect(result.data).toBeUndefined();
  });

  it('shares full-document and FBD validation without requiring normalization', async () => {
    const { buildDocument, validateDocumentXml } = await import('../../src/parsers/l5x/build-document');
    const fragment = readXml('<Routine Name="Logic" Type="RLL" />').data!;
    expect(buildDocument(fragment)).toMatchObject({ success: false, errors: [{ code: 'MISSING_REQUIRED_FIELD' }] });
    expect(validateDocumentXml(fragment.xml)).toMatchObject({ success: false, errors: [{ code: 'MISSING_REQUIRED_FIELD' }] });
    const invalidFBD = scoped().replace('<RLLContent />', '<FBDContent OnlineEditType="PendingEdits" />');
    expect(validateDocumentXml(readXml(invalidFBD).data!.xml)).toMatchObject({ success: false,
      errors: [{ code: 'UNSUPPORTED_FBD_ONLINE_EDIT' }] });
    expect(buildDocument(readXml(invalidFBD).data!)).toMatchObject({ success: false,
      errors: [{ code: 'UNSUPPORTED_FBD_ONLINE_EDIT' }] });
  });
});
