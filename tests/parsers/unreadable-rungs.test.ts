import { describe, expect, it } from 'vitest';
import { parseDocumentString } from '../../src';
import { parseRungSyntax } from '../../src/parsers/rung-parser';
import { loadRoutine, previewFiles, previewRoot } from '../preview-source';

const rung = (number: number, text: string) => `<Rung Number="${number}" Type="N"><Text><![CDATA[${text}]]></Text></Rung>`;
const routine = (rungs: string) => `<Routine Name="Logic" Type="RLL"><RLLContent>${rungs}</RLLContent></Routine>`;
const parse = (programs: string, aois = '') => parseDocumentString(`<RSLogix5000Content SoftwareRevision="34.01" TargetType="Controller" TargetName="C"><Controller Name="C"><AddOnInstructionDefinitions>${aois}</AddOnInstructionDefinitions><Programs>${programs}</Programs></Controller></RSLogix5000Content>`);

describe('rungs that cannot be read completely', () => {
  it('names the program or the AOI, the routine and the rung in one warning per rung', () => {
    const result = parse(`<Program Name="Main"><Routines>${routine(rung(0, 'NOP();') + rung(1, 'XIC(A') + rung(2, 'XIC(B)] OTE(C;'))}</Routines></Program>`,
      `<AddOnInstructionDefinition Name="Valve"><Routines>${routine(rung(0, '[XIC(A)'))}</Routines></AddOnInstructionDefinition>`);
    expect(result.status).toBe('partial');
    expect(result.warnings?.filter(warning => warning.code === 'UNREADABLE_L5X_RUNG')).toEqual([
      { code: 'UNREADABLE_L5X_RUNG', message: 'Program Main routine Logic rung 1 cannot be read completely. Expected ")" before the end of instruction "XIC".',
        location: { path: '/RSLogix5000Content/Controller[1]/Programs[1]/Program[1]/Routines[1]/Routine[1]/RLLContent[1]/Rung[2]' } },
      { code: 'UNREADABLE_L5X_RUNG', message: expect.stringMatching(/^Program Main routine Logic rung 2 cannot be read completely\. Unexpected rung token "]"\./),
        location: { path: '/RSLogix5000Content/Controller[1]/Programs[1]/Program[1]/Routines[1]/Routine[1]/RLLContent[1]/Rung[3]' } },
      { code: 'UNREADABLE_L5X_RUNG', message: 'AOI Valve routine Logic rung 0 cannot be read completely. Expected "]" before the end of the rung.',
        location: { path: '/RSLogix5000Content/Controller[1]/AddOnInstructionDefinitions[1]/AddOnInstructionDefinition[1]/Routines[1]/Routine[1]/RLLContent[1]/Rung[1]' } },
    ]);
  });

  it('is complete without such a rung', () => {
    const result = parse(`<Program Name="Main"><Routines>${routine(rung(0, 'NOP();') + '<Rung Number="1" Type="N"/>')}</Routines></Program>`);
    expect(result.status).toBe('complete');
    expect(result.warnings?.map(warning => warning.code)).not.toContain('UNREADABLE_L5X_RUNG');
  });

  it('names the rung of a preview routine', async () => {
    const path = `${previewRoot}/Programs/P/Routines/Logic.xml`;
    const result = await loadRoutine(previewFiles({ [path]: routine(rung(0, 'NOP();') + rung(1, 'XIC(A')) }), path);
    expect(result.routine?.rungs).toHaveLength(2);
    expect(result.diagnostics).toContainEqual({ code: 'UNREADABLE_PREVIEW_RUNG', path,
      message: 'Routine Logic rung 1 cannot be read completely. Expected ")" before the end of instruction "XIC".' });
  });

  it('stops at branches that are nested too deep, and reads a long branch', () => {
    const deep = parseRungSyntax('['.repeat(50_000));
    expect(deep.diagnostics.map(issue => issue.code)).toContain('RLL_NESTING_LIMIT');
    expect(parseRungSyntax(`${'['.repeat(20)}NOP()${']'.repeat(20)};`).diagnostics).toEqual([]);
    expect(parseRungSyntax(`[${'NOP()'.repeat(130_000)}];`).instructions).toHaveLength(130_000);
  });
});
