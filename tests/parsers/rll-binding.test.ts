import { describe, expect, it } from 'vitest';
import evidence from '../fixtures/rll/sdk-v34.json';
import { bindControllerInstructions } from '../../src/parsers/bind-instructions';
import { parseRungSyntax } from '../../src/parsers/rung-parser';
import { diffControllers } from '../../src/diff';
import type { NormalizedController, NormalizedDataType } from '../../src/types';
import { parseController } from '../parse-controller';

function sdkSource(softwareRevision?: string): string {
  const sample = evidence.cases.find(item => item.establishes.includes('TON'))!;
  return `<RSLogix5000Content SchemaRevision="1.0" ${softwareRevision ? `SoftwareRevision="${softwareRevision}"` : ''} TargetType="Controller" TargetName="Fixture" ContainsContext="false">
    <Controller Use="Target" Name="Fixture" ProcessorType="1756-L73" MajorRev="34" MinorRev="11">
      <Tags><Tag Name="TestTimer" TagType="Base" DataType="TIMER" /></Tags>
      <Programs><Program Name="Main"><Routines><Routine Name="Logic" Type="RLL"><RLLContent>
        <Rung Number="0" Type="N"><Text><![CDATA[${sample.raw}]]></Text></Rung>
      </RLLContent></Routine></Routines></Program></Programs>
    </Controller>
  </RSLogix5000Content>`;
}

function normalized(raw: string): NormalizedController {
  const parsed = parseRungSyntax(raw);
  return {
    name: 'Fixture', dataTypes: [], tags: [], modules: [], aois: [], tasks: [], trends: [], quickWatchLists: [],
    programs: [{ name: 'Main', tags: [], localTags: [], parameters: [], routines: [{
      name: 'Logic', type: 'RLL', rungs: [{ number: 0, raw, ...parsed }],
    }] }],
    vendorMetadata: { softwareRevision: '34.01' }, processorType: '1756-L73',
  };
}

describe('document-scoped RLL bindings', () => {
  it('binds genuine SDK timer placeholders without changing their source', () => {
    const result = parseController(sdkSource('34.01'));
    expect(result.success).toBe(true);
    const rung = result.data!.programs[0].routines[0].rungs[0];
    const timer = rung.instructions.find(instruction => instruction.mnemonic === 'TON')!;
    expect(timer.operands).toEqual(['TestTimer', '?', '?']);
    expect(timer.binding?.operands[1]).toMatchObject({ raw: '?', memberReference: 'TestTimer.PRE' });
    expect(timer.binding?.operands[2]).toMatchObject({ raw: '?', memberReference: 'TestTimer.ACC' });
    expect(timer.sourceSpan && rung.raw.slice(timer.sourceSpan.start, timer.sourceSpan.end)).toBe(timer.source);
    expect(rung.diagnostics).toEqual([]);
  });

  it('does not substitute firmware for absent or unsupported software metadata', () => {
    for (const revision of [undefined, '35.01', '99.00']) {
      const result = parseController(sdkSource(revision));
      expect(result.success).toBe(true);
      const rung = result.data!.programs[0].routines[0].rungs[0];
      expect(rung.diagnostics).toEqual([]);
      expect(rung.instructions.every(instruction => instruction.binding?.status === 'unavailable')).toBe(true);
      for (const { binding } of rung.instructions) binding!.presentation.rows.forEach((row, index) => {
        expect(row.label).toBe(`Param ${index + 1}`);
        expect(row.memberReference).toBeUndefined();
      });
    }
  });

  it('uses the same immutable binding in flat and branch representations', () => {
    const controller = normalized('[XIC(First),XIC(Second)]OTE(Output);');
    const rung = controller.programs[0].routines[0].rungs[0];
    // Third-party normalizers may clone the flat representation.
    rung.instructions = rung.instructions.map(instruction => ({ ...instruction }));
    bindControllerInstructions(controller);
    const branch = rung.elements[0];
    if (!('type' in branch)) throw new Error('Expected branch');
    const first = branch.branches[0][0];
    if ('type' in first) throw new Error('Expected instruction');
    expect(rung.instructions[0].binding).toBe(first.binding);
    expect(Object.isFrozen(first.binding)).toBe(true);
  });

  it('uses owner-local declared types without borrowing another program or controller tag', () => {
    const controller = normalized('MOV(Value,Dest);');
    const sourceTypes = () => {
      bindControllerInstructions(controller);
      return controller.programs[0].routines[0].rungs[0].instructions[0].binding?.operands[0].types;
    };
    controller.tags = [{ name: 'Value', tagType: 'Base', dataType: 'STRING', scope: 'Controller' }];
    controller.programs[0].tags = [{ name: 'Value', tagType: 'Base', dataType: 'DINT', scope: 'Program' }];
    expect(sourceTypes()).toContain('DINT');
    controller.programs[0].tags.push({ ...controller.programs[0].tags[0] });
    expect(sourceTypes()).toBeUndefined();
    controller.programs[0].tags = [];
    expect(sourceTypes()).toEqual(['String type']);
  });

  it('follows an alias to a member of a data type, but not to a name that several types share', () => {
    const controller = normalized('MOV(Alias.Level,Dest);');
    const sourceTypes = () => {
      bindControllerInstructions(controller);
      return controller.programs[0].routines[0].rungs[0].instructions[0].binding?.operands[0].types;
    };
    const tank: NormalizedDataType = { name: 'Tank', family: 'NoFamily', class: 'User', members: [{ name: 'Level', dataType: 'STRING', dimension: 0 }] };
    controller.dataTypeCatalog = [tank];
    controller.tags = [{ name: 'Tank1', tagType: 'Base', dataType: 'Tank', scope: 'Controller' }];
    controller.programs[0].tags = [{ name: 'Alias', tagType: 'Alias', dataType: '', aliasFor: 'Tank1', scope: 'Program' }];
    expect(sourceTypes()).toEqual(['String type']);
    controller.dataTypeCatalog.push({ ...tank });
    expect(sourceTypes()).not.toEqual(['String type']);
  });

  it('does not count catalog or category changes as logical changes', () => {
    const older = normalized('XIC(Start)OTE(Run);');
    const newer = normalized('XIC(Start)OTE(Run);');
    newer.vendorMetadata = { softwareRevision: '99.00' };
    bindControllerInstructions(older);
    bindControllerInstructions(newer);
    expect(older.programs[0].routines[0].rungs[0].instructions[0].binding?.status).toBe('resolved');
    expect(newer.programs[0].routines[0].rungs[0].instructions[0].binding?.status).toBe('unavailable');
    expect(diffControllers(older, newer).programs).toEqual([]);
  });
});
