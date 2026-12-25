import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { indexExplodedPreview, loadExplodedPreviewRoutine, type VerifiedExplodedPreviewSource } from '../../src';
import cases from '../fixtures/exploded-preview/fbd-context/cases.json';
import { parseController } from '../parse-controller';

const root = 'RSLogix5000Content';
const programPath = `${root}/Programs/ProcessSimulation/Routines/MainFBD.xml`;
const otherPath = `${root}/Programs/Other/Routines/MainFBD.xml`;
const aoiPath = `${root}/AddOnInstructionDefinitions/ZValve/Routines/Logic.xml`;
const ownerPath = `${root}/AddOnInstructionDefinitions/ZValve/ZValve.xml`;
const schemaLimit = 256 * 1024;
const encode = (text: string) => new TextEncoder().encode(text);
const stripValues = (text: string) => text.replace(/\sValue="[^"]*"/g, '');

function preview(files: Record<string, string>, projected = true) {
  const bytes = new Map(Object.entries(files).map(([path, text]) => [path, encode(text)]));
  const reads: string[] = [];
  const schemas: { path: string; kind: string; name: string; maxBytes: number }[] = [];
  const source: VerifiedExplodedPreviewSource = {
    entries: [...bytes].map(([path, value]) => ({ path, sizeBytes: value.length })),
    async readBytes(path, range) {
      reads.push(path);
      const value = bytes.get(path);
      if (!value || range.offset + range.length > value.length) throw new Error('Unreadable fixture range');
      return value.slice(range.offset, range.offset + range.length);
    },
    ...(projected ? { async readXmlDeclarationSchema(path: string, kind: 'tag' | 'localTag' | 'parameter', name: string, maxBytes: number) {
      schemas.push({ path, kind, name, maxBytes });
      const text = files[path];
      if (!text) throw new Error('Missing schema');
      if (kind === 'tag') return encode(stripValues(text));
      const selected = text.match(new RegExp(`<LocalTag\\b[^>]*Name="${name}"[^>]*>[\\s\\S]*?<\\/LocalTag>`));
      const opening = text.match(/^<AddOnInstructionDefinition\b[^>]*>/)?.[0];
      if (!selected || !opening) throw new Error('Missing inline schema');
      return encode(`${opening}<LocalTags>${stripValues(selected[0])}</LocalTags></AddOnInstructionDefinition>`);
    } } : {}),
  };
  return { source, reads, schemas };
}

const fixture = (id: string) => cases.find(test => test.id === id)!.files;
const oracle = (id: string) => parseController(readFileSync(new URL(`../fixtures/exploded-preview/fbd-context/oracles/${id}.L5X`, import.meta.url), 'utf8')).data!;

