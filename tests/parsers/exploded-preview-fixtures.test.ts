import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { diffDocuments, parseDocumentString } from '../../src';

const fixture = join(__dirname, '../fixtures/exploded-preview/day-of-week');
const routinePath = 'RSLogix5000Content/Programs/MainProgram/Routines/Test_DOW.xml';
const reference = (side: string) => readFileSync(join(fixture, `${side}.L5X`), 'utf8');
const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const paths = (root: string, directory = root): string[] => readdirSync(directory, { withFileTypes: true })
  .flatMap(entry => entry.isDirectory()
    ? paths(root, join(directory, entry.name))
    : [relative(root, join(directory, entry.name)).replaceAll('\\', '/')]).sort();

describe('offline paired DayOfWeek preview references', () => {
  it.each([['previous', 'XIC'], ['current', 'XIO']])('opens the vendor-imploded %s reference', (side, contact) => {
    const result = parseDocumentString(reference(side), 'l5x');
    expect(result.success).toBe(true);
    const controller = result.data?.resources.find(resource => resource.kind === 'controller');
    expect(controller?.kind).toBe('controller');
    if (controller?.kind !== 'controller') throw new Error('Missing controller');
    expect(controller.data.tasks[0]).toMatchObject({ name: 'MainTask', scheduledProgramNames: ['MainProgram'] });
    const program = controller.data.programs[0];
    expect(program).toMatchObject({ name: 'MainProgram', mainRoutineName: 'Test_DOW' });
    const routine = program.routines.find(item => item.name === 'Test_DOW')!;
    expect(routine.rungs.map(rung => rung.number)).toEqual([0, 1, 2, 3]);
    expect(routine.rungs[1].raw).toBe(`${contact}(Test_CurrentDate)OTE(Result);`);
    expect(routine.rungs[1].comment).toBe('Check the selected date.');
  });

  it('changes exactly one rung and its owning routine and program through the existing comparison', () => {
    const result = diffDocuments({ state: 'present', source: reference('previous') },
      { state: 'present', source: reference('current') });
    expect(result.coverage.typed).toBe('available');
    expect(result.typed?.programs).toHaveLength(1);
    expect(result.typed?.programs[0]).toMatchObject({ name: 'MainProgram', kind: 'modified',
      routineDiffs: [{ name: 'Test_DOW', kind: 'modified', rungDiffs: [{ kind: 'modified' }] }] });
    expect(result.typed?.summary).toMatchObject({
      totalChanges: 3,
      programs: { added: 0, removed: 0, modified: 1 },
      routines: { added: 0, removed: 0, modified: 1 },
      rungs: { added: 0, removed: 0, modified: 1 },
    });
    expect(result.typed?.controllerInfo.changes).toEqual([]);
    for (const group of ['tasks', 'tags', 'dataTypes', 'aois', 'modules'] as const) {
      expect(result.typed?.[group], group).toEqual([]);
    }
    expect(result.typed?.programs[0].routineDiffs[0].rungDiffs?.[0]).toMatchObject({
      oldRung: { number: 1, raw: 'XIC(Test_CurrentDate)OTE(Result);' },
      newRung: { number: 1, raw: 'XIO(Test_CurrentDate)OTE(Result);' },
    });
  });

  it('has complete test-generated v2 inventories with independently verified bytes', () => {
    for (const side of ['previous', 'current']) {
      const root = join(fixture, `${side}.preview`);
      const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
      expect(manifest.schemaVersion).toBe(2);
      expect(manifest.fixture.testGenerated).toBe(true);
      expect(manifest.generator).toMatchObject({ formatVersion: 2,
        vendorRevision: '923a9675a53637515c8a5088ff7eed41a9b3eb82' });
      expect(manifest.generator.configurationSha256).toBe(sha256(readFileSync(
        join(root, 'RSLogix5000Content/export-options.yaml'))));
      expect(manifest.files.map((entry: { path: string }) => entry.path).sort())
        .toEqual(paths(root).filter(path => path !== 'manifest.json'));
      for (const entry of manifest.files) {
        const bytes = readFileSync(join(root, entry.path));
        expect(bytes.byteLength, `${side}: ${entry.path} size`).toBe(entry.sizeBytes);
        expect(sha256(bytes), `${side}: ${entry.path} digest`).toBe(entry.sha256);
      }
    }
    const previous = join(fixture, 'previous.preview');
    const current = join(fixture, 'current.preview');
    expect(paths(previous)).toEqual(paths(current));
    expect(paths(previous).filter(path => !readFileSync(join(previous, path)).equals(readFileSync(join(current, path)))))
      .toEqual([routinePath, 'manifest.json']);
    expect(readFileSync(join(previous, routinePath), 'utf8').replace('XIC(Test_CurrentDate)', 'XIO(Test_CurrentDate)'))
      .toBe(readFileSync(join(current, routinePath), 'utf8'));
  });

  it('retains a formatting-only source difference with no supported changes', () => {
    const source = reference('previous');
    const formatted = `${source.replace(/\r?\n/g, '\r\n')}\r\n`;
    expect(formatted).not.toBe(source);
    const result = diffDocuments({ state: 'present', source }, { state: 'present', source: formatted });
    expect(result.typed?.summary.totalChanges).toBe(0);
    expect(result.source.status).toBe('different');
  });
});
