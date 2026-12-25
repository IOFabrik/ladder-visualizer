import { describe, expect, it } from 'vitest';
import {
  getApplicableRLLDefinitions, getRLLAOIDefinition, getRLLDefinitionParameterLabels,
  resolveRLLInstruction, type RLLInstructionDefinition, type RLLResolutionContext,
} from '../../src/rll';

const v34: RLLResolutionContext = { softwareRevision: '34.01', processorType: '1756-L73' };
const v38: RLLResolutionContext = { softwareRevision: '38.00', processorType: '1756-L85E' };
const call = (mnemonic: string, operands: string[]) => ({ mnemonic, operands });

describe('strict contextual RLL resolution', () => {
  it.each([
    [undefined, 'missing-version'],
    [{ processorType: '1756-L73' }, 'missing-version'],
    [{ softwareRevision: '35.00', processorType: '1756-L73' }, 'unsupported-version'],
    [{ softwareRevision: '34.01' }, 'missing-controller'],
    [{ softwareRevision: '34.01', processorType: '1756-L999' }, 'unsupported-controller'],
  ] as const)('preserves single-argument source without unsupported hints (%j)', (context, reason) => {
    const binding = resolveRLLInstruction(call('EQU', ['Motor.Speed']), context);
    expect(binding.status).toBe('unavailable');
    expect(binding.definition).toBeUndefined();
    expect(binding.presentation).toEqual({
      symbolType: 'box', category: 'other', displayName: 'EQU',
      rows: [{ sourceIndex: 0, label: 'Param 1', value: 'Motor.Speed' }],
    });
    expect(binding.diagnostics[0]).toMatchObject({ code: 'RLL_METADATA_UNAVAILABLE', reason });
  });

  it.each([
    ['XIC', 'contact', 'input'], ['XIO', 'contact', 'input'],
    ['OTE', 'coil', 'output'], ['OTL', 'coil', 'output'], ['OTU', 'coil', 'output'],
  ])('gives %s its symbol in every version, without operand details that were not reviewed', (mnemonic, symbolType, category) => {
    for (const [context, status] of [
      [undefined, 'unavailable'], [{ softwareRevision: '17.00' }, 'unavailable'], [{ ...v34, softwareRevision: '35.00' }, 'unavailable'],
      [{ ...v34, processorType: 'Unknown' }, 'unavailable'], [v34, 'resolved'], [v38, 'partial'],
    ] as const) {
      const binding = resolveRLLInstruction(call(mnemonic, ['Motor.Ready']), context);
      expect(binding.presentation).toMatchObject({ symbolType, category, rows: [{ value: 'Motor.Ready' }] });
      expect(binding.status).toBe(status);
      expect(binding.operands[0].operandId !== undefined).toBe(status === 'resolved');
      expect(resolveRLLInstruction(call(mnemonic, []), context).presentation.symbolType).toBe('box');
    }
  });

  it('does not use a known operand type to bypass source version qualification', () => {
    const binding = resolveRLLInstruction(call('TON', ['T', '?', '?']), {
      softwareRevision: '35.00', processorType: '1756-L85E', lookupOperandType: () => 'TIMER',
    });
    expect(binding.status).toBe('unavailable');
    expect(binding.operands.every((operand) => !operand.operandId)).toBe(true);
  });

  it('qualifies controllers conservatively and does not classify NSE as safety', () => {
    expect(getApplicableRLLDefinitions({ ...v34, processorType: '1769-L32E' })).toEqual([]);
    for (const processorType of ['1769-L30ER-NSE', '5069-L310ER-NSE', '1756-L83E-NSE', '5069-L4100ERMW']) {
      expect(resolveRLLInstruction(call('XIC', ['Bit']), { ...v34, processorType }).definition).toBeDefined();
    }
    for (const processorType of ['5069-L3999BOGUS', '1756-L83SOMETHING', '1756-L9BOGUS']) {
      expect(getApplicableRLLDefinitions({ ...v38, processorType })).toEqual([]);
    }
    expect(resolveRLLInstruction(call('XIC', ['Bit']), { ...v38, processorType: '1756-L950TS' }).definition).toBeDefined();
  });

  it('honors an explicitly empty inventory even with a supported context', () => {
    expect(resolveRLLInstruction(call('XIC', ['Bit']), { ...v34, builtInDefinitions: [] }).status).toBe('unavailable');
  });

  it('preserves source spellings rather than inventing a cross-version alias', () => {
    expect(resolveRLLInstruction(call('EQU', ['A', 'B']), v34).definition?.mnemonic).toBe('EQU');
    expect(resolveRLLInstruction(call('EQU', ['A', 'B']), v38).status).toBe('unavailable');
    expect(resolveRLLInstruction(call('EQ', ['A', 'B']), v38).definition?.mnemonic).toBe('EQ');
    expect(resolveRLLInstruction(call('ATAN', ['A', 'B']), v34).status).toBe('unavailable');
  });

  it('keeps malformed contact arguments visible in a box', () => {
    const binding = resolveRLLInstruction(call('XIC', ['Bit', 'Extra']), v34);
    expect(binding.presentation.symbolType).toBe('box');
    expect(binding.presentation.rows.map((r) => r.value)).toEqual(['Bit', 'Extra']);
    expect(binding.diagnostics.some((d) => d.code === 'RLL_ARITY_MISMATCH')).toBe(true);
  });
});

