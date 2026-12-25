import { describe, it, expect } from 'vitest';
import { parseDocumentString } from '../../src/parsers';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parseController } from '../parse-controller';

const exampleL5XPath = join(__dirname, '../../examples/ACDTestsWithAOI.L5X');
const exampleL5XContent = readFileSync(exampleL5XPath, 'utf-8');
const fixtureDirectory = join(__dirname, '../fixtures/l5x');

describe('L5X parsing', () => {
  describe('parse', () => {
    it.each([
      ['33', 'FixtureAOIV33', 3, 'State := In;'],
      ['34', 'FixtureAOIV34', 4, 'State := NOT In;'],
      ['35', 'FixtureAOI', 5, 'Out := In;'],
    ] as const)(
      'preserves program-owned and AOI-owned Structured Text for v%s',
      (version, aoiName, aoiLineNumber, aoiText) => {
        const project = parseController(
          readFileSync(join(fixtureDirectory, `full-project-v${version}.L5X`), 'utf-8')
        );
        const aoiExport = parseController(
          readFileSync(join(fixtureDirectory, `aoi-v${version}.L5X`), 'utf-8')
        );

        expect(project.data?.programs[0].routines.find(({ type }) => type === 'ST')).toMatchObject({
          name: 'Structured',
          stContent: [
            { number: 0, text: 'ProgramState := ProgramState + 1;' },
            { number: 1, text: 'Output := ProgramInput;' },
          ],
        });
        expect(aoiExport.data?.aois[0]).toMatchObject({
          name: aoiName,
          routines: expect.arrayContaining([
            expect.objectContaining({
              name: 'Structured',
              type: 'ST',
              stContent: [{ number: aoiLineNumber, text: aoiText }],
            }),
          ]),
        });
      }
    );

    it('normalizes an STContent body without lines as an empty AOI routine', () => {
      const source = readFileSync(join(fixtureDirectory, 'aoi-v35.L5X'), 'utf-8');
      const result = parseController(source);

      expect(result.success).toBe(true);
      expect(result.data?.aois[0].routines.find(({ name }) => name === 'EmptyStructured'))
        .toMatchObject({ type: 'ST', stContent: [] });
    });

    it.each(['33', '34', '35'] as const)(
      'retains hierarchy attributes without rejecting an omitted parent in a standalone v%s program export',
      (version) => {
        const source = readFileSync(join(fixtureDirectory, `program-rll-v${version}.L5X`), 'utf-8');
        const result = parseController(source);

        expect(result.status).toBe('complete');
        expect(result.data?.programs[0]).toMatchObject({
          uid: `${version}01`,
          parentUid: `${version}00`,
          useAsFolder: false,
        });
        expect(result.warnings).not.toContainEqual(expect.objectContaining({
          code: 'MISSING_PROGRAM_PARENT',
        }));
      }
    );

    it.each([
      ['33', 33, 0, 'Idle'],
      ['34', 34, 1, 'Aborted'],
      ['35', 35, 2, 'Stopped'],
    ] as const)(
      'retains deterministic program hierarchy and EquipmentPhase metadata for v%s',
      (version, equipmentId, initialStepIndex, initialState) => {
        const source = readFileSync(
          join(fixtureDirectory, `program-hierarchy-v${version}.L5X`),
          'utf-8'
        );
        const result = parseController(source);

        expect(result.success).toBe(true);
        expect(result.status).toBe('complete');
        expect(result.data?.programs.map((program) => ({
          name: program.name,
          uid: program.uid,
          parentUid: program.parentUid,
          useAsFolder: program.useAsFolder,
        }))).toEqual([
          { name: 'Area', uid: '100', parentUid: undefined, useAsFolder: true },
          { name: 'DirectChild', uid: '101', parentUid: '100', useAsFolder: false },
          { name: 'Cell', uid: '102', parentUid: '100', useAsFolder: true },
          { name: 'FillPhase', uid: '103', parentUid: '102', useAsFolder: false },
          { name: 'Independent', uid: undefined, parentUid: undefined, useAsFolder: undefined },
        ]);
        expect(result.data?.programs[3]).toMatchObject({
          programType: 'EquipmentPhase',
          equipmentId,
          recipePhaseNames: 'Fill,Mix',
          initialStepIndex,
          initialState,
        });
      }
    );

    it('returns stable diagnostics and a partial result for invalid program hierarchy', () => {
      const source = readFileSync(
        join(fixtureDirectory, 'program-hierarchy-invalid-v35.L5X'),
        'utf-8'
      );
      const result = parseController(source);

      expect(result.success).toBe(true);
      expect(result.status).toBe('partial');
      expect(result.data?.programs.map(({ name, uid, parentUid }) => ({ name, uid, parentUid })))
        .toEqual([
          { name: 'DuplicateA', uid: '10', parentUid: undefined },
          { name: 'DuplicateB', uid: '10', parentUid: undefined },
          { name: 'MissingParent', uid: '11', parentUid: '999' },
          { name: 'CycleA', uid: '20', parentUid: '21' },
          { name: 'CycleB', uid: '21', parentUid: '20' },
          { name: 'FlatParent', uid: '30', parentUid: undefined },
          { name: 'ContradictoryChild', uid: '31', parentUid: '30' },
        ]);
      expect(result.warnings
        ?.filter((warning) => warning.code?.includes('PROGRAM'))
        .map(({ code, location }) => [code, location?.path])).toEqual([
          ['DUPLICATE_PROGRAM_UID', '/RSLogix5000Content/Controller[1]/Programs[1]/Program[2]/@UId'],
          ['MISSING_PROGRAM_PARENT', '/RSLogix5000Content/Controller[1]/Programs[1]/Program[3]/@ParentUId'],
          ['CYCLIC_PROGRAM_HIERARCHY', '/RSLogix5000Content/Controller[1]/Programs[1]/Program[4]/@ParentUId'],
          ['CONTRADICTORY_PROGRAM_HIERARCHY', '/RSLogix5000Content/Controller[1]/Programs[1]/Program[7]/@ParentUId'],
        ]);
    });

    it('preserves SFC-based equipment sequencing with an explicit source-path diagnostic', () => {
      const source = readFileSync(
        join(fixtureDirectory, 'equipment-phase-sequence-v35.L5X'),
        'utf-8'
      );
      const result = parseDocumentString(source, 'l5x');
      const sequencePath = '/RSLogix5000Content/Controller[1]/Programs[1]/Program[1]/Routines[1]/Routine[1]/SFCContent[1]';

      expect(result.success).toBe(true);
      expect(result.status).toBe('partial');
      expect(result.warnings).toContainEqual(expect.objectContaining({
        code: 'UNSUPPORTED_L5X_EQUIPMENT_SEQUENCE',
        location: { path: sequencePath },
      }));
      expect(result.data?.fragments).toContainEqual(expect.objectContaining({
        path: sequencePath,
        reason: 'unmodeled',
      }));
      const programs = result.data?.resources
        .filter((resource) => resource.kind === 'program')
        .map((resource) => resource.kind === 'program' ? resource.data : undefined);
      expect(programs?.[1]).toMatchObject({
        name: 'FillPhase',
        uid: '201',
        parentUid: '200',
        programType: 'EquipmentPhase',
        equipmentId: 7,
        recipePhaseNames: 'FillPhase',
      });
    });

    it.each([
      ['33', 1],
      ['34', 2],
      ['35', 5],
    ])('normalizes program parameters and state for v%s', (version, parameterCount) => {
      const source = readFileSync(
        join(fixtureDirectory, `program-parameters-v${version}.L5X`),
        'utf-8'
      );
      const result = parseController(source);
      const program = result.data?.programs[0];

      expect(result.success).toBe(true);
      expect(result.status).toBe('complete');
      expect(program?.parameters).toHaveLength(parameterCount);
      expect(program?.parameters?.every((parameter) =>
        parameter.scope === 'Program' && parameter.programName === program.name
      )).toBe(true);
    });

    it('retains exact program parameter metadata, comments, dimensions, and default data', () => {
      const source = readFileSync(
        join(fixtureDirectory, 'program-parameters-v35.L5X'),
        'utf-8'
      );
      const result = parseController(source);
      const program = result.data?.programs[0];

      expect(program).toMatchObject({
        name: 'ProgramParamsV35',
        disabled: false,
        parameters: [
          {
            name: 'Recipe',
            uid: '18446744073709551615',
            parentUid: '9007199254740993',
            tagType: 'Base',
            dataType: 'DINT',
            dataTypeUid: '42',
            dimensions: [2, 3],
            usage: 'InOut',
            radix: 'Decimal',
            required: true,
            visible: true,
            constant: false,
            externalAccess: 'None',
            verified: true,
            scope: 'Program',
            programName: 'ProgramParamsV35',
            comments: [{
              operand: '[0,0]',
              text: 'First recipe cell',
              values: ['First recipe cell'],
              localizedTexts: [],
            }],
            defaultData: [{
              format: 'Decorated',
              values: [{
                kind: 'array',
                dataType: 'DINT',
                dimensions: [2, 3],
                radix: 'Decimal',
                elements: [
                  { index: [0, 0], value: '7', structures: [] },
                  { index: [1, 2], value: '9', structures: [] },
                ],
              }],
            }],
          },
          { name: 'Scratch', usage: 'Local' },
          { name: 'Status', usage: 'Static' },
          { name: 'NormalValue', usage: 'Normal' },
          { name: 'NullValue', usage: 'NULL' },
        ],
      });
      expect(program?.parameters[1].required).toBeUndefined();
      expect(program?.parameters[1].visible).toBeUndefined();
      expect(program?.parameters[1].externalAccess).toBeUndefined();
    });

    it('retains optional program edit, verification, routine-entry, and execution metadata', () => {
      const source = readFileSync(
        join(fixtureDirectory, 'program-parameters-v33.L5X'),
        'utf-8'
      );
      const result = parseController(source);

      expect(result.data?.programs[0]).toMatchObject({
        programType: 'EquipmentPhase',
        testEdits: false,
        mainRoutineName: 'Main',
        preStateRoutineName: 'Prepare',
        faultRoutineName: 'Fault',
        executingTaskName: 'PeriodicTask',
        verified: true,
        editsExist: false,
        disabled: false,
        initialStepIndex: 0,
        initialState: 'Idle',
        completeStateIfNotImplemented: 'StateComplete',
        lossOfCommunicationCommand: 'None',
        externalRequestAction: 'None',
        lastScanTime: 12,
        maxScanTime: 20,
        synchronizeRedundancyDataAfterExecution: true,
      });
      expect(result.data?.programs[0].parameters?.[0].defaultData).toEqual([{
        format: 'Decorated',
        values: [{ kind: 'atomic', dataType: 'REAL', radix: 'Float', value: '12.5' }],
      }]);
      expect(result.data?.programs[0].parameters?.[0].defaultValue).toBe(12.5);
      expect(result.data?.programs[0].parameters?.[0]).toMatchObject({
        description: 'Requested process setpoint',
        required: true,
        visible: true,
        constant: false,
        externalAccess: 'ReadWrite',
        verified: true,
      });
    });

    it.each([
      ['33', {
        initialStepIndex: 0,
        initialState: 'Idle',
        completeStateIfNotImplemented: 'StateComplete',
        lossOfCommunicationCommand: 'None',
        externalRequestAction: 'None',
        lastScanTime: 12,
        maxScanTime: 20,
        synchronizeRedundancyDataAfterExecution: true,
      }],
      ['34', {
        initialStepIndex: 3,
        initialState: 'Aborted',
        completeStateIfNotImplemented: 'NoAction',
        lossOfCommunicationCommand: 'Hold',
        externalRequestAction: 'Clear',
        lastScanTime: 30,
        maxScanTime: 40,
        synchronizeRedundancyDataAfterExecution: false,
      }],
      ['35', {
        initialStepIndex: 7,
        initialState: 'Stopped',
        completeStateIfNotImplemented: 'NotImplPhaseFailure',
        lossOfCommunicationCommand: 'Stop',
        externalRequestAction: 'LastExternalRequestAction',
        lastScanTime: 50,
        maxScanTime: 60,
        synchronizeRedundancyDataAfterExecution: true,
      }],
    ] as const)('retains schema-backed program state for v%s', (version, expectedState) => {
      const source = readFileSync(
        join(fixtureDirectory, `program-parameters-v${version}.L5X`),
        'utf-8'
      );
      const result = parseController(source);

      expect(result.status).toBe('complete');
      expect(result.data?.programs[0]).toMatchObject({
        programType: 'EquipmentPhase',
        ...expectedState,
      });
    });

    it('reports schema-valid program integers outside the normalized safe range as partial', () => {
      const source = readFileSync(
        join(fixtureDirectory, 'program-state-numeric-overflow-v35.L5X'),
        'utf-8'
      );
      const result = parseController(source);
      const program = result.data?.programs[0];

      expect(result.success).toBe(true);
      expect(result.status).toBe('partial');
      expect(program).toMatchObject({
        name: 'ProgramStateNumericOverflow',
        programType: 'EquipmentPhase',
      });
      expect(program?.initialStepIndex).toBeUndefined();
      expect(program?.lastScanTime).toBeUndefined();
      expect(program?.maxScanTime).toBeUndefined();
      expect(program?.equipmentId).toBeUndefined();
      expect(result.warnings?.filter(
        (warning) => warning.code === 'UNSUPPORTED_L5X_PROGRAM_NUMERIC_VALUE'
      ).map((warning) => warning.location?.path)).toEqual([
        '/RSLogix5000Content/Controller[1]/Programs[1]/Program[1]/@InitialStepIndex',
        '/RSLogix5000Content/Controller[1]/Programs[1]/Program[1]/@EquipmentId',
        '/RSLogix5000Content/Controller[1]/Programs[1]/Program[1]/@LastScanTime',
        '/RSLogix5000Content/Controller[1]/Programs[1]/Program[1]/@MaxScanTime',
      ]);
    });

    it('retains repeated parameter order, L5K defaults, and explicit false values', () => {
      const source = readFileSync(
        join(fixtureDirectory, 'program-parameters-v34.L5X'),
        'utf-8'
      );
      const result = parseDocumentString(source, 'l5x');
      const target = result.data?.resources.find((resource) => resource.kind === 'program');
      const program = target?.kind === 'program' ? target.data : undefined;

      expect(program).toMatchObject({
        testEdits: true,
        executingTaskName: 'EventTask',
        verified: false,
        editsExist: true,
        disabled: true,
      });
      expect(program?.parameters?.map((parameter) => parameter.name)).toEqual([
        'Command',
        'Complete',
      ]);
      expect(program?.parameters?.[0]).toMatchObject({ defaultData: [{ format: 'L5K', text: '42', values: [] }], defaultValue: 42 });
      expect(program?.parameters?.[1]).toMatchObject({
        usage: 'Output',
        required: false,
        visible: true,
        externalAccess: 'ReadOnly',
      });
    });

    it('does not invent optional program state or parameters when absent', () => {
      const source = readFileSync(join(fixtureDirectory, 'program-rll-v35.L5X'), 'utf-8');
      const result = parseController(source);
      const program = result.data?.programs[0];

      expect(program?.parameters).toEqual([]);
      expect(program?.testEdits).toBeUndefined();
      expect(program?.verified).toBeUndefined();
      expect(program?.editsExist).toBeUndefined();
      expect(program?.disabled).toBeUndefined();
      expect(program?.preStateRoutineName).toBeUndefined();
      expect(program?.executingTaskName).toBeUndefined();
      expect(program?.programType).toBeUndefined();
      expect(program?.initialStepIndex).toBeUndefined();
      expect(program?.initialState).toBeUndefined();
      expect(program?.completeStateIfNotImplemented).toBeUndefined();
      expect(program?.lossOfCommunicationCommand).toBeUndefined();
      expect(program?.externalRequestAction).toBeUndefined();
      expect(program?.lastScanTime).toBeUndefined();
      expect(program?.maxScanTime).toBeUndefined();
      expect(program?.synchronizeRedundancyDataAfterExecution).toBeUndefined();
    });

    it('preserves unsupported program parameter defaults with a stable partial diagnostic', () => {
      const source = readFileSync(
        join(fixtureDirectory, 'program-parameters-unsupported-v35.L5X'),
        'utf-8'
      );
      const result = parseDocumentString(source, 'l5x');

      expect(result.success).toBe(true);
      expect(result.status).toBe('partial');
      expect(result.warnings).toContainEqual(expect.objectContaining({
        code: 'UNSUPPORTED_L5X_PROGRAM_PARAMETER_DATA',
        location: {
          path: '/RSLogix5000Content/Controller[1]/Programs[1]/Program[1]/Parameters[1]/Parameter[1]/DefaultData[1]/AxisParameters[1]',
        },
      }));
      expect(result.data?.fragments).toContainEqual(expect.objectContaining({
        path: '/RSLogix5000Content/Controller[1]/Programs[1]/Program[1]/Parameters[1]',
        reason: 'source-representation',
      }));
    });

    it.each(['33', '34', '35'])(
      'normalizes program parameters in the full-project controller envelope for v%s',
      (version) => {
        const source = readFileSync(join(fixtureDirectory, `full-project-v${version}.L5X`), 'utf-8');
        const result = parseController(source);

        expect(result.data?.programs[0].parameters).toEqual([
          expect.objectContaining({
            name: 'ProgramInput',
            dataType: 'BOOL',
            usage: 'Input',
            scope: 'Program',
            programName: 'FixtureProgram',
          }),
        ]);
      }
    );

    it.each(['33', '34', '35'])('parses grammar-complete standalone rungs for v%s', (version) => {
      const source = readFileSync(join(fixtureDirectory, `rung-rll-v${version}.L5X`), 'utf-8');
      const result = parseController(source);
      const rung = result.data?.programs[0]?.routines[0]?.rungs[0];

      expect(result.success).toBe(true);
      expect(rung?.diagnostics).toEqual([]);
      expect(rung?.instructions.map((instruction) => [instruction.mnemonic, instruction.operands])).toEqual([
        ['XIC', ['A']],
        ['XIC', ['B']],
        ['XIC', ['C']],
        ['CPT', ['Destination', 'MAX(A,B)+1']],
        ['VendorOp', ['"A,B[0]"', 'Tag']],
        ['OTE', ['Output']],
      ]);
      expect(rung?.instructions[4].category).toBe('other');
      expect(rung?.instructions[4].source).toBe('VendorOp("A,B[0]",Tag)');
    });

    it('returns rung recovery diagnostics through the public L5X parser', () => {
      const source = `<?xml version="1.0" encoding="UTF-8"?>
<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="35.01" TargetName="Recovery" TargetType="Controller">
  <Controller Use="Target" Name="Recovery"><Programs><Program Name="Main"><Routines><Routine Name="Main" Type="RLL"><RLLContent>
    <Rung Number="0" Type="N"><Text><![CDATA[XIC(Start]OTE(Output);]]></Text></Rung>
  </RLLContent></Routine></Routines></Program></Programs></Controller>
</RSLogix5000Content>`;
      const result = parseController(source);
      const rung = result.data?.programs[0]?.routines[0]?.rungs[0];

      expect(result.success).toBe(true);
      expect(result.status).toBe('partial');
      expect(rung?.instructions.map((instruction) => instruction.mnemonic)).toEqual(['XIC', 'OTE']);
      expect(rung?.diagnostics).toContainEqual(expect.objectContaining({
        code: 'RLL_MISMATCHED_DELIMITER',
        span: { start: 9, end: 10 },
      }));
    });

    it('joins text that the exporter split across CDATA sections', () => {
      const split = (text: string) => `<![CDATA[${text.split(']]>').join(']]]]><![CDATA[>')}]]>`;
      const document = (cdata: (text: string) => string) => `<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="34.01" TargetName="Split" TargetType="Controller">
<Controller Use="Target" Name="Split"><Description>${cdata('Limits [[x]]>1')}</Description>
<Tags><Tag Name="Text" TagType="Base" DataType="STRING"><Data Format="String" Length="6">${cdata("'a]]>b'")}</Data></Tag></Tags>
<Programs><Program Name="Main"><Routines>
<Routine Name="Ladder" Type="RLL"><RLLContent><Rung Number="0" Type="N"><Comment>${cdata('A[B[0]]>5')}</Comment><Text>${cdata('CMP(A[B[0]]>5)OTE(C);')}</Text></Rung></RLLContent></Routine>
<Routine Name="Text" Type="ST"><STContent><Line Number="0">${cdata('C := A[B[0]]>5;')}</Line></STContent></Routine>
<Routine Name="Blocks" Type="FBD"><FBDContent SheetSize="Letter"><Sheet Number="1"><TextBox ID="0" X="1" Y="1" Width="9"><Text>${cdata('A[B[0]]>5')}</Text></TextBox></Sheet></FBDContent></Routine>
</Routines></Program></Programs></Controller></RSLogix5000Content>`;
      const result = parseDocumentString(document(split), 'l5x');
      // Escaped text is the same XML content without any CDATA boundary.
      const escaped = parseDocumentString(document(text => text.replace(/>/g, '&gt;')), 'l5x');

      expect(result.errors).toBeUndefined();
      expect(result.success).toBe(true);
      const controllerOf = (parsed: typeof result) => {
        const resource = parsed.data!.resources.find(item => item.kind === 'controller');
        return resource?.kind === 'controller' ? resource.data : undefined;
      };
      const controller = controllerOf(result)!;
      expect(controller.description).toBe('Limits [[x]]>1');
      expect(controller.tags[0].value).toBe("'a]]>b'");
      const [ladder, text, blocks] = controller.programs[0].routines;
      expect(ladder.rungs[0]).toMatchObject({ comment: 'A[B[0]]>5', raw: 'CMP(A[B[0]]>5)OTE(C);' });
      expect(ladder.rungs[0].instructions.map(({ mnemonic, operands }) => [mnemonic, operands])).toEqual([['CMP', ['A[B[0]]>5']], ['OTE', ['C']]]);
      expect(text.stContent).toEqual([{ number: 0, text: 'C := A[B[0]]>5;' }]);
      expect(blocks.fbd!.sheets[0].elements[0]).toMatchObject({ kind: 'text-box', text: 'A[B[0]]>5' });
      expect(controller).toEqual(controllerOf(escaped));
      expect(result.data!.mappings.map(item => item.sourcePath.split('/').slice(-2).join('/')))
        .toEqual(expect.arrayContaining(['Description[1]/#cdata', 'Comment[1]/#cdata', 'Text[1]/#cdata', 'Line[1]/#cdata']));
    });

    it('should parse minimal controller L5X content', () => {
      const l5xContent = `<?xml version="1.0" encoding="UTF-8"?>
<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="35.01" TargetName="TestController" TargetType="Controller">
<Controller Use="Target" Name="TestController">
</Controller>
</RSLogix5000Content>`;

      const result = parseController(l5xContent);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.name).toBe('TestController');
    });

    it('should parse L5X with programs and routines', () => {
      const l5xContent = `<?xml version="1.0" encoding="UTF-8"?>
<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="35.01" TargetName="TestProgram" TargetType="Program">
<Controller Use="Context" Name="TestController">
<Programs>
<Program Name="MainProgram" MainRoutineName="Main">
<Routines>
<Routine Name="Main" Type="RLL">
<RLLContent>
<Rung Number="0" Type="N">
<Text><![CDATA[XIC(Start)OTE(Output);]]></Text>
</Rung>
<Rung Number="1" Type="N">
<Comment><![CDATA[Timer rung]]></Comment>
<Text><![CDATA[TON(Timer1,1000,0);]]></Text>
</Rung>
</RLLContent>
</Routine>
</Routines>
</Program>
</Programs>
</Controller>
</RSLogix5000Content>`;

      const result = parseController(l5xContent);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data?.programs).toHaveLength(1);
      expect(result.data?.programs[0].name).toBe('MainProgram');
      expect(result.data?.programs[0].mainRoutineName).toBe('Main');
      expect(result.data?.programs[0].routines).toHaveLength(1);
      expect(result.data?.programs[0].routines[0].name).toBe('Main');
      expect(result.data?.programs[0].routines[0].type).toBe('RLL');
      expect(result.data?.programs[0].routines[0].rungs).toHaveLength(2);
    });

    it('should parse rungs correctly', () => {
      const l5xContent = `<?xml version="1.0" encoding="UTF-8"?>
<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="35.01" TargetName="TestProgram" TargetType="Program">
<Controller Use="Context" Name="TestController">
<Programs>
<Program Name="MainProgram">
<Routines>
<Routine Name="Main" Type="RLL">
<RLLContent>
<Rung Number="0" Type="N">
<Comment><![CDATA[Test comment]]></Comment>
<Text><![CDATA[XIC(Input1)XIC(Input2)OTE(Output1);]]></Text>
</Rung>
</RLLContent>
</Routine>
</Routines>
</Program>
</Programs>
</Controller>
</RSLogix5000Content>`;

      const result = parseController(l5xContent);

      expect(result.success).toBe(true);
      const rung = result.data?.programs[0].routines[0].rungs[0];
      expect(rung).toBeDefined();
      expect(rung?.number).toBe(0);
      expect(rung?.comment).toBe('Test comment');
      expect(rung?.raw).toBe('XIC(Input1)XIC(Input2)OTE(Output1);');
      expect(rung?.instructions).toHaveLength(3);
      expect(rung?.instructions[0].mnemonic).toBe('XIC');
      expect(rung?.instructions[0].operands).toEqual(['Input1']);
      expect(rung?.instructions[1].mnemonic).toBe('XIC');
      expect(rung?.instructions[1].operands).toEqual(['Input2']);
      expect(rung?.instructions[2].mnemonic).toBe('OTE');
      expect(rung?.instructions[2].operands).toEqual(['Output1']);
    });

    it('should preserve multi-line rung comments exactly as authored', () => {
      const l5xContent = `<?xml version="1.0" encoding="UTF-8"?>
<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="35.01" TargetName="TestProgram" TargetType="Program">
<Controller Use="Context" Name="TestController">
<Programs>
<Program Name="MainProgram">
<Routines>
<Routine Name="Main" Type="RLL">
<RLLContent>
<Rung Number="137" Type="N">
<Comment><![CDATA[Cooker #1
Drop To Drop Tub
Verify No Alarms
And Path OK]]></Comment>
<Text><![CDATA[XIC(Cooker1.BIT_Logic[5].0)OTE(Cooker1.Transfer_Step_OK[1]);]]></Text>
</Rung>
</RLLContent>
</Routine>
</Routines>
</Program>
</Programs>
</Controller>
</RSLogix5000Content>`;

      const result = parseController(l5xContent);
      const rung = result.data?.programs[0].routines[0].rungs[0];

      expect(result.success).toBe(true);
      expect(rung?.comment).toBe('Cooker #1\nDrop To Drop Tub\nVerify No Alarms\nAnd Path OK');
    });

    it('should parse data types', () => {
      const l5xContent = `<?xml version="1.0" encoding="UTF-8"?>
<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="35.01" TargetName="MyUDT" TargetType="DataType">
<Controller Use="Context" Name="TestController">
<DataTypes>
<DataType Use="Target" Name="MyUDT" Family="NoFamily" Class="User">
<Members>
<Member Name="Value1" DataType="DINT" Dimension="0" Radix="Decimal" Hidden="false" ExternalAccess="Read/Write">
<Description><![CDATA[First value]]></Description>
</Member>
<Member Name="Value2" DataType="REAL" Dimension="0" Radix="Float" Hidden="false" ExternalAccess="Read Only"/>
</Members>
</DataType>
</DataTypes>
</Controller>
</RSLogix5000Content>`;

      const result = parseController(l5xContent);

      expect(result.success).toBe(true);
      expect(result.data?.dataTypes).toHaveLength(1);

      const dataType = result.data?.dataTypes[0];
      expect(dataType?.name).toBe('MyUDT');
      expect(dataType?.class).toBe('User');
      expect(dataType?.members).toHaveLength(2);
      expect(dataType?.members[0].name).toBe('Value1');
      expect(dataType?.members[0].dataType).toBe('DINT');
      expect(dataType?.members[0].description).toBe('First value');
      expect(dataType?.members[0].externalAccess).toBe('ReadWrite');
      expect(dataType?.members[1].externalAccess).toBe('ReadOnly');
    });

    it.each(['33.00', '34.01', '35.01'])(
      'rejects a v%s Program export whose declared target is absent',
      (softwareRevision) => {
        const source = `<?xml version="1.0" encoding="UTF-8"?>
<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="${softwareRevision}" TargetName="MissingProgram" TargetType="Program">
  <Controller Use="Context" Name="ContextController" />
</RSLogix5000Content>`;
        for (const result of [parseController(source), parseDocumentString(source, 'l5x')]) {
          expect(result.success).toBe(false);
          expect(result.data).toBeUndefined();
          expect(result.errors?.[0]).toMatchObject({
            code: 'MISSING_L5X_TARGET',
            location: { path: '/RSLogix5000Content/@TargetName' },
          });
        }
      }
    );

    it('should parse tags', () => {
      const l5xContent = `<?xml version="1.0" encoding="UTF-8"?>
<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="35.01" TargetName="Test" TargetType="Program">
<Controller Use="Context" Name="TestController">
<Tags>
<Tag Name="GlobalTag1" TagType="Base" DataType="DINT" Radix="Decimal" ExternalAccess="Read/Write">
<Description><![CDATA[A global tag]]></Description>
</Tag>
<Tag Name="AliasTag" TagType="Alias" DataType="BOOL" AliasFor="GlobalTag1.0"/>
</Tags>
<Programs>
<Program Name="MainProgram">
<Tags>
<Tag Name="ProgramTag1" TagType="Base" DataType="BOOL" Radix="Decimal" ExternalAccess="Read/Write"/>
</Tags>
</Program>
</Programs>
</Controller>
</RSLogix5000Content>`;

      const result = parseController(l5xContent);

      expect(result.success).toBe(true);

      // Controller tags
      expect(result.data?.tags).toHaveLength(2);
      expect(result.data?.tags[0].name).toBe('GlobalTag1');
      expect(result.data?.tags[0].tagType).toBe('Base');
      expect(result.data?.tags[0].scope).toBe('Controller');
      expect(result.data?.tags[0].description).toBe('A global tag');
      expect(result.data?.tags[1].tagType).toBe('Alias');
      expect(result.data?.tags[1].aliasFor).toBe('GlobalTag1.0');

      // Program tags
      expect(result.data?.programs[0].tags).toHaveLength(1);
      expect(result.data?.programs[0].tags[0].name).toBe('ProgramTag1');
      expect(result.data?.programs[0].tags[0].scope).toBe('Program');
      expect(result.data?.programs[0].tags[0].programName).toBe('MainProgram');
    });

    it('should handle branch structures in rungs', () => {
      const l5xContent = `<?xml version="1.0" encoding="UTF-8"?>
<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="35.01" TargetName="Test" TargetType="Program">
<Controller Use="Context" Name="TestController">
<Programs>
<Program Name="MainProgram">
<Routines>
<Routine Name="Main" Type="RLL">
<RLLContent>
<Rung Number="0" Type="N">
<Text><![CDATA[[XIC(A),XIC(B)]OTE(Out);]]></Text>
</Rung>
</RLLContent>
</Routine>
</Routines>
</Program>
</Programs>
</Controller>
</RSLogix5000Content>`;

      const result = parseController(l5xContent);

      expect(result.success).toBe(true);
      const rung = result.data?.programs[0].routines[0].rungs[0];
      expect(rung).toBeDefined();
      expect(rung?.raw).toBe('[XIC(A),XIC(B)]OTE(Out);');
      // The elements should include a branch structure
      expect(rung?.elements.length).toBeGreaterThan(0);
    });

    it('should fail for non-XML input', () => {
      const invalidXml = 'This is not XML at all';
      const result = parseController(invalidXml);

      expect(result.success).toBe(false);
      expect(result.errors?.[0].code).toBe('INVALID_XML');
    });

    it('should reject mismatched XML tags before normalization', () => {
      const mismatchedXml = `<?xml version="1.0" encoding="UTF-8"?>
<RSLogix5000Content TargetName="Test" TargetType="Controller">
<Controller Name="TestController">
</Controler>
</RSLogix5000Content>`;

      const result = parseController(mismatchedXml);

      expect(result.success).toBe(false);
      expect(result.data).toBeUndefined();
      expect(result.errors?.[0]).toMatchObject({
        code: 'INVALID_XML',
        message: expect.stringContaining('Re-export it from Studio 5000'),
        location: {
          line: expect.any(Number),
          column: expect.any(Number),
        },
      });
    });

    it('should reject a truncated XML document before normalization', () => {
      const truncatedXml = `<?xml version="1.0" encoding="UTF-8"?>
<RSLogix5000Content TargetName="Test" TargetType="Controller">
<Controller Name="TestController">`;

      const result = parseController(truncatedXml);

      expect(result.success).toBe(false);
      expect(result.data).toBeUndefined();
      expect(result.errors?.[0].code).toBe('INVALID_XML');
    });

    it('should fail for missing required elements', () => {
      const missingController = `<?xml version="1.0"?>
<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="35.01" TargetName="Test" TargetType="Program">
</RSLogix5000Content>`;

      const result = parseController(missingController);

      expect(result.success).toBe(false);
      expect(result.errors).toBeDefined();
      expect(result.errors?.[0].code).toBe('MISSING_REQUIRED_FIELD');
    });

    it.each(['TargetName', 'TargetType'])('names the missing root attribute %s', attribute => {
      const xml = '<RSLogix5000Content TargetName="Test" TargetType="Controller"><Controller Name="Test"/></RSLogix5000Content>';
      expect(parseController(xml.replace(new RegExp(` ${attribute}="[^"]*"`), ''))).toMatchObject({
        success: false, errors: [{ code: 'MISSING_REQUIRED_FIELD', location: { path: `RSLogix5000Content.@${attribute}` } }],
      });
    });

    it('gives a rung an empty text when its text element has no content', () => {
      const xml = '<RSLogix5000Content TargetName="Test" TargetType="Controller"><Controller Name="Test"><Programs><Program Name="P"><Routines><Routine Name="R" Type="RLL"><RLLContent><Rung Number="0" Type="N"><Text Vendor="x"/></Rung></RLLContent></Routine></Routines></Program></Programs></Controller></RSLogix5000Content>';
      expect(parseController(xml).data!.programs[0].routines[0].rungs).toMatchObject([{ number: 0, raw: '', elements: [] }]);
    });

    const parseModule = (attributes: string, ports = '') => parseController(`<RSLogix5000Content TargetName="Test" TargetType="Controller"><Controller Name="Test"><Modules><Module Name="M" ${attributes} ParentModule="Local" ParentModPortId="1"><Ports>${ports}</Ports></Module></Modules></Controller></RSLogix5000Content>`).data!.modules[0];

    it.each([
      ['7', 'Digital I/O'], ['10', 'Analog I/O'], ['12', 'Communication'], ['14', 'Processor'], ['115', undefined], ['0', undefined],
    ])('gives a module with the product type %s the category %s', (productType, category) => {
      expect(parseModule(`CatalogNumber="1756-IB16" ProductType="${productType}"`).category).toBe(category);
    });

    it('does not guess the category of a module from its catalog number', () => {
      expect(parseModule('CatalogNumber="1756-IB16"').category).toBeUndefined();
    });

    it.each(['ICP', 'Compact', 'PointIO', 'Flex', '5069', '5094', 'RIOChassis'])('reads the slot of a module on a %s bus', type => {
      expect(parseModule('', `<Port Id="1" Address="3" Type="${type}" Upstream="true"/>`).slot).toBe(3);
    });

    it.each(['Ethernet', 'ControlNet', 'DHPlus', 'RIO', 'CompactLogixL35Ethernet', 'CompactVirtualAdapter'])('does not take a %s address for a slot', type => {
      expect(parseModule('', `<Port Id="1" Address="3" Type="${type}" Upstream="true"/>`).slot).toBeUndefined();
    });

    it.each([['true', true], ['Yes', true], ['1', true], ['false', false], ['No', false]])('reads the port attribute Upstream="%s"', (value, upstream) => {
      expect(parseModule('', `<Port Id="1" Address="3" Type="ICP" Upstream="${value}"/>`).ports[0].upstream).toBe(upstream);
    });

    it('gives no slot to a module without a slot number', () => {
      expect(parseModule('').slot).toBeUndefined();
      expect(parseModule('', '<Port Id="1" Type="Flex" Upstream="false"><Bus Size="8"/></Port>').slot).toBeUndefined();
      expect(parseModule('', '<Port Id="1" Address="rack" Type="ICP" Upstream="true"/>').slot).toBeUndefined();
    });

    it('prefers the slot under the parent to the place on the own bus of a module', () => {
      const own = '<Port Id="1" Address="0" Type="PointIO" Upstream="false"><Bus Size="4"/></Port>';
      expect(parseModule('', `${own}<Port Id="2" Address="5" Type="ICP" Upstream="true"/>`).slot).toBe(5);
      expect(parseModule('', `${own}<Port Id="2" Address="192.0.2.5" Type="Ethernet" Upstream="true"/>`).slot).toBe(0);
    });
  });

  describe('resource guards', () => {
    const minimalL5X = `<RSLogix5000Content TargetName="Test" TargetType="Controller"><Controller Name="Test"/></RSLogix5000Content>`;

    it('rejects source bytes at the boundary before parsing', () => {
      const result = parseController(minimalL5X, {
        resourceLimits: { maxSourceBytes: minimalL5X.length - 1 },
      });

      expect(result).toMatchObject({
        success: false,
        errors: [{ code: 'SOURCE_BYTE_LIMIT_EXCEEDED' }],
      });
    });

    it('accepts source bytes exactly at the configured boundary', () => {
      const result = parseController(minimalL5X, {
        resourceLimits: { maxSourceBytes: new TextEncoder().encode(minimalL5X).byteLength },
      });

      expect(result.success).toBe(true);
    });

    it('counts UTF-8 bytes precisely when a string is within the cheap length bound', () => {
      const multibyteL5X = minimalL5X.replace('Name="Test"', 'Name="Café"');
      const result = parseController(multibyteL5X, {
        resourceLimits: { maxSourceBytes: multibyteL5X.length },
      });

      expect(result).toMatchObject({
        success: false,
        errors: [{ code: 'SOURCE_BYTE_LIMIT_EXCEEDED' }],
      });
    });

    it('enforces the XML node limit at and just over its boundary', () => {
      const nodes = `<RSLogix5000Content TargetName="Test" TargetType="Controller"><Controller Name="Test"><Tags><Tag Name="One"/></Tags></Controller></RSLogix5000Content>`;
      const accepted = parseController(nodes, { resourceLimits: { maxXmlNodes: 4 } });
      const rejected = parseController(nodes, { resourceLimits: { maxXmlNodes: 3 } });

      expect(accepted.success).toBe(true);
      expect(rejected).toMatchObject({
        success: false,
        errors: [{ code: 'XML_NODE_LIMIT_EXCEEDED' }],
      });
    });

    it('opens a file of 120,000 elements with the default limits', () => {
      const elements = Array.from({ length: 120_000 }, (_, index) => `<Element Index="[${index}]" Value="0"/>`).join('');
      const result = parseController(`<RSLogix5000Content TargetName="Test" TargetType="Controller"><Controller Name="Test"><Tags><Tag Name="Values" TagType="Base" DataType="DINT" Dimensions="120000"><Data Format="Decorated"><Array DataType="DINT" Dimensions="120000" Radix="Decimal">${elements}</Array></Data></Tag></Tags></Controller></RSLogix5000Content>`);
      expect(result.data?.tags[0].data?.[0].values[0]).toMatchObject({ kind: 'array', elements: { length: 120_000 } });
    });

    it.each(['<Data/>', '<Data></Data>'])('enforces the XML nesting boundary including leaf %s', leaf => {
      // Root, Controller, Tags, Tag and Data each contribute one level.
      const nested = `<RSLogix5000Content TargetName="Test" TargetType="Controller"><Controller Name="Test"><Tags><Tag Name="One">${leaf}</Tag></Tags></Controller></RSLogix5000Content>`;
      const accepted = parseController(nested, { resourceLimits: { maxXmlDepth: 5 } });
      const rejected = parseController(nested, { resourceLimits: { maxXmlDepth: 4 } });

      expect(accepted.success).toBe(true);
      expect(rejected).toMatchObject({
        success: false,
        errors: [{ code: 'XML_DEPTH_LIMIT_EXCEEDED' }],
      });
    });

    it('rejects DOCTYPE declarations instead of expanding custom entities', () => {
      const result = parseController(`<!DOCTYPE RSLogix5000Content [<!ENTITY unsafe "expanded">]>
<RSLogix5000Content TargetName="Test" TargetType="Controller"><Controller Name="Test"><Description>&unsafe;</Description></Controller></RSLogix5000Content>`);

      expect(result).toMatchObject({
        success: false,
        errors: [{ code: 'UNSAFE_XML_ENTITY' }],
      });
    });

    it('supports built-in XML entities without enabling HTML entities', () => {
      const result = parseController(
        `<RSLogix5000Content TargetName="Test" TargetType="Controller"><Controller Name="Fish &amp; Chips"/></RSLogix5000Content>`
      );

      expect(result.success).toBe(true);
      expect(result.data?.name).toBe('Fish & Chips');
    });

    it('returns a typed cancellation diagnostic', () => {
      const controller = new AbortController();
      controller.abort();

      const result = parseController(minimalL5X, { signal: controller.signal });

      expect(result).toMatchObject({
        success: false,
        errors: [{ code: 'PARSE_CANCELLED' }],
      });
    });

    it('returns a typed timeout diagnostic', () => {
      const result = parseController(minimalL5X, { timeoutMs: 0 });

      expect(result).toMatchObject({
        success: false,
        errors: [{ code: 'PARSE_TIMEOUT' }],
      });
    });
  });

});

