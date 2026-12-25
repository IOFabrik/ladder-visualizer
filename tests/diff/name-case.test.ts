import { describe, expect, it } from 'vitest';
import { buildInlineDiffModel, diffDocuments, prepareBoundedPreviewComparison } from '../../src/diff';
import { buildModuleHierarchy } from '../../src/module-hierarchy';
import { logicKey } from '../../src/names';
import type { NormalizedModule } from '../../src/types';

const cdata = (text: string) => `<![CDATA[${text}]]>`;
const rungs = (...text: string[]) => `<RLLContent>${text.map((rung, number) =>
  `<Rung Number="${number}" Type="N"><Text>${cdata(rung)}</Text></Rung>`).join('')}</RLLContent>`;
const lines = (...text: string[]) => `<STContent>${text.map((line, number) => `<Line Number="${number}">${cdata(line)}</Line>`).join('')}</STContent>`;
const routine = (type: string, body: string, name = 'Logic') => `<Routine Name="${name}" Type="${type}">${body}</Routine>`;
const program = (body: string) => `<Programs><Program Name="Main"><Routines>${body}</Routines></Program></Programs>`;
const compare = (previous: string, current: string) => {
  const side = (body: string) => ({ state: 'present' as const, source:
    `<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="34.01" TargetName="C" TargetType="Controller" ContainsContext="false"><Controller Use="Target" Name="C">${body}</Controller></RSLogix5000Content>` });
  const { typed } = diffDocuments(side(previous), side(current));
  expect(typed).toBeDefined();
  return typed!;
};
const spelling = (oldValue: string, newValue: string) => ({ kind: 'modified', name: newValue, propertyChanges: [{ property: 'name', oldValue, newValue }] });

describe('names that differ only in letter case', () => {
  it('reports one changed item with both spellings for every kind of entity', () => {
    const project = (name: (text: string) => string) => `
      <DataTypes><DataType Name="${name('Recipe')}" Family="NoFamily" Class="User"><Members><Member Name="${name('Speed')}" DataType="DINT" Dimension="0" Radix="Decimal" Hidden="false" ExternalAccess="Read/Write"/></Members></DataType></DataTypes>
      <Modules><Module Name="${name('Rack')}" CatalogNumber="1756-IB16" ParentModule="Local" ParentModPortId="1"/></Modules>
      <AddOnInstructionDefinitions><AddOnInstructionDefinition Name="${name('Valve')}" Revision="1.0">
        <Parameters><Parameter Name="${name('Open')}" TagType="Base" DataType="BOOL" Usage="Input" Radix="Decimal" Required="true" Visible="true" ExternalAccess="Read Only"/></Parameters>
        <LocalTags><LocalTag Name="${name('Timer')}" DataType="DINT" ExternalAccess="None"/></LocalTags>
        <Routines>${routine('RLL', rungs('NOP();'), name('Body'))}</Routines></AddOnInstructionDefinition></AddOnInstructionDefinitions>
      <Tags><Tag Name="${name('Pump')}" TagType="Base" DataType="DINT"/></Tags>
      <Programs><Program Name="${name('Main')}"><Tags><Tag Name="${name('Count')}" TagType="Base" DataType="DINT"/></Tags>
        <Routines>${routine('RLL', rungs('NOP();'), name('Start'))}</Routines></Program></Programs>
      <Tasks><Task Name="${name('Fast')}" Type="PERIODIC" Rate="10"><ScheduledPrograms><ScheduledProgram Name="${name('Main')}"/></ScheduledPrograms></Task></Tasks>`;
    const typed = compare(project(name => name), project(name => name.toUpperCase()));
    expect(typed.correspondence).toBeUndefined();
    expect(typed.tags).toMatchObject([spelling('Pump', 'PUMP')]);
    expect(typed.modules).toMatchObject([spelling('Rack', 'RACK')]);
    expect(typed.tasks).toMatchObject([spelling('Fast', 'FAST')]);
    expect(typed.dataTypes).toMatchObject([{ ...spelling('Recipe', 'RECIPE'), memberDiffs: [spelling('Speed', 'SPEED')] }]);
    expect(typed.aois).toMatchObject([{ ...spelling('Valve', 'VALVE'), parameterDiffs: [spelling('Open', 'OPEN')],
      localTagDiffs: [spelling('Timer', 'TIMER')], routineDiffs: [spelling('Body', 'BODY')] }]);
    expect(typed.programs).toMatchObject([{ ...spelling('Main', 'MAIN'), tagDiffs: [spelling('Count', 'COUNT')], routineDiffs: [spelling('Start', 'START')] }]);
    for (const list of [typed.tags, typed.modules, typed.tasks, typed.dataTypes, typed.aois, typed.programs]) {
      expect(list).toHaveLength(1);
      expect(list[0].propertyChanges).toHaveLength(1);
    }
  });

  it('does not report an item that only refers to the other spelling', () => {
    const tags = (type: string, alias: string, member: string) => `<Tags><Tag Name="Batch" TagType="Base" DataType="${type}"><Data Format="Decorated"><Structure DataType="${type}"><DataValueMember Name="${member}" DataType="DINT" Radix="Decimal" Value="1"/></Structure></Data></Tag>
      <Tag Name="Other" TagType="Alias" AliasFor="${alias}"/></Tags>`;
    expect(compare(tags('Recipe', 'Batch', 'Speed'), tags('RECIPE', 'BATCH', 'SPEED')).tags).toEqual([]);
    const described = (text: string) => `<Tags><Tag Name="Batch" TagType="Base" DataType="DINT"><Description>${cdata(text)}</Description></Tag></Tags>`;
    expect(compare(described('Pump'), described('PUMP')).tags[0].propertyChanges).toEqual([{ property: 'description', oldValue: 'Pump', newValue: 'PUMP' }]);
  });

  it('does not guess between two names in one scope that differ only in case', () => {
    const tags = (...items: Array<[string, string]>) => `<Tags>${items.map(([name, type]) => `<Tag Name="${name}" TagType="Base" DataType="${type}"/>`).join('')}</Tags>`;
    const typed = compare(tags(['Pump', 'DINT'], ['PUMP', 'REAL']), tags(['pump', 'DINT']));
    expect(typed.tags).toEqual([]);
    expect(typed.correspondence).toMatchObject([{ collection: 'tags', key: 'pump', reason: 'duplicate-key',
      oldItems: [{ name: 'Pump' }, { name: 'PUMP' }], newItems: [{ name: 'pump' }] }]);
  });
});