describe('source-qualified bindings', () => {
  it('retains operand spans and creates immutable snapshots', () => {
    const source = { mnemonic: 'ADD', operands: ['A', 'B', 'Dest'], operandSpans: [{ start: 4, end: 5 }, { start: 6, end: 7 }, { start: 8, end: 12 }] };
    const binding = resolveRLLInstruction(source, v34);
    source.operands[0] = 'Changed';
    source.operandSpans[0].start = 100;
    expect(binding.status).toBe('resolved');
    expect(binding.operands[0]).toMatchObject({ raw: 'A', label: 'SourceA', span: { start: 4, end: 5 } });
    expect(Object.isFrozen(binding)).toBe(true);
    expect(Object.isFrozen(binding.definition?.signatures)).toBe(true);
    expect(binding.definition?.summary).toBeTruthy();
  });

  it('shares deeply immutable bundled definitions across instruction bindings', () => {
    const first = resolveRLLInstruction(call('ADD', ['A', 'B', 'Dest']), v34);
    const second = resolveRLLInstruction(call('ADD', ['C', 'D', 'Other']), v34);
    expect(first.definition).toBe(second.definition);
    expect(first.operands).not.toBe(second.operands);
    expect(Object.isFrozen(first.definition?.signatures[0].operands[0])).toBe(true);
  });

  it('keeps conventional pseudo-operands raw and symbolic member references separate', () => {
    const binding = resolveRLLInstruction(call('TON', ['TestTimer', '?', '?']), v34);
    expect(binding.status).toBe('resolved');
    expect(binding.presentation.rows).toEqual([
      { sourceIndex: 0, label: 'Timer', value: 'TestTimer' },
      { sourceIndex: 1, label: 'Preset', value: '?', memberReference: 'TestTimer.PRE' },
      { sourceIndex: 2, label: 'Accum', value: '?', memberReference: 'TestTimer.ACC' },
    ]);
  });

  it('leaves v38 TIMER_T pseudo-operand identities unresolved', () => {
    const binding = resolveRLLInstruction(call('TON', ['TimerT', '?', '?']), { ...v38, lookupOperandType: () => 'TIMER_T' });
    expect(binding.status).toBe('partial');
    expect(binding.operands[0]).toMatchObject({ label: 'Timer', types: ['TIMER_T'] });
    expect(binding.presentation.rows.slice(1)).toEqual([
      { sourceIndex: 1, label: 'Param 2', value: '?' }, { sourceIndex: 2, label: 'Param 3', value: '?' },
    ]);
  });

  it('does not choose the first type variant when exported type evidence is absent', () => {
    const binding = resolveRLLInstruction(call('TON', ['Timer', '?', '?']), v38);
    expect(binding.operands.every((o) => !o.operandId)).toBe(true);
    expect(binding.status).toBe('partial');
  });

  it('does not inherit numeric MOV semantics into its source String-table variant', () => {
    const string = resolveRLLInstruction(call('MOV', ['Text', 'Dest']), { ...v34, lookupOperandType: () => 'STRING' });
    expect(string.operands[0].label).toBe('Source');
    expect(string.operands[0].role).toBeUndefined();
    expect(string.operands[0].access).toBeUndefined();
    expect(string.definition?.signatures).toHaveLength(2);
    expect(string.operands[0].types).toEqual(['String type']);
    const numeric = resolveRLLInstruction(call('MOV', ['Number', 'Dest']), { ...v34, lookupOperandType: () => 'DINT' });
    expect(numeric.operands[0].role).toBe('input');
    expect(numeric.operands[0].access).toBe('read');
    const unknown = resolveRLLInstruction(call('MOV', ['Unknown', 'Dest']), v34);
    expect(unknown.operands[0].role).toBeUndefined();
    expect(unknown.operands[0].access).toBeUndefined();
  });

  it('uses the JSR count to partition repeated inputs and return destinations', () => {
    const binding = resolveRLLInstruction(call('JSR', ['Scale', '3', 'Input', '50', '100', 'Output']), v34);
    expect(binding.status).toBe('resolved');
    expect(binding.presentation.displayName).toBe('Jump to Subroutine');
    expect(binding.presentation.rows.map((r) => r.label)).toEqual(['Routine Name', 'Input Count', 'Input Par 1', 'Input Par 2', 'Input Par 3', 'Return Par 1']);
    expect(binding.definition?.signatures[0].operands[2].repetition?.maximum).toBe(40);
  });

  it('retains independently proven JSR fields when the count cannot establish a partition', () => {
    const binding = resolveRLLInstruction(call('JSR', ['Scale', 'CountTag', 'A', 'B']), v34);
    expect(binding.presentation.rows.map((r) => r.label)).toEqual(['Routine Name', 'Input Count', 'Param 3', 'Param 4']);
    expect(binding.diagnostics.some((d) => d.code === 'RLL_INVALID_INPUT_COUNT')).toBe(true);
    expect(binding.status).toBe('partial');
  });

  it('does not add the disputed manual routine-name slot to an observed SBR call', () => {
    const binding = resolveRLLInstruction(call('SBR', ['Source', 'Rate', 'Offset']), v34);
    expect(binding.presentation.displayName).toBe('Subroutine');
    expect(binding.presentation.rows.map((r) => r.label)).toEqual(['Input Par 1', 'Input Par 2', 'Input Par 3']);
    expect(binding.operands[0].role).toBe('output');
    expect(binding.definition?.notes?.some((note) => note.includes('routine_name'))).toBe(true);
    expect(resolveRLLInstruction(call('RET', []), v34).status).toBe('resolved');
  });
});

