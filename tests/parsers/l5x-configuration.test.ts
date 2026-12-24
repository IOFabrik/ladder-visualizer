import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseDocumentString } from '../../src/parsers';
import { diffAttributes, diffControllers } from '../../src/diff';
import type { NormalizedConfigurationTagValue } from '../../src/types';
import { parseController } from '../parse-controller';

const fixture = readFileSync(join(__dirname, '../fixtures/l5x/configuration/motion-message-v34.L5X'), 'utf8');
const envelope = (body: string) => `<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="34.01" TargetType="Controller" TargetName="Test"><Controller Name="Test">${body}</Controller></RSLogix5000Content>`;
const tag = (data: string) => `<Tags><Tag Name="Axis" TagType="Base" DataType="AXIS_VIRTUAL">${data}</Tag></Tags>`;
const configuration = (source: string) => parseController(source).data!.tags[0].data![0].values[0] as NormalizedConfigurationTagValue;

describe('exported motion and message configuration', () => {
  it('retains all attributes from the v34 export-derived fixture through the public API', () => {
    const result = parseController(fixture);
    expect(result).toMatchObject({ success: true, status: 'complete' });
    const tags = result.data!.tags;
    expect(tags.map(t => [t.name, Object.keys((t.data![0].values[0] as NormalizedConfigurationTagValue).attributes).length]))
      .toEqual([['Rx', 24], ['MotionGroup', 6], ['axis_x', 84], ['Axis_S5_N1', 126],
        ['SCARA_Indep_J1J2J3J6', 54], ['CS_XYZRxRyRz', 54], ['Robot', 6], ['CF_Present_Message', 13]]);
    expect(tags[0].data).toMatchObject([{ format: 'Axis', values: [{ kind: 'configuration', elementName: 'AxisParameters',
      attributes: { ConversionConstant: '8000.0', HomePosition: '16.0', AxisUpdateSchedule: 'Base' } }] }]);
    expect(tags[1].data![0].values[0]).toMatchObject({ attributes: { CoarseUpdatePeriod: '3000', Alternate2UpdateMultiplier: '1' } });
    expect(tags[2].data![0].values[0]).toMatchObject({ attributes: { MotionModule: '<NA>', VelocityScaling: '1.1999999' } });
    expect(tags[3].data![0].values[0]).toMatchObject({ attributes: { DriveModelTimeConstant: '1.00390625e-003' } });
    expect(tags[4].data![0].values[0]).toMatchObject({ attributes: { Dimension: '4', Axes: 'J1 J2 J3 J6' } });
    expect(tags[5].data![0].values[0]).toMatchObject({ attributes: { Dimension: '6', Axes: 'X Y Z Rx Ry Rz' } });
    expect(tags[7].data![0].values[0]).toMatchObject({ elementName: 'MessageParameters', attributes: { ServiceCode: '16#0003', ConnectionPath: '1, 2' } });
  });

  it('keeps unknown attributes, precision, whitespace, empty strings and XML-decoded text', () => {
    const source = envelope(tag('<Data Format="Axis"><AxisParameters FutureField="9007199254740993" Leading="0001" Empty="" Whitespace="  A  B  " Text="&lt;NA&gt; &amp; &quot;x&quot;" __proto__="vendor" /></Data>'));
    expect(parseController(source).status).toBe('complete');
    expect(configuration(source).attributes).toEqual({ FutureField: '9007199254740993', Leading: '0001', Empty: '',
      Whitespace: '  A  B  ', Text: '<NA> & "x"', ['__proto__']: 'vendor' });
    expect(Object.getPrototypeOf(configuration(source).attributes)).toBe(Object.prototype);
  });

  it('uses the shared normalizer for program tags and every applicable DefaultData owner', () => {
    const data = '<DefaultData Format="Message"><MessageParameters Future="00" /></DefaultData>';
    const source = envelope(`<Programs><Program Name="P"><Tags><Tag Name="T" TagType="Base" DataType="MESSAGE">${data.replaceAll('DefaultData', 'Data')}</Tag></Tags>
      <Parameters><Parameter Name="P" TagType="Base" DataType="MESSAGE" Usage="Input">${data}</Parameter></Parameters>
      <LocalTags><LocalTag Name="L" DataType="MESSAGE">${data}</LocalTag></LocalTags></Program></Programs>
      <AddOnInstructionDefinitions><AddOnInstructionDefinition Name="A" Revision="1.0"><Parameters><Parameter Name="P" TagType="Base" DataType="MESSAGE" Usage="Input">${data}</Parameter></Parameters><LocalTags><LocalTag Name="L" DataType="MESSAGE">${data}</LocalTag></LocalTags></AddOnInstructionDefinition></AddOnInstructionDefinitions>`);
    const result = parseController(source);
    expect(result).toMatchObject({ success: true, status: 'complete' });
    const c = result.data!;
    const expected = [{ format: 'Message', values: [{ kind: 'configuration', elementName: 'MessageParameters', attributes: { Future: '00' } }] }];
    expect(c.programs[0].tags[0].data).toEqual(expected);
    expect(c.programs[0].parameters[0].defaultData).toEqual(expected[0]);
    expect(c.programs[0].localTags[0].defaultData).toEqual(expected);
    expect(c.aois[0].parameters[0].defaultData).toEqual(expected);
    expect(c.aois[0].localTags[0].defaultData).toEqual(expected);
    const nested = parseController(source.replaceAll('<MessageParameters Future="00" />',
      '<MessageParameters Future="00"><Unmodeled /></MessageParameters>'));
    expect(nested.status).toBe('partial');
    expect(nested.warnings?.filter(warning => warning.location?.path?.endsWith('/MessageParameters[1]/Unmodeled[1]'))
      .map(warning => warning.code).sort()).toEqual([
      'UNSUPPORTED_L5X_AOI_DEFAULT_DATA', 'UNSUPPORTED_L5X_AOI_DEFAULT_DATA',
      'UNSUPPORTED_L5X_PROGRAM_LOCAL_TAG_DATA', 'UNSUPPORTED_L5X_PROGRAM_PARAMETER_DATA', 'UNSUPPORTED_L5X_TAG_ENCODING',
    ]);
  });

  it.each([
    ['<AxisParameters Known="1"><Future Child="2" /></AxisParameters>', '/AxisParameters[1]/Future[1]'],
    ['<AxisParameters Known="1">opaque</AxisParameters>', '/AxisParameters[1]/#text[1]'],
    ['<MessageParameters Known="1" />', '/AxisParameters[1]'],
    ['', '/AxisParameters[1]'],
  ])('reports unsupported or missing content instead of silently claiming complete: %s', (body, path) => {
    const source = envelope(tag(`<Data Format="Axis">${body}</Data>`));
    const result = parseDocumentString(source, 'l5x');
    expect(result).toMatchObject({ success: true, status: 'partial' });
    expect(result.warnings).toContainEqual(expect.objectContaining({ code: 'UNSUPPORTED_L5X_TAG_ENCODING',
      location: { path: `/RSLogix5000Content/Controller[1]/Tags[1]/Tag[1]/Data[1]${path}` } }));
    expect(result.data!.fragments.some(fragment => fragment.reason === 'source-representation'
      && JSON.stringify(fragment.value).includes('Axis'))).toBe(true);
    if (body.includes('<Future')) {
      expect(result.data!.fragments).toContainEqual(expect.objectContaining({
        reason: 'source-representation', value: expect.objectContaining({ AxisParameters: {
          '@_Known': '1', Future: { '@_Child': '2' },
        } }),
      }));
    }
  });

  it('keeps empty and repeated configuration records separate', () => {
    const result = parseController(envelope(tag('<Data Format="Axis"><AxisParameters /><AxisParameters A="2" /></Data>')));
    expect(result).toMatchObject({ success: true, status: 'complete' });
    expect(result.data!.tags[0].data![0].values).toEqual([
      { kind: 'configuration', elementName: 'AxisParameters', attributes: {} },
      { kind: 'configuration', elementName: 'AxisParameters', attributes: { A: '2' } },
    ]);
  });

  it('reports exact exported changes through controller and attribute comparisons', () => {
    const before = parseController(fixture).data!;
    const after = parseController(fixture.replace('HomePosition="16.0"', 'HomePosition="16"')).data!;
    expect(diffControllers(before, after).tags).toMatchObject([{ name: 'Rx', kind: 'modified', propertyChanges: [{ property: 'data' }] }]);
    expect(diffAttributes(
      { Same: '0', Precision: '16.0', Removed: '', List: 'A B' },
      { Same: '0', Precision: '16', Added: '', List: 'B A' }
    )).toEqual([
      { name: 'Added', kind: 'added', oldValue: undefined, newValue: '' },
      { name: 'List', kind: 'modified', oldValue: 'A B', newValue: 'B A' },
      { name: 'Precision', kind: 'modified', oldValue: '16.0', newValue: '16' },
      { name: 'Removed', kind: 'removed', oldValue: '', newValue: undefined },
      { name: 'Same', kind: 'unchanged', oldValue: '0', newValue: '0' },
    ]);
    expect(diffControllers(before, parseController(fixture.replace('HomeMode="Active" HomeDirection="Bi-directional Forward"',
      'HomeDirection="Bi-directional Forward" HomeMode="Active"')).data!).tags).toEqual([]);
  });
});