describe('selected exploded-preview FBD loading', () => {
  it.each([17, 33, 34, 35])('preserves existing static FBD semantics for software v%i', async major => {
    const xml = readFileSync(new URL(`../fixtures/l5x/fbd-v${major === 17 ? 33 : major}.L5X`, import.meta.url), 'utf8');
    const expected = parseController(xml).data!.programs[0];
    const routineXml = xml.match(/<Routine\b[\s\S]*?<\/Routine>/)![0];
    const path = `${root}/Programs/P/Routines/Logic.xml`;
    const files = {
      [`${root}/export-options.yaml`]: fixture('level-context')[`${root}/export-options.yaml`],
      [`${root}/RSLogix5000Content.xml`]: `<RSLogix5000Content SoftwareRevision="${major}.01"><Controller Name="Fixture" ProcessorType="1756-L73"><Programs/></Controller></RSLogix5000Content>`,
      [`${root}/Programs/P/P.xml`]: '<Program Name="P"><Routines/></Program>',
      [path]: routineXml,
    };
    const { source, reads, schemas } = preview(files);
    const index = await indexExplodedPreview(source);
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, path);
    expect(result.routine?.fbd).toEqual(expected.routines[0].fbd);
    expect(result.routine?.type).toBe('FBD');
    expect(reads).toEqual([path]);
    expect(schemas).toEqual([]);
  });

  it('loads only selected program Block schemas and matches the native program scope', async () => {
    const { source, reads, schemas } = preview(fixture('level-context'));
    const index = await indexExplodedPreview(source);
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, programPath);
    expect(result.routine?.fbd).toEqual(oracle('level-context').programs.find(program => program.name === 'ProcessSimulation')!.routines[0].fbd);
    expect(result.routine?.fbd?.diagnostics).toEqual([]);
    expect(reads).toEqual([programPath]);
    expect(schemas).toEqual([
      { path: `${root}/Programs/ProcessSimulation/Tags/SharedBlock.xml`, kind: 'tag', name: 'SharedBlock', maxBytes: schemaLimit },
      { path: `${root}/Programs/ProcessSimulation/Tags/LimitBlock.xml`, kind: 'tag', name: 'LimitBlock', maxBytes: schemaLimit },
    ]);
    expect(result.references).toEqual(expect.arrayContaining([
      expect.objectContaining({ operand: 'FlowInput', dataType: 'REAL' }),
      expect.objectContaining({ operand: 'SharedBlock', dataType: 'FBD_MATH' }),
      expect.objectContaining({ operand: 'FinalOutput', dataType: 'REAL' }),
    ]));

    reads.length = 0;
    schemas.length = 0;
    const other = await loadExplodedPreviewRoutine(source, index, otherPath);
    expect(other.routine?.fbd).toEqual(oracle('level-context').programs.find(program => program.name === 'Other')!.routines[0].fbd);
    expect(schemas.map(item => item.path)).toEqual([`${root}/Programs/Other/Tags/SharedBlock.xml`]);
  });

  it('uses indexed AOI interfaces and one selected inline default schema without unrelated values', async () => {
    const original = fixture('aoi-context');
    const extra = `<LocalTag Name="Unrelated" DataType="DINT"><DefaultData><![CDATA[${'unrelated value '.repeat(100000)}]]></DefaultData></LocalTag>`;
    const files = { ...original, [ownerPath]: original[ownerPath].replace('</LocalTags>', `${extra}</LocalTags>`) };
    const { source, reads, schemas } = preview(files);
    const index = await indexExplodedPreview(source);
    reads.length = 0;
    const program = await loadExplodedPreviewRoutine(source, index, programPath);
    expect(program.routine?.fbd).toEqual(oracle('aoi-context').programs.find(item => item.name === 'ProcessSimulation')!.routines[0].fbd);
    expect(reads).toEqual([programPath]);
    expect(schemas.map(item => item.path)).toEqual([`${root}/Programs/ProcessSimulation/Tags/SharedBlock.xml`]);
    reads.length = 0;
    schemas.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, aoiPath);
    expect(result.routine?.fbd).toEqual(oracle('aoi-context').aois.find(item => item.name === 'ValveAOI')!.routines[0].fbd);
    expect(result.routine?.fbd?.diagnostics).toEqual([]);
    expect(reads).toEqual([aoiPath]);
    expect(schemas).toEqual([{ path: ownerPath, kind: 'localTag', name: 'SharedBlock', maxBytes: schemaLimit }]);
  });

  it('finds the tag of a Block and a called AOI that are written in another letter case', async () => {
    const files = { ...fixture('aoi-context') };
    files[programPath] = files[programPath].replace('Operand="SharedBlock"', 'Operand="SHAREDBLOCK"').replace('Name="ValveAOI"', 'Name="valveaoi"');
    const load = async (extra: Record<string, string> = {}) => {
      const { source, schemas } = preview({ ...files, ...extra });
      return { ...await loadExplodedPreviewRoutine(source, await indexExplodedPreview(source), programPath), schemas };
    };
    const kinds = oracle('aoi-context').programs.find(item => item.name === 'ProcessSimulation')!.routines[0].fbd!.sheets[0].elements.map(item => item.kind);
    const { routine, schemas } = await load();
    expect(routine?.fbd?.diagnostics).toEqual([]);
    expect(routine?.fbd?.sheets[0].elements.map(item => item.kind)).toEqual(kinds);
    expect(schemas).toEqual([{ path: `${root}/Programs/ProcessSimulation/Tags/SharedBlock.xml`, kind: 'tag', name: 'SharedBlock', maxBytes: schemaLimit }]);

    const tagPath = `${root}/Programs/ProcessSimulation/Tags/SharedBlock.xml`;
    const twice = await load({ [`${root}/Programs/ProcessSimulation/Tags/Second.xml`]: files[tagPath].replace('Name="SharedBlock"', 'Name="sharedblock"') });
    expect(twice.routine?.fbd?.diagnostics).toContainEqual(expect.objectContaining({ code: 'FBD_AMBIGUOUS_BLOCK_OPERAND' }));
    expect(twice.schemas).toEqual([]);
  });

  it('keeps unavailable Block schemas partial without reading tag values or borrowing controller scope', async () => {
    const { source, reads } = preview(fixture('level-context'), false);
    const index = await indexExplodedPreview(source);
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, programPath);
    expect(result.routine?.type).toBe('FBD');
    expect(result.routine?.fbd?.sheets[0].elements.filter(item => item.kind === 'placeholder')).toHaveLength(2);
    expect(result.diagnostics).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'UNREADABLE_PREVIEW_FBD_SCHEMA', path: `${root}/Programs/ProcessSimulation/Tags/SharedBlock.xml` }),
    ]));
    expect(reads).toEqual([programPath]);
  });

  it('retains a known FBD local schema with an incomplete AOI parameter interface', async () => {
    const files = { ...fixture('aoi-context') };
    files[ownerPath] = files[ownerPath].replace('</Parameters>', '<Parameter DataType="BOOL" Usage="Input"/></Parameters>');
    const { source, reads, schemas } = preview(files);
    const index = await indexExplodedPreview(source);
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, aoiPath);
    expect(result.routine?.fbd).toEqual(oracle('aoi-context').aois.find(item => item.name === 'ValveAOI')!.routines[0].fbd);
    expect(reads).toEqual([aoiPath]);
    expect(schemas).toEqual([{ path: ownerPath, kind: 'localTag', name: 'SharedBlock', maxBytes: schemaLimit }]);
  });

  it('retains each sheet and resolves referenced UDT members without reading their tag values', async () => {
    const original = fixture('level-context');
    const files = {
      ...original,
      [programPath]: original[programPath].replace('</FBDContent>', '<Sheet Number="2"><IRef ID="0" X="20" Y="20" Operand="MemberTag.Member"/><ORef ID="1" X="200" Y="20" Operand="FinalOutput"/><Wire FromID="0" ToID="1"/></Sheet></FBDContent>'),
      [`${root}/Programs/ProcessSimulation/Tags/MemberTag.xml`]: '<Tag Name="MemberTag" DataType="Custom"><Data Format="Decorated"><Structure DataType="Custom"><DataValueMember Name="Member" DataType="REAL" Value="confidential"/></Structure></Data></Tag>',
      [`${root}/DataTypes/Custom.xml`]: '<DataType Name="Custom"><Members><Member Name="Member" DataType="REAL"/></Members></DataType>',
    };
    const { source, reads, schemas } = preview(files);
    const index = await indexExplodedPreview(source);
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, programPath);
    expect(result.routine?.fbd?.sheets.map(sheet => sheet.number)).toEqual([
      { source: 'declared', value: '1' }, { source: 'declared', value: '2' },
    ]);
    expect(result.routine?.fbd?.sheets[1].connections).toMatchObject([{ from: { elementId: '0' }, to: { elementId: '1' } }]);
    expect(result.references).toContainEqual(expect.objectContaining({ operand: 'MemberTag.Member', dataType: 'REAL' }));
    expect(reads).toEqual([programPath, `${root}/DataTypes/Custom.xml`]);
    expect(schemas.map(item => item.name)).toEqual(['SharedBlock', 'LimitBlock']);
    expect(JSON.stringify(result)).not.toContain('confidential');
  });

  it('keeps duplicate Block declarations ambiguous without borrowing a lower scope', async () => {
    const original = fixture('level-context');
    const files = { ...original,
      [`${root}/Programs/ProcessSimulation/Tags/Duplicate.xml`]: original[`${root}/Programs/ProcessSimulation/Tags/SharedBlock.xml`],
    };
    const { source, reads, schemas } = preview(files);
    const index = await indexExplodedPreview(source);
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, programPath);
    expect(result.routine?.fbd?.diagnostics).toContainEqual(expect.objectContaining({ code: 'FBD_AMBIGUOUS_BLOCK_OPERAND' }));
    expect(result.routine?.fbd?.sheets[0].elements.find(element => element.id === '2')?.kind).toBe('placeholder');
    expect(schemas.map(item => item.name)).toEqual(['LimitBlock']);
    expect(reads).toEqual([programPath]);
  });

  it('does not borrow an unavailable AOI identity from its filename', async () => {
    const original = fixture('aoi-context');
    const files: Record<string, string> = { ...original,
      [`${root}/AddOnInstructionDefinitions/ValveAOI/ValveAOI.xml`]: original[ownerPath].replace(' Name="ValveAOI"', ''),
    };
    delete files[ownerPath];
    delete files[aoiPath];
    const { source, reads } = preview(files);
    const index = await indexExplodedPreview(source);
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, programPath);
    expect(result.routine?.fbd?.diagnostics).toContainEqual(expect.objectContaining({ code: 'FBD_UNKNOWN_AOI' }));
    expect(result.routine?.fbd?.sheets[0].elements.find(element => element.id === '20')?.kind).toBe('placeholder');
    expect(reads).toEqual([programPath]);
  });

  it('returns captured routine attributes and identifies the selected source index as partial', async () => {
    const original = fixture('level-context');
    const files = { ...original,
      [programPath]: original[programPath].replace('Type="FBD"', 'Type="FBD" FutureRoutine="exported"').replace('<Sheet Number="1">', '<Sheet Number="1" FutureSheet="nested" >'),
    };
    const { source } = preview(files);
    const index = await indexExplodedPreview(source);
    const result = await loadExplodedPreviewRoutine(source, index, programPath);
    expect(result.sourceIndexComplete).toBe(false);
    expect(result.sourceElementPath).toBe('/Routine');
    expect(result.sourceElements?.find(element => element.sourcePath === '/Routine')?.attributes).toEqual({
      Name: 'MainFBD', Type: 'FBD', FutureRoutine: 'exported',
    });
    expect(result.sourceElements?.find(element => element.name === 'Sheet')?.attributes).toEqual({ Number: '1', FutureSheet: 'nested' });
    expect(result.sourceElements?.some(element => element.name === 'Tag')).toBe(false);
  });

  it.each(['wrong declaration', 'wrong owner', 'duplicate declaration', 'malformed', 'oversized', 'unreadable'])('keeps %s schema projections explicit and never falls back to raw values', async failure => {
    const { source, reads } = preview(fixture('aoi-context'));
    const index = await indexExplodedPreview(source);
    source.readXmlDeclarationSchema = async () => {
      if (failure === 'unreadable') throw new Error('Unavailable projection');
      if (failure === 'oversized') return new Uint8Array(schemaLimit + 1);
      if (failure === 'malformed') return encode('<AddOnInstructionDefinition>');
      const name = failure === 'wrong declaration' ? 'Wrong' : 'SharedBlock';
      const tag = `<LocalTag Name="${name}" DataType="SPLIT_RANGE"><DefaultData Format="Decorated"><Structure><DataValueMember Name="EnableIn" DataType="BOOL"/><DataValueMember Name="LocalIn" DataType="REAL"/><DataValueMember Name="EnableOut" DataType="BOOL"/><DataValueMember Name="LocalOut" DataType="BOOL"/></Structure></DefaultData></LocalTag>`;
      return encode(`<AddOnInstructionDefinition Name="${failure === 'wrong owner' ? 'Wrong' : 'ValveAOI'}"><LocalTags>${tag}${failure === 'duplicate declaration' ? tag : ''}</LocalTags></AddOnInstructionDefinition>`);
    };
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, aoiPath);
    expect(result.routine?.fbd?.sheets[0].elements[0].kind).toBe('placeholder');
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNREADABLE_PREVIEW_FBD_SCHEMA', path: ownerPath }));
    expect(reads).toEqual([aoiPath]);
  });

  it.each(['NoType', 'Original', 'PendingEdits', 'TestEdits', 'OrginalPending', 'LastType', 'FutureEdit'])('shows a single FBD body with the edit type %s', async edit => {
    const files = { ...fixture('level-context'), [programPath]: fixture('level-context')[programPath].replace('<FBDContent ', `<FBDContent OnlineEditType="${edit}" `) };
    const load = async (sources: Parameters<typeof preview>[0]) => {
      const { source } = preview(sources);
      return loadExplodedPreviewRoutine(source, await indexExplodedPreview(source), programPath);
    };
    const [plain, edited] = [await load(fixture('level-context')), await load(files)];
    expect(edited.routine?.fbd).toEqual(plain.routine!.fbd);
    expect(edited.routine?.editBodies?.map(body => body.onlineEditType)).toEqual([edit]);
    expect(edited.diagnostics).toEqual(plain.diagnostics);
  });

  it('reads the context that every FBD body needs', async () => {
    const files = fixture('level-context'), body = /<FBDContent[\s\S]*<\/FBDContent>/.exec(files[programPath] as string)![0];
    const { source } = preview({ ...files, [programPath]: (files[programPath] as string).replace(body, `<FBDContent OnlineEditType="Original"/>${body.replace('<FBDContent ', '<FBDContent OnlineEditType="PendingEdits" ')}`) });
    const result = await loadExplodedPreviewRoutine(source, await indexExplodedPreview(source), programPath);
    const { source: plain } = preview(files);
    const expected = await loadExplodedPreviewRoutine(plain, await indexExplodedPreview(plain), programPath);
    expect(result.routine?.fbd?.sheets).toEqual([]);
    expect(result.routine?.editBodies?.[1].fbd).toEqual(expected.routine!.fbd);
    expect(result.references).toEqual(expected.references);
  });

  it('does not reconstruct protected content', async () => {
    const { source } = preview({ ...fixture('level-context'), [programPath]: '<Routine Name="MainFBD" Type="FBD"><EncodedData>protected</EncodedData></Routine>' });
    const result = await loadExplodedPreviewRoutine(source, await indexExplodedPreview(source), programPath);
    expect(result.routine).toBeUndefined();
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNRENDERABLE_PREVIEW_ROUTINE' }));
  });

  it('cancels a pending selected schema read before publishing the routine model', async () => {
    const { source } = preview(fixture('level-context'));
    const index = await indexExplodedPreview(source);
    const controller = new AbortController();
    let started!: () => void;
    const pending = new Promise<void>(resolve => { started = resolve; });
    source.readXmlDeclarationSchema = () => { started(); return new Promise(() => {}); };
    const result = loadExplodedPreviewRoutine(source, index, programPath, { signal: controller.signal });
    await Promise.race([pending, result.then(() => {})]);
    controller.abort();
    const cancelled = await result;
    expect(cancelled.routine).toBeUndefined();
    expect(cancelled.diagnostics).toContainEqual(expect.objectContaining({ code: 'PARSE_CANCELLED' }));
  });

  it('discards normalized FBD when cancellation interrupts a later member-type read', async () => {
    const files = {
      ...fixture('level-context'),
      [programPath]: fixture('level-context')[programPath].replace('Operand="FlowInput"', 'Operand="MemberTag.Member"'),
      [`${root}/Programs/ProcessSimulation/Tags/MemberTag.xml`]: '<Tag Name="MemberTag" DataType="Custom"/>',
      [`${root}/DataTypes/Custom.xml`]: '<DataType Name="Custom"><Members><Member Name="Member" DataType="REAL"/></Members></DataType>',
    };
    const { source } = preview(files);
    const index = await indexExplodedPreview(source);
    const originalRead = source.readBytes;
    const controller = new AbortController();
    let started!: () => void;
    const pending = new Promise<void>(resolve => { started = resolve; });
    source.readBytes = (path, range) => {
      if (path === `${root}/DataTypes/Custom.xml`) { started(); return new Promise(() => {}); }
      return originalRead(path, range);
    };
    const result = loadExplodedPreviewRoutine(source, index, programPath, { signal: controller.signal });
    await Promise.race([pending, result.then(() => {})]);
    controller.abort();
    const cancelled = await result;
    expect(cancelled.routine).toBeUndefined();
    expect(cancelled.diagnostics).toContainEqual(expect.objectContaining({ code: 'PARSE_CANCELLED' }));
  });
});

