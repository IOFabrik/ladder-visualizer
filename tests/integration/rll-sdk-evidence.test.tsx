import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { parseString } from '../../src/parsers';
import { parseRungDetailed } from '../../src/parsers/rung-parser';
import { VirtualizedLadderDiagram } from '../../src/components/svg/VirtualizedLadderDiagram';
import { InlineDiffRung } from '../../src/components/svg/diff/InlineDiffRung';
import { buildInlineDiffModel } from '../../src/diff';
import type { RLLAOIDefinition, RLLResolutionContext } from '../../src/rll';
import type { NormalizedRung } from '../../src/types';

interface EvidenceCase {
  id: string;
  context: { softwareRevision: string; processorType: string; targetType: string };
  source: string;
  raw: string;
  establishes: string[];
  tagTypes: Record<string, string>;
}
const evidence: {
  cases: EvidenceCase[];
  aois: RLLAOIDefinition[];
  sources: { path: string; sha256: string }[];
} = JSON.parse(readFileSync(new URL('../fixtures/rll/sdk-v34.json', import.meta.url), 'utf8'));

function contextFor(source: EvidenceCase): RLLResolutionContext {
  return {
    ...source.context,
    aois: evidence.aois,
    lookupOperandType: operand => source.tagTypes[operand],
  };
}

function parseEvidence(source: EvidenceCase): NormalizedRung {
  const parsed = parseRungDetailed(source.raw, contextFor(source));
  expect(parsed.diagnostics).toEqual([]);
  return { number: 0, raw: source.raw, ...parsed };
}

function findCase(mnemonic: string): EvidenceCase {
  const source = evidence.cases.find(item => item.establishes.includes(mnemonic));
  if (!source) throw new Error(`Missing actual export evidence for ${mnemonic}`);
  return source;
}

