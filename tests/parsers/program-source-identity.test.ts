import { expectNoTypedChanges } from '../diff/expect-records';
import { describe, expect, it } from 'vitest';
import { diffControllers } from '../../src/diff/diffControllers';
import { diffDocuments } from '../../src/diff/diffDocuments';
import { parseController } from '../parse-controller';

const program = (name: string | undefined, raw = 'NOP();') =>
  '<Program' + (name === undefined ? '' : ' Name="' + name + '"') + '><Tags><Tag Name="Local" DataType="DINT"/></Tags><Routines><Routine Name="Logic" Type="RLL"><RLLContent><Rung Number="0" Type="N"><Text>' + raw + '</Text></Rung></RLLContent></Routine></Routines></Program>';
const envelope = (version: string, programs: string) => '<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="' + version + '.00" TargetType="Controller" TargetName="C"><Controller Name="C"><Tags/><Programs>' + programs + '</Programs></Controller></RSLogix5000Content>';

describe('public program source identity', () => {
  it.each(['17', '33', '34', '35'])('does not manufacture a Program_0 identity for a missing v%s source name', version => {
    const older = { state: 'present' as const, source: envelope(version, program(undefined)) };
    const newer = { state: 'present' as const, source: envelope(version, program('Program_0', 'AFI();')) };
    const oldModel = parseController(older.source), newModel = parseController(newer.source);
    expect(oldModel.success).toBe(true); expect(newModel.success).toBe(true);
    expect(oldModel.data!.programs[0].name).toBe('');
    expect(oldModel.data!.programs[0].tags[0].programName).toBe('');
    expect(newModel.data!.programs[0].name).toBe('Program_0');
    for (const [oldInput, newInput] of [[older, newer], [newer, older]]) {
      const diff = diffDocuments(oldInput, newInput);
      expect(diff.typed!.programs).toEqual([]);

      expect(diff.typed!.correspondence).toMatchObject([{ collection: 'programs', reason: 'missing-key', oldItems: [{}], newItems: [{}] }]);
    }
  });

  it('keeps explicit program names and child ownership unchanged across reorder', () => {
    const first = parseController(envelope('35', program('Program_0') + program(' Actual ')));
    const second = parseController(envelope('35', program(' Actual ') + program('Program_0')));
    expect(first.success).toBe(true); expect(second.success).toBe(true);
    expect(first.data!.programs.map(value => value.name)).toEqual(['Program_0', 'Actual']);
    expect(first.data!.programs.map(value => value.tags[0].programName)).toEqual(['Program_0', 'Actual']);
    const diff = diffControllers(first.data!, second.data!);
    expect(diff.correspondence).toBeUndefined(); expectNoTypedChanges(diff);
  });
});
