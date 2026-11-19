import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const require = createRequire(new URL('../../package.json', import.meta.url));
const source = (description: string) => `<RSLogix5000Content TargetType="Controller" TargetName="C"><Controller Name="C"><Description>${description}</Description><Programs/></Controller></RSLogix5000Content>`;

describe.each(['esm', 'commonjs'])('built public %s inspectable comparison contract', mode => {
  const publicAPI = () => mode === 'commonjs' ? Promise.resolve(require('ladder-visualizer'))
    : import(new URL('../../dist/index.js', import.meta.url).href);

  it('exports shared ST presentation', async () => {
    const api = await publicAPI();
    expect(typeof api.StructuredTextComparison).toBe('function');
  });

  it('removes the numeric comparison badge', async () => {
    const api = await publicAPI();
    expect('ChangeCountBadge' in api).toBe(false);
  });

  it('keeps controller-description changes inspectable without aggregate models', async () => {
    const api = await publicAPI();
    const comparison = api.diffDocuments({ state: 'present', source: source('Previous description') },
      { state: 'present', source: source('Current description') });
    expect(comparison.typed.controllerInfo.changes).toContainEqual({ property: 'description',
      oldValue: 'Previous description', newValue: 'Current description' });
    expect(comparison.typed).not.toHaveProperty('summary');
  });
});

it('ships declarations for shared ST without removed count models', () => {
  for (const name of ['index.d.ts', 'index.d.cts']) {
    const declarations = readFileSync(new URL(`../../dist/${name}`, import.meta.url), 'utf8');
    expect(/\b(?:ChangeCountBadge|L5XDiffSummary|parameterSummary|localTagSummary|rungsAdded|rungsRemoved|rungsModified|totalChanges)\b/.test(declarations), `${name} omits comparison count models`).toBe(false);
    expect(declarations.includes('StructuredTextComparisonProps'), `${name} exports ST presentation props`).toBe(true);
  }
});

it('ships the shared comparison styles through the public stylesheet', () => {
  expect(readFileSync(new URL('../../dist/styles/index.css', import.meta.url), 'utf8').includes('.st-comparison')).toBe(true);
});