describe('actual v34 SDK RLL call evidence', () => {
  it.each(evidence.cases)('preserves source and resolves the reviewed forms in $id', source => {
    const rung = parseEvidence(source);
    expect(evidence.sources.some(item => item.path === source.source && /^[a-f0-9]{64}$/.test(item.sha256))).toBe(true);
    for (const instruction of rung.instructions) {
      expect(instruction.source).toBe(source.raw.slice(instruction.sourceSpan!.start, instruction.sourceSpan!.end));
      expect(instruction.binding?.operands.map(operand => operand.raw)).toEqual(instruction.operands);
      instruction.operands.forEach((operand, sourceIndex) => {
        const span = instruction.operandSpans![sourceIndex];
        expect(source.raw.slice(span.start, span.end)).toBe(operand);
        expect(instruction.binding?.operands[sourceIndex].sourceIndex).toBe(sourceIndex);
      });
      if (source.establishes.includes(instruction.mnemonic)) {
        expect(instruction.binding?.status, instruction.mnemonic).not.toBe('unavailable');
      }
    }
  });

  it('binds the actual JSR count slot and both parameter groups without shifting', () => {
    const source = evidence.cases.find(item => item.raw.includes('JSR(SCL_DINT,3,'))!;
    const instruction = parseEvidence(source).instructions.find(item => item.mnemonic === 'JSR')!;
    const bound = instruction.binding!.operands;
    expect(instruction.operands).toEqual(['SCL_DINT', '3', 'SCL_DINT_Input', '50', '100', 'SCL_DINT_Output']);
    expect(bound.slice(2, 5).map(operand => operand.role)).toEqual(['input', 'input', 'input']);
    expect(bound[5].role).toBe('output');
    expect(new Set(bound.map(operand => operand.operandId)).size).toBe(bound.length);
  });

  it('distinguishes copied-to SBR destinations from copied-from RET arguments', () => {
    const sbr = parseEvidence(findCase('SBR')).instructions.find(item => item.mnemonic === 'SBR')!;
    const ret = parseEvidence(findCase('RET')).instructions.find(item => item.mnemonic === 'RET')!;
    expect(sbr.binding!.operands.every(operand => operand.role === 'output' && operand.access === 'write')).toBe(true);
    expect(ret.binding!.operands.every(operand => operand.role === 'input' && operand.access === 'read')).toBe(true);
  });

  it('binds AOI instance/required arguments without consuming the visible optional output', () => {
    const less = parseEvidence(findCase('T_LES')).instructions.find(item => item.mnemonic === 'T_LES')!;
    expect(less.binding!.operands.map(operand => operand.label)).toEqual(['Instance', 'Ref_DT1', 'Ref_DT2']);
    expect(less.binding!.operands.slice(1).map(operand => operand.role)).toEqual(['inout', 'inout']);
    expect(less.binding!.presentation.rows).toHaveLength(3);

    const add = parseEvidence(findCase('T_ADD')).instructions.find(item => item.mnemonic === 'T_ADD')!;
    expect(add.binding!.operands.map(operand => operand.label)).toEqual(['Instance', 'Ref_DT', 'Ref_Time', 'Ref_Out']);
    expect(add.binding!.operands.slice(1).every(operand => operand.role === 'inout')).toBe(true);

    const scale = parseEvidence(findCase('SCP')).instructions.find(item => item.mnemonic === 'SCP')!;
    expect(scale.binding!.operands.slice(1, -1).every(operand => operand.role === 'input')).toBe(true);
    expect(scale.binding!.operands.at(-1)?.role).toBe('output');
  });

  it('uses identical labels in parser output, ordinary SVG, and comparison SVG for exported calls', () => {
    for (const mnemonic of ['TON', 'CTU', 'JSR', 'SBR', 'RET', 'T_ADD', 'T_LES', 'SCP']) {
      const rung = parseEvidence(findCase(mnemonic));
      const instruction = rung.instructions.find(item => item.mnemonic === mnemonic)!;
      const ordinary = renderToStaticMarkup(<VirtualizedLadderDiagram rungs={[rung]} />);
      const comparison = renderToStaticMarkup(<InlineDiffRung model={buildInlineDiffModel({ oldRung: rung, newRung: rung })} />);
      for (const row of instruction.binding!.presentation.rows) {
        expect(ordinary, `${mnemonic}: ${row.label}`).toContain(row.label);
        expect(comparison, `${mnemonic}: ${row.label}`).toContain(row.label);
      }
    }
  });

  it('finalizes public L5X parsing using actual call text and exported AOI properties', () => {
    const source = findCase('T_LES');
    const aoi = evidence.aois.find(item => item.name === 'T_LES')!;
    const parameters = aoi.parameters.map(parameter => `<Parameter Name="${parameter.name}" TagType="Base" DataType="${parameter.dataType}" Usage="${parameter.usage}" Required="${parameter.required}" Visible="${parameter.visible}"/>`).join('');
    // Composite envelope; the raw rung and parameter properties come from the evidence corpus.
    const xml = `<RSLogix5000Content SchemaRevision="1.0" SoftwareRevision="${source.context.softwareRevision}" TargetName="Evidence" TargetType="Controller"><Controller Name="Evidence" ProcessorType="${source.context.processorType}"><AddOnInstructionDefinitions><AddOnInstructionDefinition Name="T_LES"><Parameters>${parameters}</Parameters><LocalTags/><Routines/></AddOnInstructionDefinition></AddOnInstructionDefinitions><Programs><Program Name="P"><Routines><Routine Name="R" Type="RLL"><RLLContent><Rung Number="0" Type="N"><Text><![CDATA[${source.raw}]]></Text></Rung></RLLContent></Routine></Routines></Program></Programs></Controller></RSLogix5000Content>`;
    const result = parseString(xml, 'l5x');
    expect(result.success).toBe(true);
    const rung = result.data!.programs[0].routines[0].rungs[0];
    expect(rung.raw).toBe(source.raw);
    expect(rung.instructions.find(item => item.mnemonic === 'T_LES')!.binding!.operands.map(operand => operand.label)).toEqual(['Instance', 'Ref_DT1', 'Ref_DT2']);
    const output = rung.instructions.find(item => item.mnemonic === 'OTE')!;
    expect(output.binding!.presentation.symbolType).toBe('coil');
    expect(result.context).toBeDefined();
  });
});