describe('selected FBD declaration scope availability', () => {
  const localPath = `${root}/Programs/ProcessSimulation/Tags/SharedBlock.xml`;
  const programOwnerPath = `${root}/Programs/ProcessSimulation/ProcessSimulation.xml`;
  const controllerPath = `${root}/Tags/SharedBlock.xml`;
  const otherTagPath = `${root}/Programs/Other/Tags/SharedBlock.xml`;
  const matchingController = () => ({ ...fixture('level-context'), [controllerPath]: fixture('level-context')[otherTagPath] });

  it.each(['namespaced tag', 'unreadable tag', 'unnamed tag', 'namespaced inline collection', 'namespaced inline tag', 'unnamed inline tag', 'opaque inline collection'])(
    'does not turn %s metadata into a missing local declaration and borrow controller pins', async failure => {
      const files: Record<string, string> = matchingController();
      if (failure === 'namespaced tag') files[localPath] = files[localPath].replace('<Tag ', '<Tag xmlns="urn:unavailable" ');
      if (failure === 'unnamed tag') files[localPath] = files[localPath].replace(' Name="SharedBlock"', '');
      if (failure.includes('inline')) {
        const declaration = files[localPath].replace('<Tag ', failure === 'namespaced inline tag' ? '<Tag xmlns="urn:unavailable" ' : '<Tag ')
          .replace(' Name="SharedBlock"', failure === 'unnamed inline tag' ? '' : ' Name="SharedBlock"');
        const collection = `<Tags${failure === 'namespaced inline collection' ? ' xmlns="urn:unavailable"' : ''}>${failure === 'opaque inline collection' ? '<EncodedData>unavailable declaration headers</EncodedData>' : declaration}</Tags>`;
        files[programOwnerPath] = files[programOwnerPath].replace('<Tags/>', collection);
        delete files[localPath];
      }
      const { source, reads, schemas } = preview(files);
      if (failure === 'unreadable tag') {
        const read = source.readBytes;
        source.readBytes = (path, range) => path === localPath ? Promise.reject(new Error('Metadata unavailable')) : read(path, range);
      }
      const index = await indexExplodedPreview(source);
      expect(index.available).toBe(true);
      reads.length = 0;
      const result = await loadExplodedPreviewRoutine(source, index, programPath);
      expect(result.routine?.type).toBe('FBD');
      expect(result.routine?.fbd?.sheets[0].elements.find(element => element.id === '2')?.kind).toBe('placeholder');
      expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_FBD_SCOPE', path: programOwnerPath }));
      expect(result.routine?.fbd?.diagnostics).toContainEqual(expect.objectContaining({ code: 'FBD_UNRESOLVED_BLOCK_OPERAND' }));
      expect(schemas.some(request => request.path === controllerPath)).toBe(false);
      expect(reads).toEqual([programPath]);
      // One owner's incomplete declaration metadata leaves independent navigation usable.
      const independent = await loadExplodedPreviewRoutine(source, index, otherPath);
      expect(independent.routine?.fbd?.sheets[0].elements.some(element => element.kind === 'block')).toBe(true);
      expect(independent.diagnostics).not.toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_FBD_SCOPE' }));
      if (failure !== 'unreadable tag') {
        const originalPath = failure.includes('inline') ? programOwnerPath : localPath;
        expect(await source.readBytes(originalPath, { offset: 0, length: encode(files[originalPath]).length })).toEqual(encode(files[originalPath]));
      }
    },
  );

  it('preserves unavailable scope when an honest bridge rejects an unsupported owner projection', async () => {
    const files = matchingController();
    const { source, reads, schemas } = preview(files);
    source.readXmlMetadata = async path => {
      if (path === programOwnerPath) throw new Error('Unsupported declaration metadata projection');
      return encode(files[path]);
    };
    const index = await indexExplodedPreview(source);
    expect(index.available).toBe(true);
    expect(index.diagnostics).toContainEqual(expect.objectContaining({code:'INVALID_PREVIEW_METADATA',path:programOwnerPath}));
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source,index,programPath);
    expect(result.routine).toBeUndefined();
    expect(result.diagnostics).toContainEqual(expect.objectContaining({code:'UNAVAILABLE_PREVIEW_OWNER_IDENTITY'}));
    expect(reads).toEqual([]);
    expect(schemas).toEqual([]);
    expect((await loadExplodedPreviewRoutine(source,index,otherPath)).routine?.type).toBe('FBD');
    expect(await source.readBytes(programOwnerPath,{offset:0,length:encode(files[programOwnerPath]).length})).toEqual(encode(files[programOwnerPath]));
  });

  it('uses controller pins only after complete local metadata proves the declaration absent', async () => {
    const files: Record<string, string> = matchingController();
    delete files[localPath];
    // Metadata failure in another physical owner cannot make this owner unavailable.
    files[otherTagPath] = files[otherTagPath].replace('<Tag ', '<Tag xmlns="urn:unavailable" ');
    const { source, reads, schemas } = preview(files);
    const index = await indexExplodedPreview(source);
    expect(index.diagnostics).toContainEqual(expect.objectContaining({ code: 'INVALID_PREVIEW_METADATA', path: otherTagPath }));
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, programPath);
    const block = result.routine?.fbd?.sheets[0].elements.find(element => element.id === '2');
    expect(block).toMatchObject({ kind: 'block', instruction: 'ADD', ports: expect.arrayContaining([
      expect.objectContaining({ id: 'SourceA', dataType: 'DINT' }), expect.objectContaining({ id: 'Dest', dataType: 'DINT' }),
    ]) });
    expect(result.diagnostics).not.toContainEqual(expect.objectContaining({ code: 'UNAVAILABLE_PREVIEW_FBD_SCOPE' }));
    expect(schemas.map(request => request.path)).toEqual([controllerPath, `${root}/Programs/ProcessSimulation/Tags/LimitBlock.xml`]);
    expect(reads).toEqual([programPath]);
  });

  it('keeps duplicate local declarations ambiguous even when a controller schema would render', async () => {
    const files = matchingController();
    const { source, reads, schemas } = preview({ ...files, [`${root}/Programs/ProcessSimulation/Tags/Duplicate.xml`]: files[localPath] });
    const index = await indexExplodedPreview(source);
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source, index, programPath);
    expect(result.routine?.fbd?.sheets[0].elements.find(element => element.id === '2')?.kind).toBe('placeholder');
    expect(result.routine?.fbd?.diagnostics).toContainEqual(expect.objectContaining({ code: 'FBD_AMBIGUOUS_BLOCK_OPERAND' }));
    expect(schemas.some(request => request.path === controllerPath)).toBe(false);
    expect(reads).toEqual([programPath]);
  });
});

