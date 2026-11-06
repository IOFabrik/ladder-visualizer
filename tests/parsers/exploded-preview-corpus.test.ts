import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as api from '../../src';
import ownerFiles from '../fixtures/exploded-preview/aoi-owners/source-files.json';
import sfcFiles from '../fixtures/exploded-preview/sfc-source/source-files.json';

const harnessPath = new URL('../../scripts/exploded-preview-corpus.mjs', import.meta.url).href;
const harness = () => import(/* @vite-ignore */ harnessPath);
const fixture = (path: string) => readFileSync(new URL(`../fixtures/${path}`, import.meta.url), 'utf8');
const encode = (text: string) => new TextEncoder().encode(text);
const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
function source(files: Record<string, string>) {
  const bytes = Object.fromEntries(Object.entries(files).map(([path, text]) => [path, encode(text)]));
  bytes['manifest.json'] = encode(JSON.stringify({ schemaVersion: 2, fixture: { testGenerated: true }, source: { path: 'Authored.ACD', sizeBytes: 0, sha256: hash(new Uint8Array()) },
    generator: { helperVersion: 'test', vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82', formatVersion: 2,
      configurationSha256: hash(bytes['RSLogix5000Content/export-options.yaml']) }, files: Object.entries(bytes).map(([path, data]) => ({ path, sizeBytes: data.byteLength, sha256: hash(data) })) }));
  return { entries: Object.entries(bytes).map(([path, data]) => ({ path, sizeBytes: data.byteLength })), readBytes: async (path: string) => bytes[path] };
}
function doc() { return api.parseDocumentString(fixture('l5x/task-scheduling-v35.L5X'), 'l5x'); }

