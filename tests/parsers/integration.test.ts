import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parseController } from '../parse-controller';

const l5xPath = join(__dirname, '../../examples/ACDTestsWithAOI.L5X');
const l5xContent = readFileSync(l5xPath, 'utf-8');
const parsedExample = parseController(l5xContent);

if (!parsedExample.success || !parsedExample.data) {
  throw new Error(parsedExample.errors?.map((error) => error.message).join(', ') || 'Failed to parse example L5X');
}

const controller = parsedExample.data;

function createAOIController(parameterName: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="35.01" TargetName="ContextFixture" TargetType="Controller">
  <Controller Use="Target" Name="ContextFixture">
    <AddOnInstructionDefinitions>
      <AddOnInstructionDefinition Name="SharedAOI" Class="Standard" Revision="1.0">
        <Parameters>
          <Parameter Name="${parameterName}" TagType="Base" DataType="DINT" Usage="Input" Required="true" Visible="true" />
        </Parameters>
      </AddOnInstructionDefinition>
    </AddOnInstructionDefinitions>
    <Programs>
      <Program Name="MainProgram">
        <Routines>
          <Routine Name="MainRoutine" Type="RLL">
            <RLLContent><Rung Number="0" Type="N"><Text><![CDATA[SharedAOI(Instance,Value);]]></Text></Rung></RLLContent>
          </Routine>
        </Routines>
      </Program>
    </Programs>
  </Controller>
</RSLogix5000Content>`;
}

describe('Integration: Sanitized L5X Controller Export', () => {
  it('parses the sanitized controller export', () => {
    expect(controller.name).toBe('ACDTests');
    expect(controller.dataTypes.length).toBeGreaterThan(0);
    expect(controller.tags.length).toBeGreaterThan(0);
    expect(controller.programs.length).toBeGreaterThan(0);
  });

  it('parses ladder instructions across example routines', () => {
    const rllRoutines = controller.programs
      .flatMap((program) => program.routines)
      .filter((routine) => routine.type === 'RLL' && routine.rungs.length > 0);

    expect(rllRoutines.length).toBeGreaterThan(0);

    for (const routine of rllRoutines) {
      for (const rung of routine.rungs) {
        if (rung.raw.trim()) {
          expect(rung.instructions.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('reads tags and data types from the example controller', () => {
    expect(controller.tags.find(({ name }) => name === 'DINT')?.dataType).toBe('DINT');
    expect(controller.dataTypeCatalog?.some(({ name }) => name === 'UDT_Test')).toBe(true);
  });

  it('parses contact and coil instructions from the example controller', () => {
    const instructions = controller.programs
      .flatMap((program) => program.routines)
      .flatMap((routine) => routine.rungs)
      .flatMap((rung) => rung.instructions);

    expect(instructions.some((instruction) => instruction.mnemonic === 'XIC')).toBe(true);
    expect(instructions.some((instruction) => instruction.mnemonic === 'OTE')).toBe(true);
  });
});

describe('Integration: AOI definitions stay with their document', () => {
  it('binds each call to the AOI of its own document', () => {
    const calls = ['FirstControllerInput', 'SecondControllerInput'].map(name =>
      parseController(createAOIController(name)).data!.programs[0].routines[0].rungs[0]);
    expect(calls.map(rung => rung.instructions[0].binding?.operands.map(operand => operand.label))).toEqual([
      ['Instance', 'FirstControllerInput'], ['Instance', 'SecondControllerInput'],
    ]);
    for (const rung of calls) {
      expect(rung.instructions[0].category).toBe('aoi');
      expect(rung.elements[0]).toMatchObject({ mnemonic: 'SharedAOI', category: 'aoi' });
    }
  });
});