describe('logic that differs only in the letter case of names', () => {
  it.each([
    ['ladder', routine('RLL', rungs('XIC(Start)[OTE(Pump),TON(Delay,?,?)];')), routine('RLL', rungs('XIC(START)[OTE(PUMP),TON(delay,?,?)];'))],
    ['Structured Text', routine('ST', lines('Count := Count + 1; // One more', "Text := 'Pump on';")), routine('ST', lines('COUNT := count + 1; // One more', "TEXT := 'Pump on';"))],
    ['function blocks', routine('FBD', '<FBDContent><Sheet Number="1"><IRef ID="0" X="10" Y="10" Operand="Start"/></Sheet></FBDContent>'),
      routine('FBD', '<FBDContent><Sheet Number="1"><IRef ID="0" X="10" Y="10" Operand="START"/></Sheet></FBDContent>')],
  ])('does not report %s', (_language, previous, current) => {
    const typed = compare(program(previous), program(current));
    expect(typed.programs).toEqual([]);
  });

  it.each([
    ['a ladder string', routine('RLL', rungs("CONCAT('Pump',Text,Result);")), routine('RLL', rungs("CONCAT('PUMP',Text,Result);"))],
    ['a Structured Text string', routine('ST', lines("Text := 'Pump';")), routine('ST', lines("Text := 'PUMP';"))],
    ['a Structured Text comment', routine('ST', lines('(* Pump', 'on *) Count := 1;')), routine('ST', lines('(* Pump', 'ON *) Count := 1;'))],
    ['a function block text box', routine('FBD', '<FBDContent><Sheet Number="1"><TextBox ID="0" X="10" Y="10" Width="50"><Text>Pump</Text></TextBox></Sheet></FBDContent>'),
      routine('FBD', '<FBDContent><Sheet Number="1"><TextBox ID="0" X="10" Y="10" Width="50"><Text>PUMP</Text></TextBox></Sheet></FBDContent>')],
  ])('still reports %s', (_place, previous, current) => {
    expect(compare(program(previous), program(current)).programs).toMatchObject([{ kind: 'modified', routineDiffs: [{ kind: 'modified' }] }]);
  });

  it('marks only the real change in a rung', () => {
    const typed = compare(program(routine('RLL', rungs('XIC(Start)XIC(Ready)OTE(Pump);'))), program(routine('RLL', rungs('XIC(START)XIC(Open)OTE(PUMP);'))));
    const [rungDiff] = typed.programs[0].routineDiffs[0].rungDiffs!;
    expect(buildInlineDiffModel({ rungDiff }).nodes.map(node => node.state)).toEqual(['unchanged', 'text-modified', 'unchanged']);
  });

  it('keeps the case of strings and comments, also when they are not finished', () => {
    expect(logicKey("a := 'b$'c' + d; // e\nf /* g */ (h) (* i\nj *) k / l")).toBe("A := 'b$'c' + D; // e\nF /* g */ (H) (* i\nj *) K / L");
    expect(logicKey("a 'b")).toBe("A 'b");
    expect(logicKey('a (* b')).toBe('A (* b');
  });
});