describe('AOI evidence and candidate consensus', () => {
  const aoi = { name: 'CompareDates', parameters: [
    { name: 'Left', usage: 'InOut' as const, dataType: 'DateTime', required: true, visible: true },
    { name: 'Right', usage: 'InOut' as const, dataType: 'DateTime', required: true, visible: true },
    { name: 'Out', usage: 'Output' as const, dataType: 'BOOL', required: false, visible: true },
  ] };

  it('binds the exported instance and required parameters, leaving visible optional values out of the call', () => {
    const binding = resolveRLLInstruction(call('CompareDates', ['Instance', 'Earlier', 'Later']), { softwareRevision: '17.00', aois: [aoi] });
    expect(binding.status).toBe('resolved');
    expect(binding.presentation.rows.map((r) => r.label)).toEqual(['Instance', 'Left', 'Right']);
    expect(getRLLDefinitionParameterLabels(getRLLAOIDefinition(aoi))).toEqual(['Instance', 'Left', 'Right']);
    expect(binding.operands[1].access).toBeUndefined();
  });

  it('does not infer missing required flags from visible flags', () => {
    const incomplete = { name: 'Unknown', parameters: [{ name: 'Value', usage: 'Input' as const, visible: true }] };
    const binding = resolveRLLInstruction(call('Unknown', ['Instance', 'Tag']), { aois: [incomplete] });
    expect(binding.status).toBe('partial');
    expect(binding.presentation.rows.map((r) => r.label)).toEqual(['Instance', 'Param 2']);
  });

  it('does not choose between duplicate source AOI declarations', () => {
    const binding = resolveRLLInstruction(call('CompareDates', ['Instance', 'A', 'B']), { aois: [aoi, aoi] });
    expect(binding.definition).toBeUndefined();
    expect(binding.diagnostics[0].code).toBe('RLL_AMBIGUOUS_SIGNATURE');
    expect(binding.diagnostics[0].candidateDefinitionIds).toEqual(['source-aoi:CompareDates#0', 'source-aoi:CompareDates#1']);
    expect(binding.provenance.map((p) => p.reference)).toEqual(['controller.aois[0]', 'controller.aois[1]']);
  });

  it('never copies differing semantic metadata from the first same-label candidate', () => {
    const provenance = [{ kind: 'caller' as const, reference: 'test' }];
    const definition: RLLInstructionDefinition = {
      id: 'custom', mnemonic: 'Custom', displayName: 'Custom', category: 'other', symbolType: 'box', provenance,
      signatures: ['PRE', 'ACC'].map((member, index) => ({
        kind: 'fixed', minimum: 1, maximum: 1, provenance,
        operands: [{ id: 'value', label: 'Value', types: [index ? 'REAL' : 'DINT'], role: index ? 'output' : 'input', access: index ? 'write' : 'read', member, provenance }],
      })),
    };
    const binding = resolveRLLInstruction(call('Custom', ['Tag']), { customDefinitions: [definition] });
    expect(binding.operands[0]).toMatchObject({ operandId: 'value', label: 'Value' });
    for (const key of ['types', 'role', 'access', 'memberReference'] as const) expect(binding.operands[0][key]).toBeUndefined();
    expect(binding.status).toBe('partial');
    expect(binding.diagnostics[0].code).toBe('RLL_AMBIGUOUS_SIGNATURE');
  });

  it('retains ambiguous candidate evidence without rendering either candidate presentation', () => {
    const definitions: RLLInstructionDefinition[] = ['first', 'second'].map((id) => ({
      id, mnemonic: 'Custom', displayName: `Candidate ${id}`, category: 'input', symbolType: 'contact',
      provenance: [{ kind: 'caller', reference: id }], signatures: [],
    }));
    const binding = resolveRLLInstruction(call('Custom', ['Raw']), { customDefinitions: definitions });
    expect(binding.definition).toBeUndefined();
    expect(binding.presentation).toMatchObject({ symbolType: 'box', displayName: 'Custom' });
    expect(binding.presentation.rows[0]).toMatchObject({ label: 'Param 1', value: 'Raw' });
    expect(binding.diagnostics[0].candidateDefinitionIds).toEqual(['first', 'second']);
    expect(binding.provenance.map((p) => p.reference)).toEqual(['first', 'second']);
    expect(Object.isFrozen(definitions[0].provenance)).toBe(false);
  });

  it('handles empty caller signatures and snapshots caller metadata before later mutations', () => {
    const provenance = [{ kind: 'caller' as const, reference: 'caller-source' }];
    const definition: RLLInstructionDefinition = { id: 'caller', mnemonic: 'Caller', displayName: 'Caller', category: 'other', symbolType: 'box', signatures: [], provenance };
    expect(resolveRLLInstruction(call('Caller', ['Raw']), { customDefinitions: [definition] }).status).toBe('partial');
    const field = { id: 'value', label: 'Before', provenance };
    definition.signatures = [{ kind: 'fixed', minimum: 1, maximum: 1, operands: [field], provenance }];
    const binding = resolveRLLInstruction(call('Caller', ['Raw']), { customDefinitions: [definition] });
    field.label = 'After';
    provenance[0].reference = 'changed-source';
    expect(binding.operands[0].label).toBe('Before');
    expect(binding.provenance[0].reference).toBe('caller-source');
    expect(Object.isFrozen(field)).toBe(false);
  });
});
