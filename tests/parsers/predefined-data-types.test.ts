import { expectNoTypedChanges } from '../diff/expect-records';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createPredefinedDataTypes, withPredefinedDataTypes } from '../../src/data-types/predefined';
import { parseString, parseDocumentString, createTagResolver } from '../../src/parsers';
import { diffControllers } from '../../src/diff';
import type { NormalizedDataType } from '../../src/types';
import fingerprints from '../fixtures/data-types/pdf-catalog-fingerprints.json';

const source = readFileSync(join(__dirname, '../fixtures/l5x/data-type-catalog-v35.L5X'), 'utf8');
const emptyJSON = {
  serial_number: '', comm_path: 'Catalog', created_date: '', modified_date: '',
  data_types: [], tags: [], programs: [], aois: [], map_devices: [],
};

describe('Studio 5000 reference catalog', () => {
  it('preserves every PDF-derived definition, member order and field against the source fingerprints', () => {
    const catalog = createPredefinedDataTypes();
    expect(catalog).toHaveLength(169);
    expect(new Set(catalog.map((type) => type.name)).size).toBe(169);
    expect(catalog.filter((type) => type.resolution === 'Predefined')).toHaveLength(152);
    expect(catalog.filter((type) => type.category === 'String').map((type) => type.name))
      .toEqual(['STRING', 'STRING_16', 'STRING_32']);
    const rows = catalog.flatMap((type) => type.members);
    expect(rows).toHaveLength(4836);
    expect(rows.filter((member) => member.externalAccess === 'ReadOnly')).toHaveLength(79);
    expect(new Set(rows.map((member) => member.radix)))
      .toEqual(new Set(['Decimal', 'Float', 'Hex', 'Date/Time', 'NullType', 'Octal', 'ASCII']));

    for (const [name, count, fingerprint] of fingerprints) {
      const type = catalog.find((type) => type.name === name)!;
      expect(type.members, String(name)).toHaveLength(Number(count));
      const content = [type.name, type.sizeInBytes, type.category, type.members.map((member) => [
        member.name, member.dataType, member.dimensions, member.radix, member.externalAccess,
        Number(member.provenance![0].split('#page=')[1]),
      ])];
      expect(createHash('sha256').update(JSON.stringify(content)).digest('hex'), String(name))
        .toBe(fingerprint);
      for (const member of type.members) {
        expect(member.dimension).toBe(member.dimensions?.[0] ?? 0);
        expect(catalog.some((candidate) => candidate.name === member.dataType)).toBe(true);
      }
    }
    const files = new Set(catalog.flatMap((type) => type.provenance ?? [])
      .filter((entry) => entry.includes('SHA-256')).map((entry) => entry.split(' ')[0]));
    expect(files.size).toBe(164);
  });

  it('includes all printed atomic names and memberless MODULE without inventing sizes', () => {
    const atomic = createPredefinedDataTypes().filter((type) => type.resolution === 'Atomic');
    expect(atomic.map((type) => type.name).sort()).toEqual([
      'BOOL', 'DINT', 'DT', 'INT', 'LDT', 'LINT', 'LREAL', 'LTIME', 'MODULE', 'REAL',
      'SINT', 'TIME', 'TIME32', 'UDINT', 'UINT', 'ULINT', 'USINT',
    ].sort());
    expect(atomic.every((type) => !type.members.length && type.sizeInBytes === undefined)).toBe(true);
  });

  it('isolates nested members, dimensions and provenance between consumers', () => {
    const first = createPredefinedDataTypes().find((type) => type.name === 'STRING')!;
    first.members[1].dimensions![0] = 1;
    first.members[1].name = 'Changed';
    first.members[1].provenance!.push('changed');
    first.provenance!.push('changed');
    const second = createPredefinedDataTypes().find((type) => type.name === 'STRING')!;
    expect(second.members[1]).toMatchObject({ name: 'DATA', dimensions: [82], provenance: ['163.pdf#page=1'] });
    expect(second.provenance).not.toContain('changed');
  });

  it.each(['Declared', 'Inferred', 'Conflict'] as const)(
    'lets an exported %s layout override the entire bundled schema and reported size', (resolution) => {
      const exported: NormalizedDataType = {
        name: 'STRING', class: 'BuiltIn', resolution,
        members: [{ name: 'OnlyExportedMember', dataType: 'INT', dimension: 2, dimensions: [2] }],
        provenance: ['Tags/Actual'],
      };
      const result = withPredefinedDataTypes([exported]).find((type) => type.name === 'STRING')!;
      expect(result.members).toEqual(exported.members);
      expect(result.resolution).toBe(resolution);
      expect(result.sizeInBytes).toBeUndefined();
      expect(result.provenance).toEqual(['Tags/Actual']);
    }
  );

  it('keeps explicit empty declarations and unknown references, and preserves BIT compatibility', () => {
    const empty: NormalizedDataType = { name: 'TIMER', class: 'User', resolution: 'Declared', members: [] };
    const unknown: NormalizedDataType = { name: 'FUTURE_TYPE', class: 'Unknown', resolution: 'Unresolved', members: [] };
    const catalog = withPredefinedDataTypes([empty, unknown, { ...unknown, name: 'BIT' }]);
    expect(catalog.find((type) => type.name === 'TIMER')).toBe(empty);
    expect(catalog.find((type) => type.name === 'FUTURE_TYPE')).toBe(unknown);
    expect(catalog.find((type) => type.name === 'BIT')?.resolution).toBe('Atomic');
  });
});