describe('ordinary corpus parity gate contracts without private data or SDK', () => {
  it('compares the complete authored native AOI owner reference through the public API', async () => {
    const { assertPreviewParity } = await harness();
    const revision = await api.openExplodedPreview(source(ownerFiles));
    const oracleText = fixture('exploded-preview/aoi-owners/reference.L5X');
    const report = assertPreviewParity({ project: 'authored-owners', revision, oracle: api.parseDocumentString(oracleText, 'l5x'), oracleText, files: ownerFiles });
    expect(report.equal).toBe(true);
    expect(report.digest).toMatch(/^[a-f0-9]{64}$/);
  });

  it('ignores only volatile parse duration in strict result comparison', async () => {
    const { assertDocumentParity } = await harness();
    const original = doc(), same = structuredClone(original);
    same.parseTimeMs = 987654;
    expect(() => assertDocumentParity(same, original, 'same')).not.toThrow();
  });

  it.each([
    ['nested typed value', (r: any) => { r.data.resources.find((x: any) => x.kind === 'controller').data.tasks[0].name = 'wrong'; }],
    ['same-name owner', (r: any) => { const rows = r.data.resources.filter((x: any) => x.kind === 'routine'); rows[0].ownerId = rows[1].ownerId; }],
    ['resource identity', (r: any) => { r.data.resources[0].id += '-wrong'; }],
    ['task declaration order', (r: any) => { r.data.resources.find((x: any) => x.kind === 'controller').data.tasks.reverse(); }],
    ['unknown fragment', (r: any) => { r.data.fragments.pop(); }],
    ['ordered header', (r: any) => { r.data.sourceElements.reverse(); }],
    ['header attribute', (r: any) => { const header = r.data.sourceElements.find((x: any) => Object.keys(x.attributes).length); delete header.attributes[Object.keys(header.attributes)[0]]; }],
    ['mapping', (r: any) => { r.data.mappings.pop(); }],
    ['target path', (r: any) => { r.data.targetIds[0] += '-wrong'; }],
    ['warning multiplicity', (r: any) => { r.warnings.push(structuredClone(r.warnings[0])); }],
    ['warning location', (r: any) => { r.warnings[0].location = { path: '/wrong' }; }],
    ['status', (r: any) => { r.status = r.status === 'complete' ? 'partial' : 'complete'; }],
  ])('rejects %s drift with project and field evidence', async (_name, mutate) => {
    const { assertDocumentParity } = await harness();
    const original = _name === 'same-name owner' ? api.parseDocumentString(fixture('exploded-preview/aoi-owners/reference.L5X'), 'l5x') : doc(), changed = structuredClone(original);
    mutate(changed);
    expect(() => assertDocumentParity(changed, original, 'negative-project')).toThrow(/negative-project.*\//s);
  });

  it('rejects AOI parameter ordering and opaque character drift', async () => {
    const { assertDocumentParity } = await harness();
    const native = api.parseDocumentString(fixture('exploded-preview/aoi-owners/reference.L5X'), 'l5x');
    const changed = structuredClone(native);
    changed.data!.resources.find(x => x.kind === 'aoi')!.data.parameters.reverse();
    expect(() => assertDocumentParity(changed, native, 'aoi-order')).toThrow(/aoi-order/);
    const opaque = structuredClone(native);
    opaque.data!.encodedData[0].payload += 'X';
    expect(() => assertDocumentParity(opaque, native, 'opaque')).toThrow(/opaque/);
  });

  it.each(['trailing line', 'empty body'])('rejects ST %s loss', async mode => {
    const { assertDocumentParity } = await harness();
    const original = api.parseDocumentString('<RSLogix5000Content TargetType="Controller" TargetName="C"><Controller Name="C"><Programs><Program Name="P"><Routines><Routine Name="ST" Type="ST"><STContent><Line Number="0"><![CDATA[Value := 1;]]></Line><Line Number="1"><![CDATA[]]></Line></STContent></Routine></Routines></Program></Programs></Controller></RSLogix5000Content>', 'l5x');
    const changed = structuredClone(original), routine = changed.data!.resources.find(x => x.kind === 'routine')!;
    if (routine.kind !== 'routine') throw new Error('Missing routine');
    if (mode === 'trailing line') routine.data.stContent!.pop(); else routine.data.stContent = undefined;
    expect(() => assertDocumentParity(changed, original, 'st-loss')).toThrow(/st-loss/);
  });

  it('independently accounts for every observed path and rejects an extra physical entry', async () => {
    const { accountPreviewFiles } = await harness();
    const input = source(ownerFiles), revision = await api.openExplodedPreview(input);
    const bytes = Object.fromEntries(await Promise.all(input.entries.map(async row => [row.path, await input.readBytes(row.path)])));
    expect(accountPreviewFiles('roles', bytes, revision.layout).inventoryEntries).toBe(Object.keys(ownerFiles).length);
    expect(() => accountPreviewFiles('roles', { ...bytes, 'unexpected.bin': encode('extra') }, revision.layout)).toThrow(/roles.*unexpected.bin/s);
    const wrong = { ...revision.layout, entries: revision.layout.entries.map(row => row.role === 'routine' ? { ...row, role: 'descriptor' } : row) };
    expect(() => accountPreviewFiles('roles', bytes, wrong)).toThrow(/roles/);
  });

  it('explicit corpus invocation fails on missing and wrong pinned checkouts', async () => {
    const { verifyPinnedCheckout, PINS } = await harness();
    expect(() => verifyPinnedCheckout('/tmp/nonexistent-exploded-corpus-152', PINS.samples, 'samples')).toThrow(/samples/);
    expect(() => verifyPinnedCheckout(new URL('../..', import.meta.url).pathname, PINS.samples, 'samples')).toThrow(/expected.*a91dbe8/s);
  });

  it('rejects a dirty payload plus regenerated valid inventory despite unchanged Git HEAD', async () => {
    const { assertPinnedInventory, accountPreviewFiles, verifyPinnedCheckout } = await harness();
    const directory = mkdtempSync(join(tmpdir(), 'preview-dirty-pin-'));
    try {
      execFileSync('git', ['init', '--quiet', directory]);
      writeFileSync(join(directory, 'tracked.txt'), 'before');
      execFileSync('git', ['-C', directory, 'add', 'tracked.txt']);
      execFileSync('git', ['-C', directory, '-c', 'user.name=Authored Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '--quiet', '-m', 'authored baseline']);
      const pin = execFileSync('git', ['-C', directory, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
      writeFileSync(join(directory, 'tracked.txt'), 'after');
      expect(verifyPinnedCheckout(directory, pin, 'authored')).toBe(pin);
      const original = source(ownerFiles), originalManifest = await original.readBytes('manifest.json');
      const inventory = JSON.parse(new TextDecoder().decode(originalManifest));
      const frozen = { manifestSha256: hash(originalManifest), entries: inventory.files.length, bytes: inventory.files.reduce((sum: number, row: any) => sum + row.sizeBytes, 0) };
      const changed = { ...ownerFiles, 'RSLogix5000Content/AddOnInstructionDefinitions/A/A.xml': ownerFiles['RSLogix5000Content/AddOnInstructionDefinitions/A/A.xml'].replace('Value="7"', 'Value="8"') };
      expect(changed).not.toEqual(ownerFiles);
      const input = source(changed), revision = await api.openExplodedPreview(input);
      const bytes = Object.fromEntries(await Promise.all(input.entries.map(async row => [row.path, await input.readBytes(row.path)])));
      expect(revision.integrity.status).toBe('valid');
      expect(accountPreviewFiles('dirty-authored', bytes, revision.layout).inventoryEntries).toBe(frozen.entries);
      expect(() => assertPinnedInventory('dirty-authored', bytes, frozen)).toThrow(/dirty-authored.*manifest/s);
    } finally { rmSync(directory, { recursive: true, force: true }); }
  });

  it('rejects symlink output ancestry pointing inside the pinned input before writing', async () => {
    const { assertEvidenceOutput } = await harness();
    const directory = mkdtempSync(join(tmpdir(), 'preview-output-'));
    try {
      const input = join(directory, 'input');
      mkdirSync(join(input, 'empty'), { recursive: true });
      const alias = join(directory, 'outside-name');
      symlinkSync(join(input, 'empty'), alias, 'dir');
      expect(() => assertEvidenceOutput(join(alias, 'proof'), input)).toThrow(/outside.*pinned input/s);
    } finally { rmSync(directory, { recursive: true, force: true }); }
  });

  it.each(['duplicate project', 'wrong hash'])('rejects native evidence with %s', async mode => {
    const { verifyNativeResults } = await harness();
    const jobs = [{ project: 'A', output: 'a.L5X' }, { project: 'B', output: 'b.L5X' }];
    const results = [{ project: 'A', sha256: hash(encode('a')) }, { project: mode === 'duplicate project' ? 'A' : 'B', sha256: mode === 'wrong hash' ? hash(encode('wrong')) : hash(encode('b')) }];
    expect(() => verifyNativeResults(jobs, results, (path: string) => encode(path === 'a.L5X' ? 'a' : 'b'))).toThrow(/native.*correspondence|native.*hash/i);
  });


  it('proves physical SFC and CRLF payload exceptions against exact authored input and actual native output', async () => {
    const { assertPreviewParity } = await harness();
    const revision = await api.openExplodedPreview(source(sfcFiles)), oracleText = fixture('exploded-preview/sfc-source/reference.L5X');
    const report = assertPreviewParity({ project: 'physical-authored', revision, oracle: api.parseDocumentString(oracleText, 'l5x'), oracleText, files: sfcFiles });
    expect(report.equal).toBe(true);
    expect(report.exceptions.filter((row: any) => row.kind === 'physical-sfc-source')).toHaveLength(6);
    expect(report.exceptions.filter((row: any) => row.kind === 'encoded-payload-newlines')).toHaveLength(1);
  });

  it.each(['offset', 'text', 'owner', 'unknown key', 'hidden key', 'raw array', 'payload array', 'payload hidden key', 'opaque character'])('rejects corrupt physical %s despite allowed serialization differences', async mode => {
    const { assertPreviewParity } = await harness();
    const opened = await api.openExplodedPreview(source(sfcFiles));
    const revision = { ...opened, parseResult: structuredClone(opened.parseResult) };
    const routine = revision.parseResult.data!.resources.find(x => x.kind === 'routine' && x.data.rawSource?.sourcePath === '/Routine')!;
    if (routine.kind !== 'routine') throw new Error('Missing detached SFC');
    if (mode === 'offset') routine.data.rawSource!.startOffset++;
    if (mode === 'text') routine.data.rawSource!.text += 'wrong';
    if (mode === 'owner') routine.data.rawSource!.sourcePath = '/Program/Routines[1]/Routine[1]';
    if (mode === 'unknown key') Object.assign(routine.data.rawSource!, { futureSourceKey: 'must remain compared' });
    if (mode === 'hidden key') Object.defineProperty(routine.data.rawSource!, 'futureRawKey', { value: undefined });
    if (mode === 'raw array') routine.data.rawSource = Object.assign([], routine.data.rawSource);
    if (mode === 'payload array') revision.parseResult.data!.encodedData[0] = Object.assign([], revision.parseResult.data!.encodedData[0]);
    if (mode === 'payload hidden key') Object.defineProperty(revision.parseResult.data!.encodedData[0], 'futurePayloadKey', { value: undefined });
    if (mode === 'opaque character') revision.parseResult.data!.encodedData[0].payload += 'X';
    const oracleText = fixture('exploded-preview/sfc-source/reference.L5X');
    expect(() => assertPreviewParity({ project: 'physical-corrupt', revision, oracle: api.parseDocumentString(oracleText, 'l5x'), oracleText, files: sfcFiles })).toThrow(/physical-corrupt/);
  });


  it.each([
    ['structured-text', 'zero-byte-aoi'],
    ['structured-text', 'rll-literal-cdata'],
    ['fbd-context', 'aoi-context'],
  ])('compares every public field of authored native %s/%s', async (folder, id) => {
    const { assertPreviewParity } = await harness();
    const cases = JSON.parse(fixture(`exploded-preview/${folder}/cases.json`));
    const row = cases.find((entry: any) => entry.id === id);
    expect(row).toBeDefined();
    const revision = await api.openExplodedPreview(source(row.files)), oracleText = fixture(`exploded-preview/${folder}/oracles/${id}.L5X`);
    expect(assertPreviewParity({ project: id, revision, oracle: api.parseDocumentString(oracleText, 'l5x'), oracleText, files: row.files }).equal).toBe(true);
  });

  it('cannot hide per-project drift behind unchanged aggregate resource counts', async () => {
    const { assertDocumentParity } = await harness();
    const first = doc(), second = doc();
    first.data!.source.targetName = 'First'; second.data!.source.targetName = 'Second';
    const swappedFirst = structuredClone(second), swappedSecond = structuredClone(first);
    expect(swappedFirst.data!.resources.length + swappedSecond.data!.resources.length).toBe(first.data!.resources.length + second.data!.resources.length);
    expect(() => assertDocumentParity(swappedFirst, first, 'First')).toThrow(/First/);
    expect(() => assertDocumentParity(swappedSecond, second, 'Second')).toThrow(/Second/);
  });

  it('retains duplicate warnings and unknown header attributes in the comparison contract', async () => {
    const { assertDocumentParity } = await harness();
    const original = doc();
    original.warnings!.push(structuredClone(original.warnings![0]));
    original.data!.sourceElements![0].attributes.FutureUnknown = 'keep';
    const missingWarning = structuredClone(original); missingWarning.warnings!.pop();
    expect(() => assertDocumentParity(missingWarning, original, 'duplicate-warning')).toThrow(/duplicate-warning/);
    const missingAttribute = structuredClone(original); delete missingAttribute.data!.sourceElements![0].attributes.FutureUnknown;
    expect(() => assertDocumentParity(missingAttribute, original, 'unknown-attribute')).toThrow(/unknown-attribute/);
  });

  it('the explicit CLI exits unsuccessfully for missing options and wrong pins without a native SDK', () => {
    const script = new URL('../../scripts/exploded-preview-corpus.mjs', import.meta.url).pathname;
    const missing = spawnSync(process.execPath, [script], { encoding: 'utf8' });
    expect(missing.status).toBe(1); expect(missing.stderr).toContain('Explicit corpus mode requires');
    const wrong = spawnSync(process.execPath, [script, '--samples-root', new URL('../..', import.meta.url).pathname, '--producer-root', '.', '--vendor-assembly-dir', '.', '--output', '/tmp/not-written-preview-evidence'], { encoding: 'utf8' });
    expect(wrong.status).toBe(1); expect(wrong.stderr).toMatch(/samples: expected a91dbe8/);
  });


  it('rejects a different complete SFC routine origin inside the same physical owner', async () => {
    const { assertPreviewParity } = await harness();
    const opened = await api.openExplodedPreview(source(sfcFiles));
    const result = structuredClone(opened.parseResult), resources = result.data!.resources;
    const owner = resources.find(row => row.kind === 'program' && row.data.name === 'First')!;
    const first = resources.find(row => row.kind === 'routine' && row.ownerId === owner.id && row.data.name === 'Inline')!;
    const other = resources.find(row => row.kind === 'routine' && row.ownerId === owner.id && row.data.name === 'Sequence')!;
    if (first.kind !== 'routine' || other.kind !== 'routine') throw new Error('Missing SFC controls');
    first.data.rawSource = structuredClone(other.data.rawSource);
    const revision = { ...opened, parseResult: result, resolveSource(query: any) {
      return query === first.id ? opened.resolveSource(other.id).map(origin => ({ ...origin, resourceId: first.id, logicalPath: first.sourcePath })) : opened.resolveSource(query);
    } };
    const oracleText = fixture('exploded-preview/sfc-source/reference.L5X');
    expect(() => assertPreviewParity({ project: 'wrong-routine-origin', revision, oracle: api.parseDocumentString(oracleText, 'l5x'), oracleText, files: sfcFiles })).toThrow(/wrong-routine-origin/);
  });

  it('rejects a protected payload origin assigned to another resource owner', async () => {
    const { assertPreviewParity } = await harness();
    const opened = await api.openExplodedPreview(source(sfcFiles)), payload = opened.parseResult.data!.encodedData[0];
    const wrongOwner = opened.parseResult.data!.resources.find(row => row.kind === 'program')!;
    const revision = { ...opened, resolveSource(query: any) {
      return query === payload.sourcePath ? opened.resolveSource(query).map(origin => ({ ...origin, resourceId: wrongOwner.id })) : opened.resolveSource(query);
    } };
    const oracleText = fixture('exploded-preview/sfc-source/reference.L5X');
    expect(() => assertPreviewParity({ project: 'wrong-payload-owner', revision, oracle: api.parseDocumentString(oracleText, 'l5x'), oracleText, files: sfcFiles })).toThrow(/wrong-payload-owner/);
  });


  it.each([
    ['undefined marker object', undefined, { $undefined: true }],
    ['map marker object', new Map(), { $map: [] }],
    ['set marker object', new Set(), { $set: [] }],
    ['marker-looking arrays', undefined, ['undefined']],
    ['sparse array length', [], Array(1)],
    ['sparse own undefined', Array(1), [undefined]],
    ['array extra property', [], Object.assign([], { future: true })],
    ['NaN digest collision', NaN, Infinity],
    ['negative zero digest collision', 0, -0],
  ])('rejects %s with type-preserving equality before hashing', async (_name, expectedValue, actualValue) => {
    const { assertDocumentParity } = await harness();
    expect(() => assertDocumentParity({ data: { value: actualValue } }, { data: { value: expectedValue } }, 'type-proof')).toThrow(/type-proof.*\/data\/value/s);
  });

  it('distinguishes absent keys from own undefined and keeps JSON pointer diagnostics', async () => {
    const { assertDocumentParity } = await harness();
    expect(() => assertDocumentParity({ data: { value: undefined } }, { data: {} }, 'absent-proof')).toThrow(/absent-proof.*\/data\/value/s);
    const hidden = Object.defineProperty({}, 'own', { value: undefined });
    expect(() => assertDocumentParity({ data: hidden }, { data: {} }, 'hidden-own-proof')).toThrow(/hidden-own-proof.*\/data\/own/s);
    const hiddenIndex = Object.defineProperty(Array(1), '0', { value: undefined });
    expect(() => assertDocumentParity({ data: hiddenIndex }, { data: Array(1) }, 'hidden-index-proof')).toThrow(/hidden-index-proof.*\/data\/0/s);
    const original = doc(), changed = structuredClone(original);
    const controller = changed.data!.resources.find(row => row.kind === 'controller')!;
    Object.assign(controller.data, { description: { $undefined: true } });
    expect(() => assertDocumentParity(changed, original, 'description-marker')).toThrow(/description-marker.*description/s);
  });

  it.each(['routine', 'owner', 'encoded', 'container'])('requires complete independently derived XML origin shape for %s queries', async scope => {
    const { assertPreviewParity } = await harness();
    const opened = await api.openExplodedPreview(source(sfcFiles)), resources = opened.parseResult.data!.resources;
    const payload = opened.parseResult.data!.encodedData[0];
    const targets = new Set(scope === 'routine' ? resources.filter(row => row.kind === 'routine').map(row => row.id)
      : scope === 'owner' ? resources.filter(row => row.kind === 'program' || row.kind === 'aoi' || row.kind === 'controller').map(row => row.id)
      : scope === 'encoded' ? [payload.sourcePath] : [payload.containerPath]);
    const oracleText = fixture('exploded-preview/sfc-source/reference.L5X'), oracle = api.parseDocumentString(oracleText, 'l5x');
    const corruptions: Array<[string, (origin: any) => any]> = [
      ['wrong logicalPath', origin => ({ ...origin, logicalPath: '/wrong-logical-location' })],
      ['missing logicalPath', origin => { const copy = { ...origin }; delete copy.logicalPath; return copy; }],
      ['wrong resourceId', origin => ({ ...origin, resourceId: '/wrong-resource' })],
      ['missing resourceId', origin => { const copy = { ...origin }; delete copy.resourceId; return copy; }],
      ['wrong filePath', origin => ({ ...origin, filePath: 'wrong.xml' })],
      ['missing filePath', origin => { const copy = { ...origin }; delete copy.filePath; return copy; }],
      ['wrong sourcePath', origin => ({ ...origin, sourcePath: '/wrong' })],
      ['missing sourcePath', origin => { const copy = { ...origin }; delete copy.sourcePath; return copy; }],
      ['wrong derived', origin => ({ ...origin, derived: true })],
      ['missing derived', origin => { const copy = { ...origin }; delete copy.derived; return copy; }],
      ...Object.entries({ memberPath: '', field: '', kind: 'xml', line: 0, onlineEditType: '', textSpan: { start: 0, end: 0 }, unknownFutureKey: true })
        .map(([key, value]): [string, (origin: any) => any] => [`unexpected ${key}`, origin => ({ ...origin, [key]: value })]),
    ];
    for (const [label, corrupt] of corruptions) {
      const revision = { ...opened, resolveSource(query: any) {
        const origins = opened.resolveSource(query);
        return typeof query === 'string' && targets.has(query) ? origins.map(corrupt) : origins;
      } };
      expect(() => assertPreviewParity({ project: `origin-${scope}-${label}`, revision, oracle, oracleText, files: sfcFiles }), `${scope}: ${label}`).toThrow();
    }
  });


  it('keeps stable digests distinct for marker values, sparse arrays and own undefined', async () => {
    const { assertDocumentParity } = await harness();
    for (const [first, second] of [[undefined, { $undefined: true }], [new Map(), { $map: [] }], [new Set(), { $set: [] }], [[], Array(1)], [Array(1), [undefined]], [{}, { own: undefined }], [0, -0], [NaN, Infinity]]) {
      const left = { data: { value: first } }, right = { data: { value: second } };
      expect(assertDocumentParity(left, left, 'digest-left').digest).not.toBe(assertDocumentParity(right, right, 'digest-right').digest);
      expect(() => assertDocumentParity(left, right, 'no-digest-fastpath')).toThrow(/no-digest-fastpath/);
    }
  });

});
