import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const catalogs = ['v34', 'v38'].map((v) =>
  JSON.parse(
    readFileSync(new URL(`../../catalog/allen-bradley/${v}/catalog.json`, import.meta.url), 'utf8')
  )
);
const find = (catalog, mnemonic) => {
  const entry = catalog.entries.find((e) => e.mnemonics.includes(mnemonic));
  assert(entry, `${catalog.version}: missing ${mnemonic}`);
  return entry;
};

for (const catalog of catalogs) {
  test(`${catalog.version}: ADD language and form differences remain separate`, () => {
    const e = find(catalog, 'ADD');
    assert.equal(e.languages.find((l) => l.language === 'ST').availability, 'unavailable');
    assert.deepEqual(
      e.interfaces.filter((i) => i.language === 'FBD').map((i) => i.form),
      ['block', 'function']
    );
    const ladder = e.tables.find((t) => t.kind === 'operands' && t.language === 'RLL');
    assert.deepEqual(
      ladder.fields.map((f) => f.name),
      ['SourceA', 'SourceB', 'Dest']
    );
    assert(ladder.fields[0].dataTypes.length >= 2, 'Controller qualifications must not collapse');
  });

  test(`${catalog.version}: TONR shares typed structures but preserves the source contradiction`, () => {
    const e = find(catalog, 'TONR');
    assert.equal(e.languages.find((l) => l.language === 'RLL').availability, 'unavailable');
    const st = e.interfaces.find((i) => i.language === 'ST');
    assert(st.memberTables.length >= 2);
    const acc = e.tables.flatMap((t) => t.fields).find((f) => f.name === 'ACC');
    assert.equal(acc.dataTypes[0].value, 'BOOL');
    assert(e.issues.some((i) => i.code === 'source-type-inconsistency'));
  });

  test(`${catalog.version}: combined subroutine instructions retain variadic operands and ST count`, () => {
    const e = find(catalog, 'JSR');
    const sbr = e.tables.find((t) => t.instruction === 'SBR');
    assert(sbr);
    assert.equal(sbr.fields[0].direction.role, 'output');
    assert.equal(sbr.fields[0].direction.basis, 'derived');
    assert(sbr.fields[0].description.includes('40'));
    const jsr = e.syntaxSignatures.find((s) => s.instruction === 'JSR');
    assert(jsr.arguments.some((a) => a.name === 'InputCount' && !a.matchingFields.length));
  });

  test(`${catalog.version}: SFC qualifiers and ST operators are included as constructs`, () => {
    const action = catalog.entries.find(
      (e) => e.title === (catalog.version === 'v34' ? 'Action' : 'Action and Boolean Action')
    );
    assert(action && action.constructTables.length);
    assert(action.identities.some((i) => i.name === 'N' && i.kind === 'qualifier'));
    assert(
      catalog.entries.some((e) => e.identities.some((i) => i.name === '+' && i.kind === 'operator'))
    );
    assert(catalog.entries.some((e) => e.title === 'IF_THEN' && e.kind === 'language-construct'));
  });

  test(`${catalog.version}: mixed-case names and merged operands survive extraction`, () => {
    assert(find(catalog, 'IsINF').tables.some((t) => t.fields.some((f) => f.name === 'Source')));
    const pid = find(catalog, 'PID');
    const operands = pid.tables.find((t) => t.language === 'RLL' && t.kind === 'operands');
    const pv = operands.fields.find((f) => f.name === 'Process variable');
    assert(pv.source.rows.length > 1 || pv.dataTypes.some((t) => t.value.includes('REAL')));
    assert(pv.dataTypes.some((t) => t.value.includes('REAL')));
  });
}

test('version-specific controller qualifications are not overwritten', () => {
  const older = find(catalogs[0], 'ADD');
  const newer = find(catalogs[1], 'ADD');
  assert(!older.qualifications.join(' ').includes('5590'));
  assert(newer.qualifications.join(' ').includes('5590'));
});
