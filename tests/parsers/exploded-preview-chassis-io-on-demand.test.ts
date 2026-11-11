import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { indexExplodedPreview, loadExplodedPreviewRoutine } from '../../src';

const root = 'RSLogix5000Content';
const corpus = process.env.AB_SAMPLES_ROOT;
const examples = [
  { project: 'SynchLink_System_PowerFlex700S', operands: ['Local:2:O.DirectData[1]', 'Local:2:O.DirectData[0]'], types: ['DINT', 'DINT'], modules: ['Synch'] },
  { project: 'IF4FXOF2F_GenericProfileExample', operands: ['Local:15:C.RealTimeSample', 'Local:13:C.Data[4]', 'Local:15:O', 'Local:13:O.Data[0]', 'Local:13:I'], types: ['REAL', 'SINT', 'AB:1756_IF4FXOF2F:O:0', 'SINT', 'AB:1756_MODULE_SINT_386Bytes:I:0'], modules: ['hsa_config_source', 'archiving_generic'] },
  { project: 'SOE_Module_FIFOExtract', operands: ['Local:2:I', 'Local:2:O.EventAck', 'Local:3:I', 'Local:3:O.EventAck', 'remote_enbt:2:I', 'remote_enbt:2:O.EventAck'], types: ['AB:1756_SOE_FIFO:I:0', 'DINT', 'AB:1756_SOE_FIFO:I:0', 'DINT', 'AB:1756_SOE_FIFO:I:0', 'DINT'], modules: ['SOE_Breakers_BankC', 'SOE_Breakers_BankD', 'SOE_Breakers_BankA'] },
];

function fixture(project: string) {
  const directory = join(corpus!, 'ACD files/v34', `${project}.preview`);
  const entries = readdirSync(directory, { recursive: true, withFileTypes: true }).filter(item => item.isFile()).map(item => join(item.parentPath, item.name)).map(path => ({ path: relative(directory, path), sizeBytes: statSync(path).size }));
  const reads: string[] = [];
  const source = { entries, async readBytes(path: string, range: { offset: number; length: number }) {
    reads.push(path);
    return readFileSync(join(directory, path)).subarray(range.offset, range.offset + range.length);
  } };
  return { source, reads };
}

describe.skipIf(!corpus)('native chassis module references', () => {
  it.each(examples)('resolves canonical physical module names in $project', async ({ project, operands, types, modules }) => {
    const { source, reads } = fixture(project);
    const index = await indexExplodedPreview(source);
    expect(index.diagnostics).toEqual([]);
    reads.length = 0;
    const results = [];
    for (const owner of index.programs) for (const routine of owner.routines) {
      if (routine.type === 'RLL') results.push(await loadExplodedPreviewRoutine(source, index, routine.id));
    }
    const references = results.flatMap(result => result.references);
    for (let position = 0; position < operands.length; position++) {
      const reference = references.find(item => item.operand === operands[position]);
      expect(reference, operands[position]).toBeDefined();
      expect(reference?.dataType, operands[position]).toBe(types[position]);
      expect(reference?.declaration?.moduleTag?.moduleName).toBeDefined();
    }
    const moduleReads = new Set(reads.filter(path => path.includes('/Modules/')));
    expect(moduleReads).toEqual(new Set(modules.map(name => `${root}/Modules/${name}.xml`)));
    expect(results.flatMap(result => result.diagnostics).filter(item => operands.some(operand => item.message.includes(operand)))).toEqual([]);
  });

  it('indexes the original CompactLogix physical bus addresses', async () => {
    const { source } = fixture('CompactLogix_IO_Example');
    const index = await indexExplodedPreview(source);
    expect(index.diagnostics).toEqual([]);
    expect(index.declarations.filter(item => item.moduleTag).map(item => item.name).sort()).toEqual([
      'Local:1:C', 'Local:1:I', 'Local:1:O', 'Local:2:C', 'Local:2:I', 'Local:2:O', 'Local:3:C', 'Local:3:I',
    ]);
  });
});
