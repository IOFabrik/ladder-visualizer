import { describe, expect, it } from 'vitest';
import { loadExplodedPreviewDeclaration, type ExplodedPreviewDeclaration } from '../../src';
import { element, encode, fixture, indexed, oracle, ownerPath, root } from './selected-declaration-fixtures';

const select = (declarations: readonly ExplodedPreviewDeclaration[], name: string, scope?: string) => declarations.find(item => item.name === name && (!scope || item.scope === scope))!;
const parameterOwner = ownerPath('ProgramParamsV33');
const parameterXml = element(fixture('program-parameters-v33'), 'Program', 'ProgramParamsV33');

describe('selected exploded-preview declaration loading', () => {
  it.each([33, 34, 35])('retains all existing standalone tag values, force data, flags, and comments in v%i', async version => {
    const xml = fixture(`tag-values-v${version}`);
    const expected = oracle(xml);
    const files = Object.fromEntries(expected.tags.map(tag => [`${root}/Tags/${tag.name}.xml`, element(xml, 'Tag', tag.name)]));
    const input = await indexed(files, `${version}.00`);
    for (const tag of expected.tags) {
      input.reads.length = 0;
      const declaration = select(input.index.declarations, tag.name);
      const result = await loadExplodedPreviewDeclaration(input.source, input.index, declaration);
      expect(result.model).toEqual({ kind: 'tag', value: tag });
      expect(result.declaration).toBe(declaration);
      expect(result.sourcePath).toBe(declaration.sourcePath);
      expect(result.ownerName).toBeUndefined();
      expect(input.reads).toEqual([declaration.sourcePath]);
      expect(input.projections).toEqual([]);
    }
  });

  it('retains a detached program tag and its actual owning file and scope', async () => {
    const xml = fixture('tag-values-v35');
    const path = `${root}/Programs/TagProgram/Tags/ProgramFlag.xml`;
    const input = await indexed({ [ownerPath('TagProgram')]: '<Program Name="TagProgram"><Tags/></Program>', [path]: element(xml, 'Tag', 'ProgramFlag') });
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, select(input.index.declarations, 'ProgramFlag'));
    expect(result.model).toEqual({ kind: 'tag', value: oracle(xml).programs[0].tags[0] });
    expect(result.ownerName).toBe('TagProgram');
    expect(result.sourcePath).toBe(path);
    expect(input.reads).toEqual([path]);
  });

  it('uses one selected inline program tag projection without transferring other values', async () => {
    const selected = element(fixture('tag-values-v35'), 'Tag', 'ProgramFlag');
    const path = ownerPath('P');
    const input = await indexed({ [path]: `<Program Name="P"><Tags>${selected}<Tag Name="Other" DataType="DINT"><Data Format="L5K"><![CDATA[${'unrelated value '.repeat(100000)}]]></Data></Tag></Tags></Program>` });
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, select(input.index.declarations, 'ProgramFlag'));
    expect(result.model).toMatchObject({ kind: 'tag', value: { name: 'ProgramFlag', scope: 'Program', programName: 'P', value: 1 } });
    expect(result.sourcePath).toBe(path);
    expect(result.declaration?.inline).toBe(true);
    expect(input.reads).toEqual([]);
    expect(input.projections).toEqual([{ path, kind: 'tag', name: 'ProgramFlag', maxBytes: 8 * 1024 * 1024 }]);
    expect(JSON.stringify(result)).not.toContain('unrelated value');
  });

  it.each([33, 34, 35])('retains existing program parameter and local models in v%i', async version => {
    for (const [family, ownerName, modelKind, collection] of [
      ['program-parameters', `ProgramParamsV${version}`, 'programParameter', 'parameters'],
      ['program-local-tags', 'ProgramLocals', 'programLocalTag', 'localTags'],
    ] as const) {
      const xml = fixture(`${family}-v${version}`);
      const program = oracle(xml).programs[0];
      const path = ownerPath(ownerName);
      const input = await indexed({ [path]: element(xml, 'Program', ownerName) }, `${version}.00`);
      for (const value of program[collection]) {
        input.projections.length = 0;
        const result = await loadExplodedPreviewDeclaration(input.source, input.index, select(input.index.declarations, value.name));
        expect(result.model).toEqual({ kind: modelKind, value });
        expect(result.ownerName).toBe(ownerName);
        expect(result.sourcePath).toBe(path);
        expect(input.reads).toEqual([]);
        expect(input.projections).toEqual([{ path, kind: modelKind === 'programParameter' ? 'parameter' : 'localTag', name: value.name, maxBytes: 8 * 1024 * 1024 }]);
      }
    }
  });

  it.each([33, 34, 35])('retains existing AOI parameter/local optional flags and comments in v%i', async version => {
    const xml = fixture(`aoi-interface-metadata-v${version}`);
    const aoi = oracle(xml).aois[0];
    const path = ownerPath(aoi.name, 'aoi');
    const input = await indexed({ [path]: element(xml, 'AddOnInstructionDefinition', aoi.name) }, `${version}.00`);
    for (const [kind, values] of [['aoiParameter', aoi.parameters], ['aoiLocalTag', aoi.localTags]] as const) {
      for (const value of values) {
        input.projections.length = 0;
        const result = await loadExplodedPreviewDeclaration(input.source, input.index, select(input.index.declarations, value.name));
        expect(result.model).toEqual({ kind, value });
        expect(result.ownerName).toBe(aoi.name);
        expect(result.sourcePath).toBe(path);
        expect(input.reads).toEqual([]);
        expect(input.projections).toHaveLength(1);
      }
    }
  });

  it('retains v17 AOI scalar, raw, repeated, array, and structured default representations', async () => {
    const xml = fixture('aoi-defaults-v17');
    const aoi = oracle(xml).aois[0];
    const path = ownerPath(aoi.name, 'aoi');
    const input = await indexed({ [path]: element(xml, 'AddOnInstructionDefinition', aoi.name) }, '17.00');
    for (const [kind, values] of [['aoiParameter', aoi.parameters], ['aoiLocalTag', aoi.localTags]] as const) {
      for (const value of values) {
        const result = await loadExplodedPreviewDeclaration(input.source, input.index, select(input.index.declarations, value.name));
        expect(result.model).toEqual({ kind, value });
      }
    }
    expect(input.reads).toEqual([]);
  });

  it.each([33, 34, 35])('retains data type headers and exact member semantics in v%i', async version => {
    const xml = fixture(`datatype-v${version}`);
    const type = oracle(xml).dataTypes.find(value => value.name === (version === 35 ? 'FixtureType' : `FixtureTypeV${version}`))!;
    const path = `${root}/DataTypes/${type.name}.xml`;
    const input = await indexed({ [path]: element(xml, 'DataType', type.name) }, `${version}.00`);
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, select(input.index.declarations, type.name));
    expect(result.model).toEqual({ kind: 'dataType', value: type });
    expect(result.sourcePath).toBe(path);
    expect(input.reads).toEqual([path]);
  });

  it('keeps a preserved unsupported encoding usable with explicit partial coverage', async () => {
    const xml = fixture('tag-unsupported-v33');
    const path = `${root}/Tags/UnsupportedTag.xml`;
    const input = await indexed({ [path]: element(xml, 'Tag', 'UnsupportedTag') });
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.index.declarations[0]);
    expect(result.model).toEqual({ kind: 'tag', value: oracle(xml).tags[0] });
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'PARTIAL_PREVIEW_DECLARATION', path }));
  });

  it.each([
    ['Tag', '<Tag Name="Value" DataType="DINT"><Data Format="Decorated"><VendorValue Secret="3"/></Data></Tag>'],
    ['Tag', '<Tag Name="Value" DataType="DINT"><Data Format="Decorated"><Structure DataType="Custom"><VendorMember Name="OldMember" Value="3"/></Structure></Data></Tag>'],
    ['DataType', '<DataType Name="Value" Family="NoFamily" Class="User"><Members><VendorMember Name="OldMember" DataType="DINT"/></Members></DataType>'],
  ])('keeps unsupported %s value/member bodies out of empty normalized models', async (kind, xml) => {
    const path = `${root}/${kind === 'Tag' ? 'Tags' : 'DataTypes'}/Value.xml`;
    const input = await indexed({ [path]: xml });
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.index.declarations[0]);
    expect(result.model).toBeUndefined();
    expect(result.sourcePath).toBe(path);
    expect(result.diagnostics.length).toBeGreaterThan(0);
  });

  it('retains canonical index metadata and maps unmodeled header fields to the actual original', async () => {
    const path = `${root}/Tags/Value.xml`;
    const input = await indexed({ [path]: '<Tag Name="Value" TagType="Base" DataType="DINT" VendorField="  preserve &amp; spaces  "><Data Format="L5K">2</Data></Tag>' });
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.index.declarations[0]);
    expect(result.declaration).toBe(input.index.declarations[0]);
    expect(result.sourcePath).toBe(path);
    expect(input.files[result.sourcePath!]).toContain('VendorField="  preserve &amp; spaces  "');
    expect(result.model).toMatchObject({ kind: 'tag', value: { name: 'Value', value: 2 } });
  });

  it('retains supported motion/message attribute values without incorrectly marking them undecoded', async () => {
    const xml = fixture('configuration/motion-message-v34');
    const expected = oracle(xml);
    const input = await indexed(Object.fromEntries(expected.tags.map(tag => [`${root}/Tags/${tag.name}.xml`, element(xml, 'Tag', tag.name)])));
    for (const tag of expected.tags) {
      const result = await loadExplodedPreviewDeclaration(input.source, input.index, select(input.index.declarations, tag.name));
      expect(result.model).toEqual({ kind: 'tag', value: tag });
      expect(result.diagnostics).toEqual([]);
    }
  });

  it('does not read a shared owner when the selected projection hook is unavailable', async () => {
    const input = await indexed({ [parameterOwner]: parameterXml });
    delete input.source.readXmlDeclaration;
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.index.declarations[0]);
    expect(result.model).toBeUndefined();
    expect(result.sourcePath).toBe(parameterOwner);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNREADABLE_PREVIEW_DECLARATION', path: parameterOwner }));
    expect(input.reads).toEqual([]);
  });

  it.each(['malformed', 'wrong owner', 'wrong name', 'wrong kind', 'duplicate', 'unrelated declaration', 'namespace', 'nested namespace', 'protected', 'oversized', 'unreadable'])(
    'publishes no model for a %s selected projection', async failure => {
      const input = await indexed({ [parameterOwner]: parameterXml });
      input.source.readXmlDeclaration = async () => {
        if (failure === 'unreadable') throw new Error('Unavailable projection');
        if (failure === 'oversized') return new Uint8Array(8 * 1024 * 1024 + 1);
        if (failure === 'malformed') return encode('<Program>');
        const tag = failure === 'wrong kind' ? 'LocalTag' : 'Parameter';
        const parameter = failure === 'protected' ? '<Parameter Name="Setpoint" DataType="REAL" Usage="Input"><EncodedData>opaque</EncodedData></Parameter>'
          : `<${tag} Name="${failure === 'wrong name' ? 'Wrong' : 'Setpoint'}" DataType="REAL" Usage="Input">${failure === 'nested namespace' ? '<DefaultData xmlns="urn:foreign" Format="L5K">4</DefaultData>' : ''}</${tag}>`;
        return encode(`<Program Name="${failure === 'wrong owner' ? 'Wrong' : 'ProgramParamsV33'}"${failure === 'namespace' ? ' xmlns="urn:foreign"' : ''}><Parameters>${parameter}${failure === 'duplicate' ? parameter : failure === 'unrelated declaration' ? '<Parameter Name="Other" DataType="DINT" Usage="Input"/>' : ''}</Parameters></Program>`);
      };
      const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.index.declarations[0]);
      expect(result.model).toBeUndefined();
      expect(result.diagnostics.length).toBeGreaterThan(0);
      expect(input.reads).toEqual([]);
    },
  );

  it('does not normalize missing or malformed standalone data as an empty declaration', async () => {
    const path = `${root}/Tags/Counter.xml`;
    const input = await indexed({ [path]: '<Tag Name="Counter" DataType="DINT"/>' });
    input.source.readBytes = async () => { throw new Error('Missing captured bytes'); };
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.index.declarations[0]);
    expect(result.model).toBeUndefined();
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNREADABLE_PREVIEW_DECLARATION', path }));
  });

  it('refuses unavailable indexes and unknown or ambiguous selected identities without reading bodies', async () => {
    const input = await indexed({ [parameterOwner]: parameterXml });
    const selected = input.index.declarations[0];
    for (const index of [
      { ...input.index, available: false },
      { ...input.index, declarations: [] },
      { ...input.index, declarations: [selected, selected] },
    ]) {
      const result = await loadExplodedPreviewDeclaration(input.source, index, selected);
      expect(result.model).toBeUndefined();
      expect(result.diagnostics.length).toBeGreaterThan(0);
    }
    expect(input.reads).toEqual([]);
    expect(input.projections).toEqual([]);
  });

  it('keeps module-generated tags unavailable without requesting a body or inventing I/O values', async () => {
    const path = `${root}/Modules/Physical.xml`;
    const input = await indexed({ [path]: '<Module Name="Physical" ParentModule="Local"><Ports><Port Type="ICP" Address="2" Upstream="true"/></Ports><Communications><Connections><Connection Name="Standard"><InputTag DataType="AB:Input:I:0"/></Connection></Connections></Communications></Module>' });
    expect(input.index.declarations[0].moduleTag).toBeDefined();
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.index.declarations[0]);
    expect(result.model).toBeUndefined();
    expect(result.sourcePath).toBe(path);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNSUPPORTED_PREVIEW_DECLARATION', path }));
    expect(input.reads).toEqual([]);
    expect(input.projections).toEqual([]);
  });

  it('cancels a pending selected projection before publishing a model', async () => {
    const input = await indexed({ [parameterOwner]: parameterXml });
    const controller = new AbortController();
    let started!: () => void;
    const pending = new Promise<void>(resolve => { started = resolve; });
    input.source.readXmlDeclaration = () => { started(); return new Promise(() => {}); };
    const result = loadExplodedPreviewDeclaration(input.source, input.index, input.index.declarations[0], { signal: controller.signal });
    await pending;
    controller.abort();
    const cancelled = await result;
    expect(cancelled.model).toBeUndefined();
    expect(cancelled.diagnostics).toContainEqual(expect.objectContaining({ code: 'PARSE_CANCELLED' }));
  });

  it('preserves selected values and other member definitions when datatype context is malformed', async () => {
    const path = `${root}/Tags/Value.xml`;
    const brokenPath = `${root}/DataTypes/Broken.xml`;
    const goodPath = `${root}/DataTypes/Good.xml`;
    const input = await indexed({
      [path]: '<Tag Name="Value" TagType="Base" DataType="Custom"><Data Format="Decorated"><Structure DataType="Custom"><DataValueMember Name="Count" DataType="DINT" Radix="Decimal" Value="42"/></Structure></Data></Tag>',
      [`${root}/DataTypes/Custom.xml`]: '<DataType Name="Custom"><Members><Member Name="Broken" DataType="Broken"/><Member Name="Good" DataType="Good"/></Members></DataType>',
      [brokenPath]: '<DataType Name="Broken"><Members></DataType>',
      [goodPath]: '<DataType Name="Good"><Members><Member Name="Count" DataType="DINT"/></Members></DataType>',
    });
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, select(input.index.declarations, 'Value'));
    expect(result.model).toMatchObject({ kind: 'tag', value: { name: 'Value', data: [{ values: [{
      kind: 'structure', members: [{ name: 'Count', value: '42' }],
    }] }] } });
    expect(result.dataTypeCatalog?.map(type => type.name)).toEqual(['Custom', 'Good', 'DINT']);
    expect(result.diagnostics).toEqual([expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_DATATYPE_CONTEXT' })]);
    expect(input.reads).toEqual([path, `${root}/DataTypes/Custom.xml`, brokenPath, goodPath]);
    expect(result.sourcePath).toBe(path);
  });

  it.each(['node limit', 'cancellation'])('still discards selected values on a datatype context %s', async failure => {
    const path = `${root}/Tags/Value.xml`;
    const typePath = `${root}/DataTypes/Custom.xml`;
    const input = await indexed({
      [path]: '<Tag Name="Value" TagType="Base" DataType="Custom"/>',
      [typePath]: '<DataType Name="Custom"><Members><Member Name="Count" DataType="DINT"/></Members></DataType>',
    });
    const controller = new AbortController();
    const readBytes = input.source.readBytes;
    input.source.readBytes = async (file, range) => {
      if (file === typePath && failure === 'cancellation') controller.abort();
      return readBytes(file, range);
    };
    const result = await loadExplodedPreviewDeclaration(input.source, input.index, select(input.index.declarations, 'Value'), {
      signal: controller.signal, ...(failure === 'node limit' ? { resourceLimits: { maxXmlNodes: 3 } } : {}),
    });
    expect(result.model).toBeUndefined();
    expect(result.diagnostics).toContainEqual(expect.objectContaining({
      code: failure === 'node limit' ? 'XML_NODE_LIMIT_EXCEEDED' : 'PARSE_CANCELLED',
    }));
    expect(input.reads).toContain(typePath);
  });

  it('honors selected XML depth and byte budgets without publishing an empty model', async () => {
    for (const limits of [{ maxXmlDepth: 2 }, { maxSourceBytes: 16 }]) {
      const input = await indexed({ [parameterOwner]: parameterXml });
      const result = await loadExplodedPreviewDeclaration(input.source, input.index, input.index.declarations[0], { resourceLimits: limits });
      expect(result.model).toBeUndefined();
      expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: expect.stringMatching(/LIMIT_EXCEEDED$/) }));
      expect(input.reads).toEqual([]);
    }
  });
});
