import { describe, expect, it } from 'vitest';
import { parseString } from '../../src';
import { diffControllers } from '../../src/diff/diffControllers';
import { diffDocuments } from '../../src/diff/diffDocuments';

const program = (name: string | undefined, raw = 'NOP();') =>
  '<Program' + (name === undefined ? '' : ' Name="' + name + '"') + '><Tags><Tag Name="Local" DataType="DINT"/></Tags><Routines><Routine Name="Logic" Type="RLL"><RLLContent><Rung Number="0" Type="N"><Text>' + raw + '</Text></Rung></RLLContent></Routine></Routines></Program>';
const envelope = (version: string, programs: string) => '<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="' + version + '.00" TargetType="Controller" TargetName="C"><Controller Name="C"><Tags/><Programs>' + programs + '</Programs></Controller></RSLogix5000Content>';

describe('public program source identity', () => {
  it.each(['17', '33', '34', '35'])('does not manufacture a Program_0 identity for a missing v%s source name', version => {
    const older = { state: 'present' as const, source: envelope(version, program(undefined)) };
    const newer = { state: 'present' as const, source: envelope(version, program('Program_0', 'AFI();')) };
    const oldModel = parseString(older.source, 'l5x'), newModel = parseString(newer.source, 'l5x');
    expect(oldModel.success).toBe(true); expect(newModel.success).toBe(true);
    expect(oldModel.data!.programs[0].name).toBe('');
    expect(oldModel.data!.programs[0].tags[0].programName).toBe('');
    expect(newModel.data!.programs[0].name).toBe('Program_0');
    for (const [oldInput, newInput] of [[older, newer], [newer, older]]) {
      const diff = diffDocuments(oldInput, newInput);
      expect(diff.typed!.programs).toEqual([]);
      expect(diff.typed!.summary.programs).toEqual({ added: 0, removed: 0, modified: 0 });
      expect(diff.typed!.correspondence).toMatchObject([{ collection: 'programs', reason: 'missing-key', oldItems: [{}], newItems: [{}] }]);
    }
  });

  it('keeps explicit program names and child ownership unchanged across reorder', () => {
    const first = parseString(envelope('35', program('Program_0') + program(' Actual ')), 'l5x');
    const second = parseString(envelope('35', program(' Actual ') + program('Program_0')), 'l5x');
    expect(first.success).toBe(true); expect(second.success).toBe(true);
    expect(first.data!.programs.map(value => value.name)).toEqual(['Program_0', 'Actual']);
    expect(first.data!.programs.map(value => value.tags[0].programName)).toEqual(['Program_0', 'Actual']);
    const diff = diffControllers(first.data!, second.data!);
    expect(diff.correspondence).toBeUndefined(); expect(diff.summary.totalChanges).toBe(0);
  });

  it('preserves missing JSON program identity instead of matching a real authored Program_0', () => {
    const source = (name: string | undefined, raw: string) => JSON.stringify({
      serial_number: 'controlled', comm_path: 'C', created_date: '2024-01-01T00:00:00Z', modified_date: '2024-01-01T00:00:00Z',
      data_types: [], tags: [], aois: [], map_devices: [],
      programs: [{ ...(name === undefined ? {} : { name }), tags: [{ name: 'Local', tag_type: 'Base', data_type: 'DINT', radix: 'Decimal', external_access: 'Read/Write' }],
        routines: [{ name: 'Logic', type: 'RLL', rungs: [raw] }] }],
    });
    const older = parseString(source(undefined, 'NOP();'), 'json'), newer = parseString(source('Program_0', 'AFI();'), 'json');
    expect(older.success).toBe(true); expect(newer.success).toBe(true);
    expect(older.data!.programs[0].name).toBe('');
    expect(older.data!.programs[0].tags[0].programName).toBe('');
    expect(newer.data!.programs[0].name).toBe('Program_0');
    const diff = diffControllers(older.data!, newer.data!);
    expect(diff.programs).toEqual([]);
    expect(diff.correspondence).toEqual([{ collection: 'programs', reason: 'missing-key',
      oldItems: [older.data!.programs[0]], newItems: [newer.data!.programs[0]] }]);
  });
});