describe('selected FBD called AOI interface completeness', () => {
  const faults = [
    ['unnamed visible parameter', (xml: string) => xml.replace('Name="Command" ', '')],
    ['unnamed hidden parameter', (xml: string) => xml.replace('Name="HiddenStatus" ', '')],
    ['missing parameter type', (xml: string) => xml.replace('Name="Command" TagType="Base" DataType="BOOL"', 'Name="Command" TagType="Base"')],
    ['missing parameter usage', (xml: string) => xml.replace('DataType="BOOL" Usage="Input" Required="true"', 'DataType="BOOL" Required="true"')],
    ['invalid parameter usage', (xml: string) => xml.replace('Usage="Input" Required="true"', 'Usage="Unknown" Required="true"')],
    ['ambiguous parameter name', (xml: string) => xml.replace('</Parameters>', '<Parameter Name="command" DataType="DINT" Usage="Output"/></Parameters>')],
  ] as const;
  function captured(transform: (xml: string) => string, visiblePins: boolean) {
    const original = fixture('aoi-context');
    const files = { ...original,
      [ownerPath]: transform(original[ownerPath]).replace('</LocalTags>', '<LocalTag Name="Unrelated" DataType="DINT"><DefaultData>PRIVATE_AOI_DEFAULT</DefaultData></LocalTag></LocalTags>'),
      [programPath]: visiblePins ? original[programPath] : original[programPath].replace(' VisiblePins="Command Feedback Running"', ''),
    };
    const input = preview(files);
    input.source.readXmlHeader = async path => encode(files[path].match(/^<[^>]+>/)![0]);
    input.source.readXmlMetadata = async path => encode(files[path].replace(/<(DefaultData|Data|Description)\b[\s\S]*?<\/\1>/g, ''));
    return { ...input, files };
  }

  it.each(faults.flatMap(([label, transform]) => [false, true].map(visiblePins => [`${label}; explicit VisiblePins=${visiblePins}`,transform,visiblePins] as const)))(
    'keeps %s unavailable', async (_label, transform, visiblePins) => {
      const { source, reads, schemas, files } = captured(transform,visiblePins);
      const index = await indexExplodedPreview(source);
      expect(index.available).toBe(true);
      expect(reads).not.toContain(ownerPath);
      reads.length = 0;
      const result = await loadExplodedPreviewRoutine(source,index,programPath);
      expect(result.routine?.fbd?.sheets[0].elements.find(element => element.id === '20')?.kind).toBe('placeholder');
      expect(result.routine?.fbd?.diagnostics).toContainEqual(expect.objectContaining({code:'FBD_UNKNOWN_AOI'}));
      expect(result.diagnostics).toContainEqual(expect.objectContaining({code:'UNAVAILABLE_PREVIEW_FBD_AOI_INTERFACE',path:ownerPath}));
      expect(result.routine?.fbd?.sheets[0].elements.find(element => element.id === '2')?.kind).toBe('block');
      expect(reads).toEqual([programPath]);
      expect(schemas.map(request => request.path)).toEqual([`${root}/Programs/ProcessSimulation/Tags/SharedBlock.xml`]);
      expect(JSON.stringify(result)).not.toContain('PRIVATE_AOI_DEFAULT');
      const independent = await loadExplodedPreviewRoutine(source,index,otherPath);
      expect(independent.routine?.fbd?.sheets[0].elements[0].kind).toBe('block');
      expect(independent.diagnostics).not.toContainEqual(expect.objectContaining({code:'UNAVAILABLE_PREVIEW_FBD_AOI_INTERFACE'}));
      expect(await source.readBytes(ownerPath,{offset:0,length:encode(files[ownerPath]).length})).toEqual(encode(files[ownerPath]));
    },
  );

  it.each([false,true])('preserves a complete called AOI with explicit VisiblePins=%s', async visiblePins => {
    const { source, reads, schemas } = captured(xml=>xml,visiblePins);
    const index = await indexExplodedPreview(source);
    expect(reads).not.toContain(ownerPath);
    reads.length = 0;
    const result = await loadExplodedPreviewRoutine(source,index,programPath);
    expect(result.routine?.fbd?.sheets[0].elements.find(element => element.id === '20')?.kind).toBe('add-on-instruction');
    expect(result.routine?.fbd?.diagnostics).toEqual([]);
    expect(result.diagnostics).not.toContainEqual(expect.objectContaining({code:'UNAVAILABLE_PREVIEW_FBD_AOI_INTERFACE'}));
    expect(reads).toEqual([programPath]);
    expect(schemas.map(request => request.path)).toEqual([`${root}/Programs/ProcessSimulation/Tags/SharedBlock.xml`]);
    expect(JSON.stringify(result)).not.toContain('PRIVATE_AOI_DEFAULT');
  });
});
