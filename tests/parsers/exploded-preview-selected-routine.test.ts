import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { indexExplodedPreview, loadExplodedPreviewRoutine, parseDocumentString } from '../../src';

const root = 'RSLogix5000Content';
const program = `${root}/Programs/P`;
const aoi = `${root}/AddOnInstructionDefinitions/A`;
const ladder = `${program}/Routines/Filename.xml`;
const st = `${program}/Routines/Code.xml`;
const stSidecar = `${program}/Routines/Code.st`;
const aoiLadder = `${aoi}/Routines/Logic.xml`;
const aoiSt = `${aoi}/Routines/Code.xml`;
const aoiSidecar = `${aoi}/Routines/Code.st`;
const unsupported = `${program}/Routines/Diagram.xml`;
const malformed = `${program}/Routines/Bad.xml`;
const dataType = `${root}/DataTypes/Record.xml`;
const otherTag = `${root}/Tags/Unrelated.xml`;
const options = 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n';
const code = ' (* comment: NotAReference *)\r\n\tCount := Count + 1;  \r\nCount := Missing;\r\n';
const rung = (text: string) => `<Rung Type="N"><Text><![CDATA[${text}]]></Text></Rung>`;
const routine = (name: string, type: string, body: string) => `<Routine Name="${name}" Type="${type}">${body}</Routine>`;

function syntheticPreview(overrides: Record<string, string> = {}) {
  const texts = {
    [`${root}/export-options.yaml`]: options,
    [`${root}/RSLogix5000Content.xml`]: `<RSLogix5000Content SoftwareRevision="34.01"><Controller Name="Test" ProcessorType="1756-L73"><Tags/><DataTypes/><Programs/><AddOnInstructionDefinitions/><Tasks/></Controller></RSLogix5000Content>`,
    [`${program}/P.xml`]: '<Program Name="P"><Tags/><Routines/></Program>',
    [`${aoi}/A.xml`]: '<AddOnInstructionDefinition Name="A"><Parameters><Parameter Name="EnableIn" DataType="BOOL" Usage="Input"/><Parameter Name="EnableOut" DataType="BOOL" Usage="Output"/><Parameter Name="Count" DataType="BOOL" Usage="Input" Required="true" Visible="true"/></Parameters><LocalTags/><Routines/></AddOnInstructionDefinition>',
    [ladder]: routine('Logic', 'RLL', `<RLLContent>${rung('XIC(Status.Ready)XIC(Missing)OTE(Count);')}${rung('A(Instance,Count);')}</RLLContent>`),
    [st]: routine('ReadCode', 'ST', '<STContent/>'),
    [stSidecar]: code,
    [aoiLadder]: routine('Logic', 'RLL', `<RLLContent>${rung('XIC(Count)OTE(EnableOut);')}</RLLContent>`),
    [aoiSt]: routine('ReadCode', 'ST', '<STContent/>'),
    [aoiSidecar]: '',
    [unsupported]: routine('Diagram', 'SFC', '<SFCContent/>'),
    [malformed]: '<Routine Name="Bad" Type="RLL"><RLLContent></Routine>',
    [`${program}/Tags/Count.xml`]: '<Tag Name="Count" DataType="DINT" TagType="Base"/>',
    [`${program}/Tags/Instance.xml`]: '<Tag Name="Instance" DataType="A" TagType="Base"/>',
    [`${root}/Tags/Count.xml`]: '<Tag Name="Count" DataType="LINT" TagType="Base"/>',
    [`${root}/Tags/Status.xml`]: '<Tag Name="Status" DataType="Record" TagType="Base"/>',
    [dataType]: '<DataType Name="Record"><Members><Member Name="Ready" DataType="BOOL"/></Members></DataType>',
    [otherTag]: `<Tag Name="Unrelated" DataType="DINT" TagType="Base"><Data><![CDATA[${'0,'.repeat(1024 * 1024)}]]></Data></Tag>`,
    ...overrides,
  };
  const files = new Map(Object.entries(texts).map(([path, text]) => [path, new TextEncoder().encode(text)]));
  const reads: { path: string; offset: number; length: number }[] = [];
  const source = {
    entries: Array.from(files, ([path, bytes]) => ({ path, sizeBytes: bytes.length })),
    async readBytes(path: string, range: { offset: number; length: number }) {
      reads.push({ path, ...range });
      const bytes = files.get(path);
      if (!bytes || range.offset + range.length > bytes.length) throw new Error(`Unexpected read ${path}`);
      return bytes.slice(range.offset, range.offset + range.length);
    },
  };
  return { source, reads };
}

