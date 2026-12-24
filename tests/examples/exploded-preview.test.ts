import { spawnSync } from 'node:child_process';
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

describe('preview folder example', () => {
  it.each([
    { previous: 'previous', current: 'current', rung: ['XIC', 'XIO'] },
    { previous: 'current', current: 'previous', rung: ['XIO', 'XIC'] },
  ])('prints the changed rung from $previous to $current', ({ previous, current, rung }) => {
    const [before, after] = rung.map(contact => `${contact}(Test_CurrentDate)OTE(Result);`);
    expect(execute(folder(previous), folder(current))).toMatchObject([
      { path: routine, status: 'modified', state: 'changed', rungs: [{ kind: 'modified', previous: before, current: after }] },
    ]);
  });

  it('reports a file that cannot be read, and a change of formatting only', () => {
    const temporary = mkdtempSync(join(tmpdir(), 'preview-example-'));
    try {
      cpSync(folder('previous'), temporary, { recursive: true });
      writeFileSync(join(temporary, routine), readFileSync(join(temporary, routine), 'utf8') + '\n');
      expect(execute(folder('previous'), temporary)).toMatchObject([{ path: routine, state: 'source-only', rungs: [] }]);
      writeFileSync(join(temporary, routine), '<Routine broken');
      const [broken] = execute(folder('previous'), temporary);
      expect(broken).toMatchObject({ path: routine, state: 'unavailable', rungs: [] });
      expect(broken.diagnostics).not.toEqual([]);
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
      writeFileSync(entry, `import { indexExplodedPreview, prepareBoundedPreviewComparison, type BoundedPreviewComparison, type VerifiedExplodedPreviewSource, type ExplodedPreviewIndex } from 'ladder-visualizer';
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
