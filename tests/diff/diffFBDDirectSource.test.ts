import { describe, expect, it } from 'vitest';
import { diffFBD } from '../../src/diff';
import { parseDocumentString } from '../../src/parsers';
import type { PlcVendorFragment } from '../../src/types';

// Controlled source/definition changes isolate direct edits from inherited renderer context.
const aoi = (usage = 'Input') => `<AddOnInstructionDefinitions><AddOnInstructionDefinition Name="Valve" Class="Standard" Revision="1.0"><Parameters><Parameter Name="Command" TagType="Base" DataType="BOOL" Usage="${usage}" Required="false" Visible="true"/><Parameter Name="Running" TagType="Base" DataType="BOOL" Usage="Output" Required="false" Visible="true"/></Parameters></AddOnInstructionDefinition></AddOnInstructionDefinitions>`;
const call = (pins = 'Command Running', operand = 'Valve_01', x = '80') => `<AddOnInstruction Name="Valve" ID="1" X="${x}" Y="40" Operand="${operand}" VisiblePins="${pins}"><InOutParameter Name="State" Argument="StateTag"/></AddOnInstruction>`;
const diagram = (elements: string, orientation = 'Landscape') => `<FBDContent SheetSize="A4" SheetOrientation="${orientation}"><Sheet Number="1"><Description>Source sheet</Description>${elements}</Sheet></FBDContent>`;
function parsed(body: string, definition = aoi(), software: string | null = '34.01') {
  const text = `<RSLogix5000Content SchemaRevision="1.0"${software === null ? '' : ` SoftwareRevision="${software}"`} TargetName="Controller" TargetType="Controller"><Controller Name="Controller" ProcessorType="1756-L85E">${definition}<Programs><Program Name="Caller"><Routines><Routine Name="Logic" Type="FBD">${body}</Routine></Routines></Program></Programs></Controller></RSLogix5000Content>`;
  const result = parseDocumentString(text, 'l5x');
  expect(result.success).toBe(true);
  const routine = result.data!.resources.find(resource => resource.kind === 'routine' && resource.data.name === 'Logic');
  if (routine?.kind !== 'routine' || !routine.data.fbd) throw new Error('Controlled FBD routine unavailable');
  const fragment = result.data!.fragments.find(fragment => fragment.path === `${routine.sourcePath}/FBDContent[1]`);
  expect(fragment).toBeDefined();
  return { body: routine.data.fbd, source: fragment!.value, text };
}
function compare(old: ReturnType<typeof parsed>, current: ReturnType<typeof parsed>) {
  return diffFBD(old.body, current.body, { previous: old.source, current: current.source });
}
function elementChanges(result: ReturnType<typeof diffFBD>) {
  return result.sheets.flatMap(sheet => sheet.elements).filter(element => element.kind !== 'unchanged');
}
function sourceObject(value: PlcVendorFragment['value']): Record<string, unknown> {
  if (typeof value !== 'object') throw new Error('Expected controlled XML source object');
  return value;
}

