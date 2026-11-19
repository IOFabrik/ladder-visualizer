import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const example = new URL('../../examples/exploded-preview.ts', import.meta.url).pathname;
const fixture = new URL('../fixtures/exploded-preview/day-of-week/', import.meta.url).pathname;
const routine = 'RSLogix5000Content/Programs/MainProgram/Routines/Test_DOW.xml';
const folder = (side: string) => join(fixture, `${side}.preview`);
function execute(previous: string, current: string) {
  const child = spawnSync(process.execPath, ['--experimental-strip-types', example, previous, current], { encoding: 'utf8', timeout: 15_000 });
  expect(child.status, child.stderr).toBe(0);
  return JSON.parse(child.stdout);
}

describe('executable package-root preview folder example', () => {
  it('reports the actual one-rung pair, original owners, coverage and both original XML files', () => {
    const result = execute(folder('previous'), folder('current'));
    expect(result.previous).toMatchObject({ integrity: 'valid', layoutAvailable: true, parseStatus: 'partial' });
    expect(result.current).toMatchObject({ integrity: 'valid', layoutAvailable: true, parseStatus: 'partial' });
    expect(result.subjectSource).toBe('folder-byte-observations');
    expect(result.subjects.map((row: any) => [row.file.path, row.file.status])).toEqual([[routine, 'modified']]);
    expect(result.metadataFiles.map((row: any) => [row.path, row.status])).toEqual([['manifest.json', 'modified']]);
    const subject = result.subjects[0];
    expect(subject.state).toBe('changed');
    expect(subject.coverage).toMatchObject({ typed: 'available', complete: false });
    expect(subject.coverage.limits.map((limit: any) => limit.code)).toEqual(['NORMALIZED_FIELDS_ONLY', 'PARTIAL_PARSE', 'PARTIAL_PARSE']);
    expect(subject.routines).toHaveLength(1);
    for (const side of ['previous', 'current']) {
      expect(subject.routines[0][side]).toMatchObject({ owner: 'MainProgram', ownerKind: 'program', routine: 'Test_DOW',
        origin: { filePath: routine, sourcePath: '/Routine', derived: false } });
      const original = subject.originals[side];
      expect(original).toEqual({ state: 'captured', sizeBytes: readFileSync(join(folder(side), routine)).byteLength, text: readFileSync(join(folder(side), routine), 'utf8') });
    }
  });

  it('preserves the caller-selected previous/current order', () => {
    const result = execute(folder('current'), folder('previous'));
    expect(result.subjects[0].originals.previous.text).toContain('XIO(Test_CurrentDate)');
    expect(result.subjects[0].originals.current.text).toContain('XIC(Test_CurrentDate)');
    expect(result.subjects[0].state).toBe('changed');
  });

  it('retains captured originals and a browsable healthy revision when the other inventory fails', () => {
    const temporary = mkdtempSync(join(tmpdir(), 'preview-example-broken-'));
    try {
      cpSync(folder('current'), temporary, { recursive: true });
      writeFileSync(join(temporary, routine), '<Routine broken');
      const result = execute(folder('previous'), temporary);
      expect(result.previous.resources).toBeGreaterThan(0); expect(result.previous.integrity).toBe('valid');
      expect(result.current.integrity).toBe('invalid'); expect(result.current.resources).toBe(0);
      expect(result.current.readableFiles).toContain(routine);
      expect(result.subjects[0].state).toBe('unavailable'); expect(result.subjects[0].coverage.typed).toBe('unavailable');
      expect(result.diagnostics.some((row: any) => row.revision === 'current' && row.path === routine)).toBe(true);
      expect(result.subjects.find((row: any) => row.file.path === routine).originals.current).toEqual({ state: 'captured', sizeBytes: 15, text: '<Routine broken' });
    } finally { rmSync(temporary, { recursive: true, force: true }); }
  });

  it('reports original-byte changes independently of supported typed changes', () => {
    const temporary = mkdtempSync(join(tmpdir(), 'preview-example-format-'));
    try {
      cpSync(folder('previous'), temporary, { recursive: true });
      writeFileSync(join(temporary, routine), readFileSync(join(temporary, routine), 'utf8') + '\n');
      const manifest = JSON.parse(readFileSync(join(temporary, 'manifest.json'), 'utf8'));
      for (const row of manifest.files) { const data = readFileSync(join(temporary, row.path)); row.sizeBytes = data.byteLength; row.sha256 = createHash('sha256').update(data).digest('hex'); }
      writeFileSync(join(temporary, 'manifest.json'), JSON.stringify(manifest));
      const result = execute(folder('previous'), temporary);
      expect(result.current.integrity).toBe('valid');
      expect(result.subjects[0].state).toBe('source-only');
      expect(result.subjects[0].routines).toEqual([]);
      expect(result.subjects.map((row: any) => row.file.path)).toEqual([routine]);
      expect(result.metadataFiles.map((row: any) => row.path)).toEqual(['manifest.json']);
    } finally { rmSync(temporary, { recursive: true, force: true }); }
  });

  it('exports the Organizer index through both package entry points', () => {
    const child = spawnSync(process.execPath, ['--input-type=module', '--eval', `
      import { createRequire } from 'node:module';
      import { indexExplodedPreview, prepareBoundedPreviewComparison } from 'ladder-visualizer';
      const cjs = createRequire(import.meta.url)('ladder-visualizer');
      for (const index of [indexExplodedPreview, cjs.indexExplodedPreview]) {
        const result = await index({ entries: [], readBytes() { throw new Error('unexpected read'); } });
        if (result.available || result.diagnostics[0]?.code !== 'MISSING_PREVIEW_OPTIONS') process.exit(1);
      }
      for (const prepare of [prepareBoundedPreviewComparison, cjs.prepareBoundedPreviewComparison]) {
        const review = await prepare({ identity: 'empty-captured-pair', previous: { state: 'absent' }, current: { state: 'absent' }, files: [] });
        if (review.subjects.length) process.exit(1);
        review.dispose();
      }
    `], { cwd: new URL('../../', import.meta.url), encoding: 'utf8', timeout: 15_000 });
    expect(child.status, child.stderr).toBe(0);
  });

  it('compiles a CommonJS Node16 consumer through the package root declarations', () => {
    const generated = new URL('../../examples/dist/', import.meta.url).pathname;
    mkdirSync(generated, { recursive: true });
    const temporary = mkdtempSync(join(generated, 'types-'));
    try {
      const entry = join(temporary, 'consumer.cts');
      writeFileSync(entry, `import { openExplodedPreview, compareExplodedPreviews, indexExplodedPreview, prepareBoundedPreviewComparison, type BoundedPreviewComparison, type PreviewSource, type VerifiedExplodedPreviewSource, type ExplodedPreviewIndex, type ExplodedPreviewRevision, type ExplodedPreviewComparison } from 'ladder-visualizer';
const source: PreviewSource = { entries: [], readBytes: async () => new Uint8Array() };
async function inspect(): Promise<ExplodedPreviewComparison> {
  const previous: ExplodedPreviewRevision = await openExplodedPreview(source);
  return compareExplodedPreviews(previous, previous, []);
}
void inspect;
const verified: VerifiedExplodedPreviewSource = {
  entries: [], readBytes: async () => new Uint8Array(),
  readXmlMetadata: async (_path, _selectedPaths, _maxBytes) => new Uint8Array(),
};
const organizer: Promise<ExplodedPreviewIndex> = indexExplodedPreview(verified);
void organizer;
const bounded: Promise<BoundedPreviewComparison> = prepareBoundedPreviewComparison({
  identity: 'verified-pair', previous: { state: 'present', source: verified }, current: { state: 'present', source: verified }, files: [],
});
void bounded;
`);
      const compiler = new URL('../../node_modules/typescript/bin/tsc', import.meta.url).pathname;
      const child = spawnSync(process.execPath, [compiler, '--noEmit', '--strict', '--skipLibCheck', '--target', 'ES2022',
        '--module', 'Node16', '--moduleResolution', 'Node16', entry], { encoding: 'utf8', timeout: 20_000 });
      expect(child.status, child.stdout + child.stderr).toBe(0);
    } finally { rmSync(temporary, { recursive: true, force: true }); }
  }, 25_000);

  it('compiles the exact documented TypeScript command', () => {
    const readme = readFileSync(new URL('../../README.md', import.meta.url), 'utf8');
    const command = readme.match(/npx tsc examples\/exploded-preview\.ts[\s\S]*?(?=\nnode examples\/dist)/)?.[0];
    expect(command).toBeDefined();
    const args = command!.replace(/\\\r?\n/g, ' ').trim().split(/\s+/).slice(2);
    const compiler = new URL('../../node_modules/typescript/bin/tsc', import.meta.url).pathname;
    const child = spawnSync(process.execPath, [compiler, ...args], { encoding: 'utf8', timeout: 20_000 });
    expect(child.status, child.stdout + child.stderr).toBe(0);
  }, 25_000);

  it('requires two explicit ordered folder paths', () => {
    const child = spawnSync(process.execPath, ['--experimental-strip-types', example], { encoding: 'utf8' });
    expect(child.status).toBe(1); expect(child.stderr).toContain('Usage:');
  });
});