describe('preview files that differ only in letter case', () => {
  const root = 'RSLogix5000Content';
  const source = (files: Record<string, string>) => {
    const bytes = new Map(Object.entries({
      [`${root}/export-options.yaml`]: 'schema_version: 2\nserialization_format: Xml\nxml_attribute_per_line: false\nomit_export_date: true\nunsafe_skip_dependency_check: false\n',
      [`${root}/${root}.xml`]: '<RSLogix5000Content SoftwareRevision="34.01"><Controller Name="C" ProcessorType="1756-L73"/></RSLogix5000Content>', ...files,
    }).map(([path, text]) => [path, new TextEncoder().encode(text)]));
    return { state: 'present' as const, source: { entries: [...bytes].map(([path, value]) => ({ path, sizeBytes: value.length })),
      readBytes: async (path: string, range: { offset: number; length: number }) => bytes.get(path)!.slice(range.offset, range.offset + range.length) } };
  };
  const tag = (name: string) => ({ [`${root}/Tags/${name}.xml`]: `<Tag Name="${name}" TagType="Base" DataType="DINT"/>` });
  it.each([
    ['a rename', [{ path: `${root}/Tags/PUMP.xml`, oldPath: `${root}/Tags/Pump.xml`, status: 'renamed' as const }]],
    ['a change at the old path', [{ path: `${root}/Tags/Pump.xml`, status: 'modified' as const }]],
    ['a removed and an added file', [{ path: `${root}/Tags/Pump.xml`, status: 'removed' as const }, { path: `${root}/Tags/PUMP.xml`, status: 'added' as const }]],
  ])('reports one changed tag when Git lists %s', async (_record, files) => {
    const review = await prepareBoundedPreviewComparison({ identity: 'case', previous: source(tag('Pump')), current: source(tag('PUMP')), files });
    try {
      for (const subject of review.subjects) {
        expect(subject).toMatchObject({ state: 'changed', itemChanges: [{ kind: 'modified' }] });
        const { entries } = await review.resolve(subject.id);
        expect(entries).toMatchObject([{ changeKind: 'modified', changes: [{ property: 'name', oldValue: 'Pump', newValue: 'PUMP' }] }]);
      }
    } finally { review.dispose(); }
  });
});

it('finds the parent of a module in any letter case', () => {
  const module = (id: number, name: string, parentModuleName: string) => ({ id, name, parentModuleName, parentPortId: 1, inhibited: false, majorFault: false, safetyEnabled: false,
    ports: [{ id: 1, type: 'Ethernet', upstream: false }], connections: [] }) as NormalizedModule;
  expect(buildModuleHierarchy([module(0, 'Local', 'local'), module(1, 'Drive', 'LOCAL')]))
    .toMatchObject([{ kind: 'module', module: { name: 'Local' }, children: [{ module: { name: 'Drive' } }] }]);
});