describe('FBD comparison with direct physical source evidence', () => {
  it('keeps an AOI parameter direction edit as context for an unchanged caller', () => {
    const old = parsed(diagram(call())), current = parsed(diagram(call()), aoi('Output'));
    const oldCall = old.body.sheets[0].elements[0], newCall = current.body.sheets[0].elements[0];
    expect(oldCall.kind).toBe('add-on-instruction');
    expect(newCall.kind).toBe('add-on-instruction');
    if (oldCall.kind !== 'add-on-instruction' || newCall.kind !== 'add-on-instruction') throw new Error('Expected controlled AOI calls');
    expect(oldCall.ports[0]).toMatchObject({ id: 'Command', direction: 'input' });
    expect(newCall.ports[0]).toMatchObject({ id: 'Command', direction: 'output' });
    expect(diffFBD(old.body, current.body).hasChanges).toBe(true);
    const result = compare(old, current);
    expect(result.hasChanges).toBe(false);
    expect(result.complete).toBe(true);
    expect(result.oldBody).toBe(old.body);
    expect(result.newBody).toBe(current.body);
    expect(result.sheets[0].elements[0]).toMatchObject({ kind: 'unchanged' });
    expect(result.sheets[0].elements[0].oldValue).toBe(oldCall);
    expect(result.sheets[0].elements[0].newValue).toBe(newCall);
  });

  it.each(['formatting', 'unknown field'])('does not promote %s caller source changes into inherited AOI port edits', mode => {
    const source = diagram(call());
    const revised = mode === 'formatting' ? source.replace(' X="80"', '\n  X="80"').replace('</Sheet>', '\n</Sheet>')
      : source.replace(' Operand="Valve_01"', ' Operand="Valve_01" Future="unmodeled"');
    const old = parsed(source), current = parsed(revised, aoi('Output'));
    expect(current.text).not.toBe(old.text);
    const result = compare(old, current);
    expect(result.hasChanges).toBe(false);
    expect(elementChanges(result)).toEqual([]);
    expect(result.sheets[0].elements[0].newValue).toBe(current.body.sheets[0].elements[0]);
  });

  it.each([false, true])('preserves source correspondence through missing/restored AOI metadata reverse=%s', reverse => {
    const resolved = parsed(diagram(call())), missing = parsed(diagram(call()), '<AddOnInstructionDefinitions/>');
    expect(missing.body.sheets[0].elements[0]).toMatchObject({ kind: 'placeholder', sourceKind: 'AddOnInstruction', ports: [] });
    const old = reverse ? missing : resolved, current = reverse ? resolved : missing;
    const result = compare(old, current);
    expect(result.hasChanges).toBe(false);
    expect(result.complete).toBe(true);
    expect(result.sheets[0].elements).toHaveLength(1);
    expect(result.sheets[0].elements[0].oldValue).toBe(old.body.sheets[0].elements[0]);
    expect(result.sheets[0].elements[0].newValue).toBe(current.body.sheets[0].elements[0]);
  });

  it('keeps version-resolved Function ports and placeholders as each side’s context', () => {
    const source = diagram('<Function Type="ADD" ID="1" X="80" Y="40" VisiblePins="SourceA SourceB Dest"/>');
    const old = parsed(source), current = parsed(source, aoi(), null);
    expect(old.body.sheets[0].elements[0].kind).toBe('function');
    expect(current.body.sheets[0].elements[0].kind).toBe('placeholder');
    const result = compare(old, current);
    expect(result.hasChanges).toBe(false);
    expect(result.complete).toBe(true);
    expect(result.sheets[0].elements[0].oldValue).toBe(old.body.sheets[0].elements[0]);
    expect(result.sheets[0].elements[0].newValue).toBe(current.body.sheets[0].elements[0]);
  });

  it.each([
    { name: 'AOI VisiblePins', before: call(), after: call('Running'), property: 'visiblePins', category: 'presentation' },
    { name: 'Function VisiblePins', before: '<Function Type="ADD" ID="1" X="80" Y="40" VisiblePins="SourceA SourceB Dest"/>', after: '<Function Type="ADD" ID="1" X="80" Y="40" VisiblePins="SourceA Dest"/>', property: 'visiblePins', category: 'presentation' },
    { name: 'AOI operand', before: call(), after: call('Command Running', 'Valve_02'), property: 'operand', category: 'logic' },
    { name: 'AOI position', before: call(), after: call('Command Running', 'Valve_01', '120'), property: 'position.x', category: 'presentation' },
    { name: 'InOut binding', before: call(), after: call().replace('Argument="StateTag"', 'Argument="NewState"'), property: 'bindings', category: 'logic' },
    { name: 'TextBox text', before: '<TextBox ID="1" X="80" Y="40" Width="160"><Text>Old note</Text></TextBox>', after: '<TextBox ID="1" X="80" Y="40" Width="160"><Text>New note</Text></TextBox>', property: 'text', category: 'presentation' },
    { name: 'JSR inputs', before: '<JSR ID="1" X="80" Y="40" Routine="Other" In="Input1" Ret="Result"/>', after: '<JSR ID="1" X="80" Y="40" Routine="Other" In="Input2" Ret="Result"/>', property: 'inputParameters', category: 'logic' },
    { name: 'Block Array operand', before: '<Block Type="DEDT" ID="1" X="80" Y="40" Operand="MissingBlock" VisiblePins="In Out"><Array Name="StorageArray" Operand="OldArray"/></Block>', after: '<Block Type="DEDT" ID="1" X="80" Y="40" Operand="MissingBlock" VisiblePins="In Out"><Array Name="StorageArray" Operand="NewArray"/></Block>', property: 'arrays', category: 'logic' },
  ])('retains direct $name edits while excluding inherited port direction changes', test => {
    const old = parsed(diagram(test.before)), current = parsed(diagram(test.after), aoi('Output'));
    const result = compare(old, current);
    expect(result.hasChanges).toBe(true);
    expect(result.complete).toBe(true);
    const changes = elementChanges(result);
    expect(changes).toHaveLength(1);
    expect(changes[0].kind).toBe('modified');
    expect(changes[0].propertyChanges).toEqual(expect.arrayContaining([expect.objectContaining({ property: expect.stringMatching(new RegExp(`^${test.property.replace('.', '\\.')}($|[.\\[])`)), category: test.category })]));
    expect(changes[0].propertyChanges.some(change => change.property.startsWith('ports'))).toBe(false);
    expect(changes[0].oldValue).toBe(old.body.sheets[0].elements[0]);
    expect(changes[0].newValue).toBe(current.body.sheets[0].elements[0]);
  });

  it('retains direct wire endpoints and sheet presentation changes', () => {
    const elements = '<IRef ID="0" X="10" Y="10" Operand="Input"/>' + call() + '<ORef ID="2" X="160" Y="10" Operand="Output"/><Wire FromID="0" ToID="1" ToParam="Command"/><Wire FromID="1" FromParam="Running" ToID="2"/>';
    const old = parsed(diagram(elements)), current = parsed(diagram(elements.replace('ToParam="Command"', 'ToParam="Running"'), 'Portrait'), aoi('Output'));
    const result = compare(old, current);
    expect(result.hasChanges).toBe(true);
    expect(result.propertyChanges).toContainEqual(expect.objectContaining({ property: 'orientation.value', oldValue: 'Landscape', newValue: 'Portrait', category: 'presentation' }));
    const wires = result.sheets[0].connections.filter(wire => wire.kind !== 'unchanged');
    expect(wires.some(wire => wire.oldValue?.to.port === 'Command')).toBe(true);
    expect(wires.some(wire => wire.newValue?.to.port === 'Running')).toBe(true);
    expect(wires.every(wire => wire.categories.includes('logic'))).toBe(true);
    expect(elementChanges(result)).toEqual([]);
  });

  it('preserves source matching through element insertion and incidental ID renumbering', () => {
    const original = '<IRef ID="0" X="10" Y="10" Operand="Input"/>' + call() + '<ORef ID="2" X="160" Y="10" Operand="Output"/><Wire FromID="0" ToID="1" ToParam="Command"/><Wire FromID="1" FromParam="Running" ToID="2"/>';
    const revised = '<IRef ID="0" X="10" Y="80" Operand="Inserted"/>' + original.replace(/ID="([012])"/g, (_match, number: string) => `ID="${Number(number) + 1}"`);
    const old = parsed(diagram(original)), current = parsed(diagram(revised), aoi('Output'));
    const result = compare(old, current);
    expect(result.complete).toBe(true);
    expect(elementChanges(result)).toMatchObject([{ kind: 'added', newValue: { kind: 'reference', operand: 'Inserted' } }]);
    expect(result.sheets[0].connections.every(connection => connection.kind === 'unchanged')).toBe(true);
    const caller = result.sheets[0].elements.find(element => element.oldValue?.id === '1');
    expect(caller?.newValue?.id).toBe('2');
    expect(caller?.kind).toBe('unchanged');
  });

  it('preserves every ambiguous duplicate source entry without guessing or overwriting', () => {
    const old = parsed(diagram(call())), current = parsed(diagram(call() + call('Running', 'Other')));
    const result = compare(old, current);
    expect(result.complete).toBe(false);
    expect(result.sheets[0].elements.filter(element => element.oldValue)).toHaveLength(1);
    expect(result.sheets[0].elements.filter(element => element.newValue)).toHaveLength(2);
    expect(result.sheets[0].elements.every(element => element.ambiguous && !(element.oldValue && element.newValue))).toBe(true);
  });

  it('rejects incomplete direct evidence instead of falling back to inherited normalized differences', () => {
    const old = parsed(diagram(call())), current = parsed(diagram(call()), aoi('Output'));
    const result = diffFBD(old.body, current.body, { previous: old.source, current: undefined });
    expect(result.complete).toBe(false);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'FBD_DIFF_SOURCE_UNAVAILABLE' }));
    expect(result.sheets[0].elements.every(element => element.ambiguous && !(element.oldValue && element.newValue))).toBe(true);
  });

  it.each(['missing fragment', 'missing sheet', 'different sheet'])('requires direct sheet evidence for an empty diagram: %s', mode => {
    const old = parsed(diagram('')), current = parsed(diagram(''));
    const source = structuredClone(current.source);
    if (mode === 'missing sheet') delete sourceObject(source).Sheet;
    if (mode === 'different sheet') sourceObject(sourceObject(source).Sheet as PlcVendorFragment['value'])['@_Number'] = '2';
    const result = diffFBD(old.body, current.body, {
      previous: old.source, current: mode === 'missing fragment' ? undefined : source,
    });
    expect(result.complete).toBe(false);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'FBD_DIFF_SOURCE_UNAVAILABLE' }));
    expect(result.hasChanges).toBe(false);
    expect(result.oldBody).toBe(old.body);
    expect(result.newBody).toBe(current.body);
  });

  it('keeps self/reverse comparisons and input identities stable', () => {
    const old = parsed(diagram(call())), current = parsed(diagram(call('Running')), aoi('Output'));
    const before = JSON.stringify([old, current]);
    expect(compare(old, old).hasChanges).toBe(false);
    const forward = compare(old, current), reverse = compare(current, old);
    expect(forward.hasChanges).toBe(true);
    expect(reverse.hasChanges).toBe(true);
    const change = elementChanges(forward)[0].propertyChanges.find(change => change.property.startsWith('visiblePins'))!;
    expect(elementChanges(reverse)[0].propertyChanges).toContainEqual({ ...change, oldValue: change.newValue, newValue: change.oldValue });
    expect(reverse.oldBody).toBe(current.body);
    expect(reverse.newBody).toBe(old.body);
    expect(JSON.stringify([old, current])).toBe(before);
  });

  it('keeps boolean and pin-list spelling changes source-only when their direct values are equivalent', () => {
    const old = parsed(diagram(call().replace(' X="80"', ' Verified="true" X="80"')));
    const current = parsed(diagram(call(' Command  Running ').replace(' X="80"', ' Verified="1" X="80"')), aoi('Output'));
    expect(old.source).not.toEqual(current.source);
    expect(compare(old, current).hasChanges).toBe(false);
  });

  it('does not claim direct ownership for missing physical element IDs', () => {
    const old = parsed(diagram(call())), current = parsed(diagram(call()), aoi('Output'));
    const source = structuredClone(current.source);
    const sheet = sourceObject(sourceObject(source).Sheet as PlcVendorFragment['value']);
    delete sourceObject(sheet.AddOnInstruction as PlcVendorFragment['value'])['@_ID'];
    const result = diffFBD(old.body, current.body, { previous: old.source, current: source });
    expect(result.complete).toBe(false);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'FBD_DIFF_SOURCE_UNAVAILABLE' }));
    expect(result.sheets[0].elements.some(element => element.oldValue && element.newValue)).toBe(false);
  });
});
