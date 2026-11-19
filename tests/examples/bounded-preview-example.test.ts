import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const example = fileURLToPath(new URL('../../examples/exploded-preview.ts', import.meta.url));

it('imports the named bounded example without running the standalone folder parser', () => {
  const script = `
    const { pathToFileURL } = await import('node:url');
    const { inspectVerifiedPreviewPair } = await import(pathToFileURL(process.argv[2]).href);
    const root = 'RSLogix5000Content';
    const path = root + '/Tags/Count.xml';
    const encode = text => new TextEncoder().encode(text);
    function captured(value) {
      // Authored immutable bytes are the verified input for this consumer test.
      const files = new Map([
        [root + '/export-options.yaml', encode('schema_version: 2\\nserialization_format: Xml\\nxml_attribute_per_line: false\\nomit_export_date: true\\nunsafe_skip_dependency_check: false\\n')],
        [root + '/' + root + '.xml', encode('<RSLogix5000Content SoftwareRevision="35.01"><Controller Name="C" ProcessorType="1756-L73"><Tags/><Programs/><AddOnInstructionDefinitions/><DataTypes/><Modules/><Tasks/></Controller></RSLogix5000Content>')],
        [path, encode('<Tag Name="Count" TagType="Base" DataType="DINT"><Data Format="Decorated"><DataValue DataType="DINT" Radix="Decimal" Value="' + value + '"/></Data></Tag>')],
      ]);
      return {
        entries: [...files].map(([path, bytes]) => ({ path, sizeBytes: bytes.length })),
        async readBytes(path, { offset, length }) { return files.get(path).slice(offset, offset + length); },
        async readXmlHeader(path) { return encode(new TextDecoder().decode(files.get(path)).match(/^<[^>]+>/)[0]); },
      };
    }
    const result = await inspectVerifiedPreviewPair({ identity: 'authored-captured-pair',
      previous: captured('100'), current: captured('200'), files: [{ path, status: 'modified' }], selectedPath: path });
    const entry = result.selected.entries[0];
    process.stdout.write(JSON.stringify({ state: result.selected.state, source: result.subjects[0].source,
      previous: entry.previous.declaration.model.value.data[0].values[0].value,
      current: entry.current.declaration.model.value.data[0].values[0].value }));
  `;
  const result = spawnSync(process.execPath, ['--experimental-strip-types', '--input-type=module', '--eval', script, 'bounded-example-consumer', example],
    { encoding: 'utf8', timeout: 20_000 });
  expect(result.status, result.stderr).toBe(0);
  expect(JSON.parse(result.stdout)).toEqual({ state: 'changed', source: 'different', previous: '100', current: '200' });
});
