import { describe, expect, it } from 'vitest';
import evidence from '../fixtures/rll/sdk-v34.json';
import { applyInstructionContextToController, finalizeController } from '../../src/parsers/aoi-registration';
import { parseRungSyntax } from '../../src/parsers/rung-parser';
import { diffControllers } from '../../src/diff';
import { createInstructionRegistry, type NormalizedController } from '../../src/types';
import type { RLLInstructionDefinition } from '../../src/rll';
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
    expect(result.context?.rll).toMatchObject({ softwareRevision: '34.01', processorType: '1756-L73' });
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
    finalizeController(controller);
    const branch = rung.elements[0];
    if (!('type' in branch)) throw new Error('Expected branch');
    const first = branch.branches[0][0];
    if ('type' in first) throw new Error('Expected instruction');
    expect(rung.instructions[0].binding).toBe(first.binding);
    expect(Object.isFrozen(first.binding)).toBe(true);
  });

  it('uses owner-local declared types without borrowing another program or controller tag', () => {
    const controller = normalized('Scoped(Instance);');
    controller.tags = [{ name: 'Instance', tagType: 'Base', dataType: 'REAL', scope: 'Controller' }];
    controller.programs[0].tags = [{ name: 'Instance', tagType: 'Base', dataType: 'DINT', scope: 'Program' }];
    const provenance = [{ kind: 'caller' as const, reference: 'scope-test' }];
    const definition: RLLInstructionDefinition = {
      id: 'scope-test', mnemonic: 'Scoped', displayName: 'Scoped', category: 'other', symbolType: 'box', provenance,
      signatures: ['DINT', 'REAL'].map(type => ({ kind: 'fixed', minimum: 1, maximum: 1,
        firstOperandTypes: [type], provenance,
        operands: [{ id: type, label: type, provenance }],
      })),
    };
    const context = { instructionRegistry: createInstructionRegistry({ customDefinitions: [definition] }) };
    applyInstructionContextToController(controller, context);
    expect(controller.programs[0].routines[0].rungs[0].instructions[0].binding?.operands[0].label).toBe('DINT');
    controller.programs[0].tags.push({ ...controller.programs[0].tags[0] });
    applyInstructionContextToController(controller, context);
    expect(controller.programs[0].routines[0].rungs[0].instructions[0].binding?.operands[0].label).toBeUndefined();
    controller.programs[0].tags = [];
    applyInstructionContextToController(controller, context);
    expect(controller.programs[0].routines[0].rungs[0].instructions[0].binding?.operands[0].label).toBe('REAL');
  });

  it('does not count catalog or category changes as logical changes', () => {
    const older = normalized('XIC(Start)OTE(Run);');
    const newer = normalized('XIC(Start)OTE(Run);');
    newer.vendorMetadata = { softwareRevision: '99.00' };
    finalizeController(older);
    finalizeController(newer);
    expect(older.programs[0].routines[0].rungs[0].instructions[0].binding?.status).toBe('resolved');
    expect(newer.programs[0].routines[0].rungs[0].instructions[0].binding?.status).toBe('unavailable');
    expect(diffControllers(older, newer).programs).toEqual([]);
  });
});