describe('on-demand exploded preview routines', () => {
  it.each(['RLL', 'ST'])('preserves a valid %s body when optional datatype XML is malformed', async type => {
    const { source } = syntheticPreview({
      [dataType]: '<DataType Name="Record"><Members></DataType>',
      [stSidecar]: 'Count := Status.Ready;',
    });
    const index = await indexExplodedPreview(source);
    const result = await loadExplodedPreviewRoutine(source, index, type === 'RLL' ? ladder : st);
    expect(result.routine?.type).toBe(type);
    if (type === 'RLL') {
      expect(result.routine?.rungs[0].raw).toBe('XIC(Status.Ready)XIC(Missing)OTE(Count);');
      expect(result.instructionContext).toBeDefined();
    } else {
      expect(result.routine?.stContent).toEqual([{ number: 0, text: 'Count := Status.Ready;' }]);
      expect(result.structuredText).toBe('Count := Status.Ready;');
    }
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'INVALID_XML', path: dataType }));
  });

  it.each(['node limit', 'cancellation'])('discards a parsed routine on a later context %s', async failure => {
    const { source } = syntheticPreview({ [ladder]: routine('Logic', 'RLL', `<RLLContent>${rung('XIC(Status.Ready);')}</RLLContent>`) });
    const index = await indexExplodedPreview(source);
    const controller = new AbortController();
    const readBytes = source.readBytes;
    source.readBytes = async (path, range) => {
      if (path === dataType && failure === 'cancellation') controller.abort();
      return readBytes(path, range);
    };
    const result = await loadExplodedPreviewRoutine(source, index, ladder, {
      signal: controller.signal, ...(failure === 'node limit' ? { resourceLimits: { maxXmlNodes: 6 } } : {}),
    });
    expect(result.routine).toBeUndefined();
    expect(result.instructionContext).toBeUndefined();
    expect(result.diagnostics).toContainEqual(expect.objectContaining({
      code: failure === 'node limit' ? 'XML_NODE_LIMIT_EXCEEDED' : 'PARSE_CANCELLED',
      path: failure === 'node limit' ? dataType : ladder,
    }));
  });

  it.each(['SFC', 'External', 'Encrypted', 'Typeless'])('keeps exported %s routine headers inspectable without reading their bodies', async type => {
    const { source, reads } = syntheticPreview({
      [unsupported]: '<Routine Name="Diagram" Type="' + type + '" FutureFlag="010.0"><EncodedData>' + 'opaque'.repeat(100000) + '</EncodedData></Routine>',
    });
    const index = await indexExplodedPreview(source);
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, unsupported);
    expect(result.routine).toBeUndefined();
    expect(result.sourcePath).toBe(unsupported);
    expect(result.sourceIndexComplete).toBe(false);
    expect(result.sourceElements).toEqual([expect.objectContaining({
      name: 'Routine', attributes: { Name: 'Diagram', Type: type, FutureFlag: '010.0' },
    })]);
    expect(result.sourceElementPath).toBe(result.sourceElements?.[0].sourcePath);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNSUPPORTED_PREVIEW_ROUTINE' }));
    expect(reads).toEqual([]);
  });

  it('loads one owner-specific ladder routine and only the definitions its operands need', async () => {
    const { source, reads } = syntheticPreview();
    const index = await indexExplodedPreview(source);
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, ladder);
    expect(result.sourcePath).toBe(ladder);
    expect(result.routine).toMatchObject({ name: 'Logic', type: 'RLL' });
    expect(result.routine!.rungs.map(item => [item.number, item.raw])).toEqual([
      [0, 'XIC(Status.Ready)XIC(Missing)OTE(Count);'], [1, 'A(Instance,Count);'],
    ]);
    expect(result.references).toEqual(expect.arrayContaining([
      expect.objectContaining({ operand: 'Status.Ready', dataType: 'BOOL' }),
      expect.objectContaining({ operand: 'Count', dataType: 'DINT', declaration: expect.objectContaining({ scope: 'program' }) }),
    ]));
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNRESOLVED_PREVIEW_REFERENCE', path: ladder, message: expect.stringContaining('Missing') }));
    expect(result.routine!.rungs[0].instructions[1].operands).toEqual(['Missing']);
    expect(result.routine!.rungs[1].instructions[0].binding?.definition?.category).toBe('aoi');
    expect(result.instructionContext).toBeDefined();
    expect(reads.map(({ path }) => path)).toEqual([ladder, dataType]);

    reads.length = 0;
    const addon = await loadExplodedPreviewRoutine(source, index, aoiLadder);
    expect(addon.routine!.rungs[0].raw).toBe('XIC(Count)OTE(EnableOut);');
    expect(addon.references).toContainEqual(expect.objectContaining({ operand: 'Count', dataType: 'BOOL', declaration: expect.objectContaining({ scope: 'aoi' }) }));
    expect(addon.diagnostics).toEqual([]);
    expect(reads.map(({ path }) => path)).toEqual([aoiLadder]);
  });

  it('resolves a qualified tag and an alias to a member without reading either tag value', async () => {
    const { source, reads } = syntheticPreview({
      [ladder]: routine('Logic', 'RLL', `<RLLContent>${rung('XIC(LocalAlias)OTE(Program:P.Count.0);')}</RLLContent>`),
      [`${program}/Tags/Alias.xml`]: '<Tag Name="LocalAlias" TagType="Alias" AliasFor="Status.Ready"/>',
    });
    const index = await indexExplodedPreview(source);
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, ladder);
    expect(result.diagnostics).toEqual([]);
    expect(result.references).toMatchObject([
      { operand: 'LocalAlias', dataType: 'BOOL', declaration: { name: 'LocalAlias' } },
      { operand: 'Program:P.Count.0', dataType: 'BOOL', declaration: { name: 'Count', scope: 'program' } },
    ]);
    expect(reads.map(({ path }) => path)).toEqual([ladder, dataType]);
  });

  it('resolves an indexed member and its index tag in ladder and ST', async () => {
    const { source, reads } = syntheticPreview({
      [ladder]: routine('Logic', 'RLL', `<RLLContent>${rung('XIC(Records[Count].Ready)OTE(Count.0);')}</RLLContent>`),
      [stSidecar]: 'Records[Count].Ready := TRUE;',
      [`${program}/Tags/Records.xml`]: '<Tag Name="Records" DataType="Record" Dimensions="4" TagType="Base"/>',
    });
    const index = await indexExplodedPreview(source);
    for (const [path, expectedReads] of [[ladder, [ladder, dataType]], [st, [st, stSidecar, dataType]]] as const) {
      reads.length = 0;
      const result = await loadExplodedPreviewRoutine(source, index, path);
      expect(result.diagnostics).toEqual([]);
      expect(result.references).toEqual(expect.arrayContaining([
        expect.objectContaining({ operand: 'Records[Count].Ready', dataType: 'BOOL' }),
        expect.objectContaining({ operand: 'Count', dataType: 'DINT' }),
      ]));
      expect(reads.map(({ path }) => path)).toEqual(expectedReads);
    }
  });

  it('resolves symbolic references inside ladder expressions and preserves the original operand', async () => {
    const expression = 'Count + Missing * 2';
    const { source, reads } = syntheticPreview({
      [ladder]: routine('Logic', 'RLL', `<RLLContent>${rung(`CPT(Count,${expression});`)}</RLLContent>`),
    });
    const index = await indexExplodedPreview(source);
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, ladder);
    expect(result.routine!.rungs[0].instructions[0].operands).toEqual(['Count', expression]);
    expect(result.references).toEqual(expect.arrayContaining([
      expect.objectContaining({ operand: 'Count', dataType: 'DINT' }),
      expect.objectContaining({ operand: 'Missing' }),
    ]));
    expect(result.diagnostics).toEqual([
      expect.objectContaining({ code: 'UNRESOLVED_PREVIEW_REFERENCE', path: ladder, message: expect.stringContaining('Missing') }),
    ]);
    expect(reads.map(({ path }) => path)).toEqual([ladder]);
  });

  it.each(['FAL', 'FSC'])('treats %s mode constants as instruction literals', async mnemonic => {
    for (const mode of ['ALL', 'INC', 'all', 'Inc', '3']) {
      const text = mnemonic === 'FAL'
        ? `FAL(Control,1,0,${mode},Count,Count+1);`
        : `FSC(Control,1,0,${mode},Count>0);`;
      const { source } = syntheticPreview({
        [ladder]: routine('Logic', 'RLL', `<RLLContent>${rung(text)}</RLLContent>`),
        [`${program}/Tags/Control.xml`]: '<Tag Name="Control" DataType="CONTROL" TagType="Base"/>',
      });
      const index = await indexExplodedPreview(source);
      const result = await loadExplodedPreviewRoutine(source, index, ladder);
      expect(result.routine!.rungs[0].instructions[0].operands[3]).toBe(mode);
      expect(result.references.map(reference => reference.operand)).toEqual(['Control', 'Count']);
      expect(result.diagnostics).toEqual([]);
    }
  });

  it('resolves ALL and INC as tags in tag and expression operand positions', async () => {
    const { source } = syntheticPreview({
      [ladder]: routine('Logic', 'RLL', `<RLLContent>${rung('XIC(ALL)XIC(INC)CPT(Count,ALL+INC);')}</RLLContent>`),
      [`${program}/Tags/ALL.xml`]: '<Tag Name="ALL" DataType="BOOL" TagType="Base"/>',
      [`${program}/Tags/INC.xml`]: '<Tag Name="INC" DataType="BOOL" TagType="Base"/>',
    });
    const index = await indexExplodedPreview(source);
    const result = await loadExplodedPreviewRoutine(source, index, ladder);
    expect(result.references.map(reference => reference.operand)).toEqual(['ALL', 'INC', 'Count']);
    expect(result.diagnostics).toEqual([]);
  });

  it('distinguishes routine targets and instruction options from ladder tag operands', async () => {
    const text = 'FOR(ChildRoutine,Count,Start,Stop,Step)EVENT(EventTask)SWPB(Input,REVERSE,Output)ACL(0,Yes,No);';
    const { source, reads } = syntheticPreview({
      [ladder]: routine('Logic', 'RLL', `<RLLContent>${rung(text)}</RLLContent>`),
      [`${program}/Routines/Child.xml`]: routine('ChildRoutine', 'RLL', '<RLLContent/>'),
      ...Object.fromEntries(['Start', 'Stop', 'Step', 'Input', 'Output'].map(name => [
        `${program}/Tags/${name}.xml`, `<Tag Name="${name}" DataType="DINT" TagType="Base"/>`,
      ])),
    });
    const index = await indexExplodedPreview(source);
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, ladder);
    expect(result.routine!.rungs[0].raw).toBe(text);
    expect(result.references.map(reference => reference.operand)).toEqual(['Count', 'Start', 'Stop', 'Step', 'Input', 'Output']);
    expect(result.diagnostics).toEqual([]);
    expect(reads.map(read => read.path)).toEqual([ladder]);
  });

  it.each([
    ['Count := (Input + Output);', ['Count', 'Input', 'Output']],
    ['Count (* total *) := (Input);', ['Count', 'Input']],
    ['Count := Input + (Output);', ['Count', 'Input', 'Output']],
    ['CPT (* call *) (Count, Input);', ['Count', 'Input']],
  ])('keeps the name before a parenthesis that is not a call: %s', async (text, expected) => {
    const { source } = syntheticPreview({
      [stSidecar]: text,
      ...Object.fromEntries(['Input', 'Output'].map(name => [`${program}/Tags/${name}.xml`, `<Tag Name="${name}" DataType="DINT" TagType="Base"/>`])),
    });
    const result = await loadExplodedPreviewRoutine(source, await indexExplodedPreview(source), st);
    expect(result.references.map(reference => reference.operand)).toEqual(expected);
    expect(result.diagnostics).toEqual([]);
  });

  it('shares instruction operand roles with nested ST calls and preserves literal-like tags', async () => {
    const text = 'JSR(LadderFile,0,Input,Output); SWPB(Reverse,REVERSE,Output); ACL(0,Yes,ClearWrite);\r\n'
      + 'CPT(Count,MAX(Input,Output+Missing)); Actual := Disabled+Unitspersec+ofMaximum+ofTime+None;';
    const tags = ['Input', 'Output', 'Reverse', 'ClearWrite', 'Actual', 'Disabled', 'Unitspersec', 'ofMaximum', 'ofTime', 'None'];
    const { source } = syntheticPreview({
      [stSidecar]: text,
      ...Object.fromEntries(tags.map(name => [
        `${program}/Tags/${name}.xml`, `<Tag Name="${name}" DataType="DINT" TagType="Base"/>`,
      ])),
    });
    const index = await indexExplodedPreview(source);
    const result = await loadExplodedPreviewRoutine(source, index, st);
    expect(result.structuredText).toBe(text);
    expect(result.references.map(reference => reference.operand)).toEqual([
      'Input', 'Output', 'Reverse', 'ClearWrite', 'Count', 'Missing', 'Actual', 'Disabled', 'Unitspersec', 'ofMaximum', 'ofTime', 'None',
    ]);
    expect(result.diagnostics).toEqual([
      expect.objectContaining({ code: 'UNRESOLVED_PREVIEW_REFERENCE', message: 'Could not resolve Missing in this routine.' }),
    ]);
  });

  it.each(['RLL', 'ST'])('distinguishes MAS options from its tag operands in %s', async type => {
    const units = type === 'RLL' ? ['% of Maximum', '% of Time'] : ['ofMaximum', 'ofTime'];
    const text = `MAS(Axis,MotionControl,All,No,DecelRate,${units[0]},Yes,DecelJerk,${units[1]});`;
    const { source, reads } = syntheticPreview({
      [ladder]: routine('Logic', 'RLL', `<RLLContent>${rung(text)}</RLLContent>`),
      [stSidecar]: text,
      ...Object.fromEntries(Object.entries({ Axis: 'AXIS_VIRTUAL', MotionControl: 'MOTION_INSTRUCTION', DecelRate: 'REAL', DecelJerk: 'REAL' }).map(([name, dataType]) => [
        `${program}/Tags/${name}.xml`, `<Tag Name="${name}" DataType="${dataType}" TagType="Base"/>`,
      ])),
    });
    const index = await indexExplodedPreview(source);
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, type === 'RLL' ? ladder : st);
    expect(result.references.map(reference => reference.operand)).toEqual(['Axis', 'MotionControl', 'DecelRate', 'DecelJerk']);
    expect(result.diagnostics).toEqual([]);
    if (type === 'RLL') {
      expect(result.routine!.rungs[0].raw).toBe(text);
      expect(result.routine!.rungs[0].instructions[0].operands).toEqual([
        'Axis', 'MotionControl', 'All', 'No', 'DecelRate', '% of Maximum', 'Yes', 'DecelJerk', '% of Time',
      ]);
    } else expect(result.structuredText).toBe(text);
    expect(reads.map(read => read.path)).toEqual(type === 'RLL' ? [ladder] : [st, stSidecar]);
  });

  it.each(['RLL', 'ST'])('preserves MAS option words as tags in %s reference positions', async type => {
    const text = type === 'RLL'
      ? 'MAS(Axis,MotionControl,All,No,Maximum,% of Maximum,Yes,Yes,% of Time)XIC(All)XIC(No)CPT(Count,Maximum+Yes);'
      : 'MAS(Axis,MotionControl,All,No,Maximum,ofMaximum,Yes,Yes,ofTime); All := No+Maximum+Yes;';
    const { source } = syntheticPreview({
      [ladder]: routine('Logic', 'RLL', `<RLLContent>${rung(text)}</RLLContent>`),
      [stSidecar]: text,
      ...Object.fromEntries(Object.entries({ Axis: 'AXIS_VIRTUAL', MotionControl: 'MOTION_INSTRUCTION', All: 'BOOL', No: 'BOOL', Maximum: 'REAL', Yes: 'REAL' }).map(([name, dataType]) => [
        `${program}/Tags/${name}.xml`, `<Tag Name="${name}" DataType="${dataType}" TagType="Base"/>`,
      ])),
    });
    const index = await indexExplodedPreview(source);
    const result = await loadExplodedPreviewRoutine(source, index, type === 'RLL' ? ladder : st);
    expect(result.references.map(reference => reference.operand).sort()).toEqual([
      'Axis', 'MotionControl', 'Maximum', 'Yes', 'All', 'No', ...(type === 'RLL' ? ['Count'] : []),
    ].sort());
    expect(result.references.every(reference => reference.dataType && reference.declaration)).toBe(true);
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    ['MCLM', 'MCLM(Coord,Control,MoveType,Position[Count],Speed,Units per sec,Accel,Units per sec2,Decel,Units per sec2,Trapezoidal,AccelJerk,DecelJerk,% of Time,TermType,Disabled,Current,Tolerance,Lock,None,Events[Count],Calculated[0]);',
      ['Coord', 'Control', 'MoveType', 'Position[Count]', 'Count', 'Speed', 'Accel', 'Decel', 'AccelJerk', 'DecelJerk', 'TermType', 'Tolerance', 'Lock', 'Events[Count]', 'Calculated[0]']],
    ['MCCM', 'MCCM(Coord,Control,MoveType,Position[Count],CircleType,Via[0],Direction,Speed,Units per sec,Accel,Units per sec2,Decel,Units per sec2,Trapezoidal,AccelJerk,DecelJerk,% of Time,TermType,Disabled,Current,Tolerance,Lock,None,Events[Count],Calculated[0]);',
      ['Coord', 'Control', 'MoveType', 'Position[Count]', 'Count', 'CircleType', 'Via[0]', 'Direction', 'Speed', 'Accel', 'Decel', 'AccelJerk', 'DecelJerk', 'TermType', 'Tolerance', 'Lock', 'Events[Count]', 'Calculated[0]']],
    ['MCS', 'MCS(Coord,Control,Coordinated Transform,No,Decel,Units per sec2,Yes,DecelJerk,Units per sec3);',
      ['Coord', 'Control', 'Decel', 'DecelJerk']],
    ['MRP', 'MRP(Axis,Control,Absolute,Actual,Position);', ['Axis', 'Control', 'Position']],
    ['MAR', 'MAR(Axis,Control,Positive_Edge,Disabled,Minimum,Maximum,1);', ['Axis', 'Control', 'Minimum', 'Maximum']],
    ['PCMD', 'PCMD(EquipmentPhase,Reset,Result[Count]);', ['Result[Count]', 'Count']],
    ['MDCC', 'MDCC(Coord,Axis,Control,Command,Velocity);', ['Coord', 'Axis', 'Control', 'Velocity']],
    ['MCPM', 'MCPM(Coord,Control,Path[Count],Length,Dynamics,Lock,Immediate Forward Only);', ['Coord', 'Control', 'Path[Count]', 'Count', 'Length', 'Dynamics', 'Lock']],
    ['MCTPO', 'MCTPO(Cart,Robot,Control,Work,Tool,Forward,Reference[Count],Position[0],Config,Turns[0]);', ['Cart', 'Robot', 'Control', 'Work', 'Tool', 'Reference[Count]', 'Count', 'Position[0]', 'Config', 'Turns[0]']],
  ] as const)('uses source-backed %s operand roles in ladder and ST', async (_mnemonic, original, expected) => {
    for (const type of ['RLL', 'ST']) {
      const text = type === 'RLL' ? original : original.replaceAll('Units per sec', 'Unitspersec').replaceAll('% of Time', '%ofTime')
        .replaceAll('Coordinated Transform', 'CoordinatedTransform').replaceAll('Immediate Forward Only', 'immediateforwardonly');
      const names = [...new Set(expected.map(operand => operand.replace(/\[[^\]]*\]/g, '')))];
      const { source, reads } = syntheticPreview({
        [ladder]: routine('Logic', 'RLL', `<RLLContent>${rung(text)}</RLLContent>`),
        [stSidecar]: text,
        ...Object.fromEntries(names.map(name => [
          `${program}/Tags/${name}.xml`, `<Tag Name="${name}" DataType="DINT" TagType="Base"/>`,
        ])),
      });
      const index = await indexExplodedPreview(source);
      reads.length = 0;
      const result = await loadExplodedPreviewRoutine(source, index, type === 'RLL' ? ladder : st);
      expect(result.references.map(reference => reference.operand)).toEqual(expected);
      expect(result.diagnostics).toEqual([]);
      if (type === 'RLL') expect(result.routine!.rungs[0].raw).toBe(text);
      else expect(result.structuredText).toBe(text);
      expect(reads.map(read => read.path)).toEqual(type === 'RLL' ? [ladder] : [st, stSidecar]);
    }
  });

  const tagCapableOptions = [
    ['MCCM jerk units', 'MCCM(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,$OPTION,0,0,0,0,0,0,0,0);', 'ofTime'],
    ['MCCM lock direction', 'MCCM(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,$OPTION,0,0);', 'None'],
    ['MCPM lock direction', 'MCPM(0,0,0,0,0,0,$OPTION);', 'None'],
    ['MCTPO transform direction', 'MCTPO(0,0,0,0,0,$OPTION,0,0,0,0);', 'Forward'],
    ['MDCC master reference', 'MDCC(0,0,0,$OPTION,0);', 'Command'],
  ] as const;

  it.each(tagCapableOptions)('keeps visible tags in the %s field', async (_field, template, alias) => {
    for (const scope of ['controller', 'program', 'aoi']) for (const name of [alias, 'ConfiguredOption']) {
      const declaration = `<Tag Name="${name}" DataType="DINT" TagType="Base"/>`;
      const text = template.replace('$OPTION', name);
      const { source } = syntheticPreview({
        [ladder]: routine('Logic', 'RLL', `<RLLContent>${rung(text)}</RLLContent>`),
        [stSidecar]: text,
        [aoiLadder]: routine('Logic', 'RLL', `<RLLContent>${rung(text)}</RLLContent>`),
        [aoiSidecar]: text,
        ...(scope === 'aoi' ? {
          [`${aoi}/A.xml`]: `<AddOnInstructionDefinition Name="A"><Parameters/><LocalTags><LocalTag Name="${name}" DataType="DINT"/></LocalTags><Routines/></AddOnInstructionDefinition>`,
        } : { [`${scope === 'controller' ? root : program}/Tags/${name}.xml`]: declaration }),
      });
      const index = await indexExplodedPreview(source);
      for (const path of scope === 'aoi' ? [aoiLadder, aoiSt] : [ladder, st]) {
        const result = await loadExplodedPreviewRoutine(source, index, path);
        expect(result.references).toEqual([expect.objectContaining({ operand: name, dataType: 'DINT', declaration: expect.objectContaining({ name, scope }) })]);
        expect(result.diagnostics).toEqual([]);
      }
    }
  });

  it.each(tagCapableOptions)('ignores another owner when classifying the %s option', async (_field, template, alias) => {
    const text = template.replace('$OPTION', alias);
    const other = `${root}/Programs/Q`;
    const { source } = syntheticPreview({
      [ladder]: routine('Logic', 'RLL', `<RLLContent>${rung(text)}</RLLContent>`),
      [stSidecar]: text,
      [`${other}/Q.xml`]: '<Program Name="Q"><Tags/><Routines/></Program>',
      [`${other}/Tags/${alias}.xml`]: `<Tag Name="${alias}" DataType="DINT" TagType="Base"/>`,
    });
    const index = await indexExplodedPreview(source);
    for (const path of [ladder, st]) {
      const result = await loadExplodedPreviewRoutine(source, index, path);
      expect(result.references).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    }
  });

  it('keeps declared words out of immediate-only motion and phase fields', async () => {
    const text = 'MRP(0,0,Absolute,Actual,0)MAR(0,0,Positive_Edge,Disabled,0,0,1)PCMD(EquipmentPhase,Reset,Count);';
    const { source } = syntheticPreview({
      [ladder]: routine('Logic', 'RLL', `<RLLContent>${rung(text)}</RLLContent>`),
      ...Object.fromEntries(['Absolute', 'Actual', 'Positive_Edge', 'Disabled', 'EquipmentPhase', 'Reset'].map(name => [
        `${program}/Tags/${name}.xml`, `<Tag Name="${name}" DataType="DINT" TagType="Base"/>`,
      ])),
    });
    const index = await indexExplodedPreview(source);
    const result = await loadExplodedPreviewRoutine(source, index, ladder);
    expect(result.references.map(reference => reference.operand)).toEqual(['Count']);
    expect(result.diagnostics).toEqual([]);
  });

  it.each(['RLL', 'ST'])('types exact built-in system Boolean operands in %s without source declarations', async type => {
    const statuses = ['S:FS', 's:fs', 's:z', 'S:V', 's:n', 'S:c'];
    const unknown = ['S:Unknown', 'S:FS.Member', 'S:FS[0]'];
    const operands = [...statuses, ...unknown];
    const text = type === 'RLL'
      ? operands.map(operand => `XIC(${operand})`).join('') + ';'
      : operands.map(operand => `Count := ${operand};`).join('\r\n');
    const selected = type === 'RLL' ? ladder : st;
    const { source, reads } = syntheticPreview({
      [ladder]: routine('Logic', 'RLL', `<RLLContent>${rung(text)}</RLLContent>`),
      [stSidecar]: text,
    });
    const index = await indexExplodedPreview(source);
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, selected);
    for (const operand of statuses) {
      expect(result.references.find(reference => reference.operand === operand)).toEqual({ operand, dataType: 'BOOL' });
    }
    expect(result.diagnostics.map(diagnostic => diagnostic.message)).toEqual(
      unknown.map(operand => `Could not resolve ${operand} in this routine.`),
    );
    if (type === 'RLL') {
      expect(result.routine!.rungs[0].raw).toBe(text);
      expect(result.instructionContext?.rll?.lookupOperandType?.('s:FS', 0)).toBe('BOOL');
      expect(result.instructionContext?.rll?.lookupOperandType?.('S:Z', 0)).toBe('BOOL');
      expect(result.instructionContext?.rll?.lookupOperandType?.('S:Unknown', 0)).toBeUndefined();
    } else expect(result.structuredText).toBe(text);
    expect(reads.map(read => read.path)).toEqual(type === 'RLL' ? [ladder] : [st, stSidecar]);
  });

  it('types the undeclared first-scan bit in the pinned SDK evidence rung', async () => {
    const evidence = JSON.parse(readFileSync(new URL('../fixtures/rll/sdk-v34.json', import.meta.url), 'utf8')) as {
      cases: { raw: string; tagTypes: Record<string, string> }[];
    };
    const sample = evidence.cases.find(item => item.raw.includes('XIC(S:FS)'))!;
    expect(sample).toBeDefined();
    const { source } = syntheticPreview({
      [ladder]: routine('Logic', 'RLL', `<RLLContent>${rung(sample.raw)}</RLLContent>`),
      ...Object.fromEntries(Object.entries(sample.tagTypes).map(([name, dataType]) => [
        `${program}/Tags/${name}.xml`, `<Tag Name="${name}" DataType="${dataType}" TagType="Base"/>`,
      ])),
    });
    const index = await indexExplodedPreview(source);
    const result = await loadExplodedPreviewRoutine(source, index, ladder);
    expect(result.references.find(reference => reference.operand === 'S:FS')).toEqual({ operand: 'S:FS', dataType: 'BOOL' });
    expect(result.diagnostics).toEqual([]);
  });

  it('uses the same-stem ST file in the selected owner and preserves its text', async () => {
    const { source, reads } = syntheticPreview();
    const index = await indexExplodedPreview(source);
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, st);
    expect(result).toMatchObject({ sourcePath: st, structuredTextPath: stSidecar, structuredText: code,
      routine: { name: 'ReadCode', type: 'ST', stContent: code.split('\r\n').map((text, number) => ({ number, text })) } });
    expect(result.references).toContainEqual(expect.objectContaining({ operand: 'Count', dataType: 'DINT' }));
    expect(result.diagnostics.map(({ message }) => message)).toEqual([expect.stringContaining('Missing')]);
    expect(reads.map(({ path }) => path)).toEqual([st, stSidecar]);

    reads.length = 0;
    const addon = await loadExplodedPreviewRoutine(source, index, aoiSt);
    expect(addon).toMatchObject({ sourcePath: aoiSt, structuredTextPath: aoiSidecar, structuredText: '',
      routine: { name: 'ReadCode', stContent: [{ number: 0, text: '' }] } });
    expect(reads.map(({ path }) => path)).toEqual([aoiSt, aoiSidecar]);
  });

  it('finds references inside grouped expressions and spaced subscripts', async () => {
    const tag = (name: string, more = '') => ({ [`${root}/Tags/${name}.xml`]: `<Tag Name="${name}" TagType="Base" DataType="DINT"${more}/>` });
    const { source } = syntheticPreview({ [stSidecar]: 'Count := 2 * (Start + Offset) * Values [Position];',
      ...tag('Start'), ...tag('Offset'), ...tag('Position'), ...tag('Values', ' Dimensions="4"') });
    const result = await loadExplodedPreviewRoutine(source, await indexExplodedPreview(source), st);
    expect(result.references.map(reference => reference.operand).sort()).toEqual(['Count', 'Offset', 'Position', 'Start', 'Values']);
    expect(result.diagnostics).toEqual([]);
  });

  it('skips C-style block comments when resolving Structured Text references', async () => {
    const text = '/* This is a sample.\r\n   MissingComment */\r\nCount := Count + 1;';
    const { source } = syntheticPreview({ [stSidecar]: text });
    const index = await indexExplodedPreview(source);
    const result = await loadExplodedPreviewRoutine(source, index, st);
    expect(result.structuredText).toBe(text);
    expect(result.references).toEqual([expect.objectContaining({ operand: 'Count', dataType: 'DINT' })]);
    expect(result.diagnostics).toEqual([]);
  });

  it('leaves the original source available when the routine has no renderer or invalid XML', async () => {
    const { source, reads } = syntheticPreview();
    const index = await indexExplodedPreview(source);
    reads.length = 0;
    const rawOnly = await loadExplodedPreviewRoutine(source, index, unsupported);
    expect(rawOnly.routine).toBeUndefined();
    expect(rawOnly).toMatchObject({ sourcePath: unsupported, diagnostics: [expect.objectContaining({ code: 'UNSUPPORTED_PREVIEW_ROUTINE' })] });
    expect(reads).toEqual([]);
    const invalid = await loadExplodedPreviewRoutine(source, index, malformed);
    expect(invalid.routine).toBeUndefined();
    expect(invalid.sourcePath).toBe(malformed);
    expect(invalid.diagnostics).toContainEqual(expect.objectContaining({ code: 'INVALID_XML', path: malformed }));
    expect(invalid.diagnostics.every(issue => issue.path === malformed)).toBe(true);
    expect(invalid.instructionContext).toBeUndefined();
  });

  it('tells an ST call from a reference across comments and at the end of the text', async () => {
    const { source } = syntheticPreview({ [stSidecar]: 'JSR /* skip */ (* skip *) (NotATag,0,Count); Count := Status.Ready /* tail */' });
    const result = await loadExplodedPreviewRoutine(source, await indexExplodedPreview(source), st);
    expect(result.references.map(reference => reference.operand)).toEqual(['Count', 'Status.Ready']);
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    ['ladder', ladder, ladder, 40, (extra: string) => routine('Logic', 'RLL', `<RLLContent>${rung('NOP()')}${rung('NOP()'.repeat(12) + extra + ';')}</RLLContent>`), 'NOP()'],
    ['Structured Text', st, stSidecar, 200, (extra: string) => 'x:=1;'.repeat(20) + '\n' + 'x:=1;'.repeat(20) + extra, ';'],
  ] as const)('refuses to compare a %s routine above its token limit but still opens it', async (_, id, path, limit, text, extra) => {
    const load = async (more: string, comparisonSource: boolean) => {
      const { source } = syntheticPreview({ [path]: text(more) });
      return loadExplodedPreviewRoutine(source, await indexExplodedPreview(source), id, { comparisonSource, resourceLimits: { maxXmlNodes: 20 } });
    };
    expect((await load('', true)).comparisonDocument).toBeDefined();
    expect((await load(extra, false)).routine).toBeDefined();
    const refused = await load(extra, true);
    expect(refused.routine).toBeUndefined();
    expect(refused.comparisonDocument).toBeUndefined();
    expect(refused.diagnostics).toEqual([expect.objectContaining({
      code: 'PREVIEW_TEXT_LIMIT_EXCEEDED', path, message: expect.stringContaining(`more than ${limit} names, numbers and symbols`) })]);
  });
});