describe('catalog integration', () => {
  it('preserves an exported empty structure instead of supplying bundled members', () => {
    const emptyTimer = source.replace(
      /<Structure DataType="TIMER">[\s\S]*?<\/Structure>/,
      '<Structure DataType="TIMER"/>'
    );
    const result = parseString(emptyTimer, 'l5x');
    expect(result.success).toBe(true);
    const timer = createTagResolver(result.data!).getDataType('TIMER')!;
    expect(timer.resolution).toBe('Inferred');
    expect(timer.members).toEqual([]);
    expect(timer.sizeInBytes).toBeUndefined();
    expect(timer.provenance).toContain('Tags/TimerValue');
  });

  it('exposes all predefined types in L5X and JSON without adding source declarations or resources', () => {
    const l5x = parseString(source, 'l5x').data!;
    const json = parseString(JSON.stringify(emptyJSON), 'json').data!;
    const expected = createPredefinedDataTypes().map((type) => type.name);
    for (const controller of [l5x, json]) {
      expect(controller.dataTypeCatalog?.map((type) => type.name)).toEqual(expect.arrayContaining(expected));
      expect(createTagResolver(controller).getDataType('AXIS_CIP_DRIVE')?.members).toHaveLength(782);
    }
    expect(l5x.dataTypes.map((type) => type.name)).toEqual(['PumpState', 'STRING_12']);
    expect(json.dataTypes).toEqual([]);
    const document = parseDocumentString(source, 'l5x').data!;
    expect(document.resources.filter((resource) => resource.kind === 'dataType')).toHaveLength(2);
    const withoutCatalog = { ...l5x, dataTypeCatalog: undefined };
    expectNoTypedChanges(diffControllers(withoutCatalog, l5x));
  });

  it('uses exported member types instead of catalog member types in L5X and JSON', () => {
    // Synthetic disagreement probes; not new Studio export compatibility evidence.
    const differentTimer = source.replace('Name="PRE" DataType="DINT"', 'Name="PRE" DataType="INT"');
    const l5x = parseString(differentTimer, 'l5x').data!;
    const timer = l5x.dataTypeCatalog!.find((type) => type.name === 'TIMER')!;
    expect(timer.members.map((member) => member.name)).toEqual(['PRE', 'ACC', 'EN']);
    expect(timer.members[0].dataType).toBe('INT');
    expect(timer.sizeInBytes).toBeUndefined();
    const input = { ...emptyJSON, data_types: [{
      name: 'TIMER', family: 'NoFamily', cls: 'ProductDefined',
      members: [{ name: 'Exported', data_type: 'INT', dimension: 0, radix: 'Hex', hidden: false, external_access: 'Read Only' }],
    }] };
    const json = parseString(JSON.stringify(input), 'json').data!;
    expect(json.dataTypeCatalog!.find((type) => type.name === 'TIMER')).toMatchObject({
      resolution: 'Declared', members: [{ name: 'Exported', dataType: 'INT', externalAccess: 'ReadOnly' }],
    });
    expect(json.dataTypeCatalog!.find((type) => type.name === 'TIMER')?.members).toHaveLength(1);
  });

  it('uses the same reference snapshot without gating input versions', () => {
    for (const version of ['17.00', '38.00', '99.00']) {
      const result = parseString(source.replace('35.01', version), 'l5x');
      expect(result.success).toBe(true);
      expect(result.data?.dataTypeCatalog?.find((type) => type.name === 'MESSAGE')?.resolution).toBe('Predefined');
    }
  });
});
