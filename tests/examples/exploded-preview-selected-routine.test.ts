import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const fixture = fileURLToPath(new URL('../fixtures/exploded-preview/day-of-week/current.preview/', import.meta.url));
const consumer = `
  const { readFileSync, readdirSync, statSync } = require('node:fs');
  const { join, relative } = require('node:path');
  const [mode, directory] = process.argv.slice(1);
  const entries = readdirSync(directory, { withFileTypes: true, recursive: true }).filter(entry => entry.isFile())
    .map(entry => join(entry.parentPath, entry.name)).map(path => ({ path: relative(directory, path).replaceAll('\\\\', '/'), sizeBytes: statSync(path).size }));
  const source = { entries, async readBytes(path, { offset, length }) { return readFileSync(join(directory, path)).subarray(offset, offset + length); } };
  (async () => {
    const api = mode === 'esm' ? await import('ladder-visualizer') : require('ladder-visualizer');
    const index = await api.indexExplodedPreview(source);
    const id = index.programs[0].routines[0].id;
    const selected = await api.loadExplodedPreviewRoutine(source, index, id);
    process.stdout.write(JSON.stringify({ path: selected.sourcePath, rungs: selected.routine.rungs.map(rung => rung.number) }));
  })().catch(error => { console.error(error); process.exitCode = 1; });
`;

describe('packaged on-demand exploded preview routine API', () => {
  it.each(['esm', 'cjs'])('loads the selected routine through %s', mode => {
    const child = spawnSync(process.execPath, ['-e', consumer, mode, fixture], { encoding: 'utf8', timeout: 45_000 });
    expect(child.error).toBeUndefined();
    expect(child.status, child.stderr).toBe(0);
    expect(JSON.parse(child.stdout)).toEqual({ path: 'RSLogix5000Content/Programs/MainProgram/Routines/Test_DOW.xml', rungs: [0, 1, 2, 3] });
  });
});