describe('L5X parsing of the sanitized example', () => {
  it('parses the ACDTestsWithAOI controller export', () => {
    const result = parseController(exampleL5XContent);

    expect(result.success).toBe(true);
    expect(result.parseTimeMs).toBeDefined();
    expect(result.data).toMatchObject({
      name: 'ACDTests',
    });
    expect(result.data?.vendorMetadata).toMatchObject({
      targetType: 'Controller',
      targetName: 'ACDTests',
      controllerName: 'ACDTests',
    });
    expect(result.data?.dataTypes.some((dataType) => dataType.name === 'UDT_Test')).toBe(true);
    expect(result.data?.programs.some((program) => program.name === 'MainProgram')).toBe(true);
    expect(result.data?.modules.map((module) => module.name)).toEqual(
      expect.arrayContaining(['Local', 'ETH_MODULE'])
    );
  });

  it('parses the example AOI metadata, parameters, local tags, and logic', () => {
    const result = parseController(exampleL5XContent);
    const aoi = result.data?.aois.find(({ name }) => name === 'AddOnInstruction');

    expect(result.success).toBe(true);
    expect(aoi).toMatchObject({
      revision: '1.7',
      revisionExtension: 'ExtendedText',
      executePrescan: false,
      executePostscan: false,
      executeEnableInFalse: false,
    });
    expect(aoi?.parameters.map((parameter) => parameter.name)).toEqual(
      expect.arrayContaining(['EnableIn', 'EnableOut'])
    );
    expect(aoi?.localTags.some(({ name }) => name === 'AOIDINTLocalTag')).toBe(true);
    expect(aoi?.routines.find(({ name }) => name === 'Logic')?.rungs[0]?.raw).toBe('NOP();');
  });

  it('parses the example RLL program routines', () => {
    const result = parseController(exampleL5XContent);
    const main = result.data?.programs.find(({ name }) => name === 'MainProgram');
    const routine = main?.routines.find(({ name }) => name === 'MainRoutine');

    expect(result.success).toBe(true);
    expect(routine?.rungs).toHaveLength(3);
    expect(routine?.rungs[1]?.instructions.map(({ mnemonic }) => mnemonic)).toEqual(['XIC', 'OTE']);
  });
});