const corpus = process.env.AB_SAMPLES_ROOT;
const projects = [
  ['TimestampDataSorting', `${root}/Programs/MainProgram/Routines/MainRoutine.xml`, `${root}/Programs/MainProgram/Routines/InsertionSort.xml`],
  ['Add_On_Instructions_Samples', `${root}/AddOnInstructionDefinitions/BSEL/Routines/Logic.xml`, `${root}/AddOnInstructionDefinitions/InsertionSortDINT/Routines/Logic.xml`],
] as const;

describe.skipIf(!corpus)('on-demand routines from AB-samples', () => {
  it.each([
    ['Smart_Belt', 'MainProgram', 'Initialization_Routine'],
    ['Smart_Belt', 'MainProgram', 'Smart_Belt_Correction'],
    ['Equipment_Phase_Sequencer', 'Recipe_Ops', 'ResetAll'],
    ['Coord_Motion_Blend_Circle_Diamond_Square', 'Example_XY_Coordinate_Motion', 'DrawAlongPath2D'],
    ['Kinematics_SCARA_Independent', 'MainProgram', 'Transform_Routine'],
    ['Articulated_DependentJ1J2J3J6_Sample', 'P00_MainControl', 'R3_Art_Dep_Pick_n_Place'],
  ])('resolves motion and phase operands in %s/%s/%s', async (project, owner, name) => {
    const directory = join(corpus!, 'ACD files/v34', `${project}.preview`);
    const entries = readdirSync(directory, { withFileTypes: true, recursive: true }).filter(entry => entry.isFile())
      .map(entry => join(entry.parentPath, entry.name)).map(path => ({ path: relative(directory, path).replaceAll('\\', '/'), sizeBytes: statSync(path).size }));
    const source = { entries, async readBytes(path: string, range: { offset: number; length: number }) {
      return readFileSync(join(directory, path)).subarray(range.offset, range.offset + range.length);
    } };
    const path = `${root}/Programs/${owner}/Routines/${name}.xml`;
    const index = await indexExplodedPreview(source);
    const result = await loadExplodedPreviewRoutine(source, index, path);
    const original = readFileSync(join(directory, path), 'utf8');
    expect(result.routine?.type).toBe('RLL');
    expect(result.routine!.rungs.map(rung => rung.raw)).toEqual([...original.matchAll(/<Text><!\[CDATA\[([\s\S]*?)\]\]><\/Text>/g)].map(match => match[1]));
    expect(result.diagnostics).toEqual([]);
  });

  it('recognizes the native SynchLink MAS options without changing its ladder text', async () => {
    const directory = join(corpus!, 'ACD files/v34/SynchLink_System_PowerFlex700S.preview');
    const entries = readdirSync(directory, { withFileTypes: true, recursive: true }).filter(entry => entry.isFile())
      .map(entry => join(entry.parentPath, entry.name)).map(path => ({ path: relative(directory, path).replaceAll('\\', '/'), sizeBytes: statSync(path).size }));
    const source = { entries, async readBytes(path: string, range: { offset: number; length: number }) {
      return readFileSync(join(directory, path)).subarray(range.offset, range.offset + range.length);
    } };
    const index = await indexExplodedPreview(source);
    const result = await loadExplodedPreviewRoutine(source, index, `${root}/Programs/MainProgram/Routines/MainRoutine.xml`);
    const text = 'XIC(StopMaster)MAS(Master,MAS00,All,No,90,% of Maximum,Yes,100.0,% of Time);';
    expect(result.routine!.rungs.find(rung => rung.raw.includes('MAS('))?.raw).toBe(text);
    expect(result.references.some(reference => /^(?:All|No|Maximum|Yes)$/i.test(reference.operand))).toBe(false);
    for (const operand of ['StopMaster', 'Master', 'MAS00']) {
      expect(result.references.find(reference => reference.operand === operand)?.dataType).toBeDefined();
    }
  });

  it.each([
    ['CPU_Chassis_Info_MSG', 'MainProgram', 'MainRoutine', ['S:FS']],
    ['SLC_status', '_Status', 'S1_S2_S33_Processor_Status', ['s:fs']],
    ['SLC_status', '_Status', 'S0_Arithmetic_Flags', ['s:z', 's:v', 's:n', 's:c']],
  ] as const)('types controller status operands in %s/%s/%s', async (project, owner, name, statuses) => {
    const directory = join(corpus!, 'ACD files/v34', `${project}.preview`);
    const entries = readdirSync(directory, { withFileTypes: true, recursive: true }).filter(entry => entry.isFile())
      .map(entry => join(entry.parentPath, entry.name)).map(path => ({ path: relative(directory, path).replaceAll('\\', '/'), sizeBytes: statSync(path).size }));
    const source = { entries, async readBytes(path: string, range: { offset: number; length: number }) {
      return readFileSync(join(directory, path)).subarray(range.offset, range.offset + range.length);
    } };
    const index = await indexExplodedPreview(source);
    const result = await loadExplodedPreviewRoutine(source, index, `${root}/Programs/${owner}/Routines/${name}.xml`);
    expect(result.routine?.type).toBe('RLL');
    for (const operand of statuses) {
      expect(result.references.find(reference => reference.operand === operand)).toEqual({ operand, dataType: 'BOOL' });
    }
    expect(result.diagnostics).toEqual([]);
  });

  it.each(['WriteCoils', 'DataPack', 'ClearBuffer'])('keeps non-tag operands out of the ModbusSlave %s reference list', async name => {
    const directory = join(corpus!, 'ACD files/v34/ModbusSlave.preview');
    const entries = readdirSync(directory, { withFileTypes: true, recursive: true }).filter(entry => entry.isFile())
      .map(entry => join(entry.parentPath, entry.name)).map(path => ({ path: relative(directory, path).replaceAll('\\', '/'), sizeBytes: statSync(path).size }));
    const source = { entries, async readBytes(path: string, range: { offset: number; length: number }) {
      return readFileSync(join(directory, path)).subarray(range.offset, range.offset + range.length);
    } };
    const index = await indexExplodedPreview(source);
    const result = await loadExplodedPreviewRoutine(source, index, `${root}/Programs/Modbus_Slave/Routines/${name}.xml`);
    expect(result.routine?.type).toBe('RLL');
    expect(result.references.some(reference => /^(?:ShiftbitLeft|REVERSE|Yes)$/i.test(reference.operand))).toBe(false);
    expect(result.diagnostics).toEqual([]);
  });

  it.each([
    ['ST_Motion_Example', 'Simple_Motion'],
    ['ST_GearChange', 'ST_Gear_Change'],
  ])('recognizes instruction names and options in the %s Structured Text sample', async (project, name) => {
    const directory = join(corpus!, 'ACD files/v34', `${project}.preview`);
    const entries = readdirSync(directory, { withFileTypes: true, recursive: true }).filter(entry => entry.isFile())
      .map(entry => join(entry.parentPath, entry.name)).map(path => ({ path: relative(directory, path).replaceAll('\\', '/'), sizeBytes: statSync(path).size }));
    const source = { entries, async readBytes(path: string, range: { offset: number; length: number }) {
      return readFileSync(join(directory, path)).subarray(range.offset, range.offset + range.length);
    } };
    const index = await indexExplodedPreview(source);
    const result = await loadExplodedPreviewRoutine(source, index, `${root}/Programs/MainProgram/Routines/${name}.xml`);
    expect(result.routine?.type).toBe('ST');
    expect(result.structuredText).toBe(readFileSync(join(directory, `${root}/Programs/MainProgram/Routines/${name}.st`), 'utf8'));
    expect(result.references.some(reference => /^(?:LadderFile|Actual|Disabled|Unitspersec|ofMaximum|ofTime|None)$/i.test(reference.operand))).toBe(false);
    expect(result.references.some(reference => /^(?:Axis_?0|Axis_?1)$/i.test(reference.operand))).toBe(true);
  });

  it('does not report the FSC mode in the barcode sample as an unresolved reference', async () => {
    const directory = join(corpus!, 'ACD files/v34/Look_Up_a_Bar_Code.preview');
    const entries = readdirSync(directory, { withFileTypes: true, recursive: true }).filter(entry => entry.isFile())
      .map(entry => join(entry.parentPath, entry.name)).map(path => ({ path: relative(directory, path).replaceAll('\\', '/'), sizeBytes: statSync(path).size }));
    const source = { entries, async readBytes(path: string, range: { offset: number; length: number }) {
      return readFileSync(join(directory, path)).subarray(range.offset, range.offset + range.length);
    } };
    const index = await indexExplodedPreview(source);
    const result = await loadExplodedPreviewRoutine(source, index, `${root}/Programs/MainProgram/Routines/MainRoutine.xml`);
    expect(result.routine?.type).toBe('RLL');
    expect(result.references.some(reference => /^(?:ALL|INC)$/i.test(reference.operand))).toBe(false);
    expect(result.diagnostics).toEqual([]);
  });

  it.each(projects)('reads the routines of %s as its L5X file has them', async (project, rllPath, stPath) => {
    const directory = join(corpus!, 'ACD files/v34', `${project}.preview`);
    const entries = readdirSync(directory, { withFileTypes: true, recursive: true }).filter(entry => entry.isFile())
      .map(entry => join(entry.parentPath, entry.name)).map(path => ({ path: relative(directory, path).replaceAll('\\', '/'), sizeBytes: statSync(path).size }));
    const reads: string[] = [];
    const source = { entries, async readBytes(path: string, range: { offset: number; length: number }) {
      reads.push(path);
      return readFileSync(join(directory, path)).subarray(range.offset, range.offset + range.length);
    } };
    const { resources } = parseDocumentString(readFileSync(join(corpus!, `${project}.L5X`), 'utf8')).data!;
    const index = await indexExplodedPreview(source);
    for (const path of [rllPath, stPath]) {
      reads.length = 0;
      const [, ownerName, routineName] = path.match(/\/([^/]+)\/Routines\/([^/]+)\.xml$/)!;
      const owner = resources.find(item => (item.kind === 'program' || item.kind === 'aoi') && item.data.name === ownerName)!;
      const expected = resources.find(item => item.kind === 'routine' && item.ownerId === owner.id && item.data.name === routineName);
      if (expected?.kind !== 'routine') throw new Error(`Expected native routine ${path}`);
      const selected = await loadExplodedPreviewRoutine(source, index, path);
      expect(selected.sourcePath).toBe(path);
      expect(selected.routine?.type).toBe(expected.data.type);
      expect(selected.routine?.rungs.map(item => [item.number, item.raw])).toEqual(expected.data.rungs.map(item => [item.number, item.raw]));
      expect(selected.routine?.stContent).toEqual(expected.data.stContent);
      expect(reads.filter(path => /\/Routines\//.test(path))).toEqual([path, ...(selected.structuredTextPath ? [selected.structuredTextPath] : [])]);
    }
  });
});
