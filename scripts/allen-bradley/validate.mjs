import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { catalogSchema } from './schema.mjs';
import { renderEntry, entryFilename } from './render.mjs';
import { fingerprint } from './extract.mjs';

const repository = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const root = resolve(option('--root') ?? repository);
const sourceRoot = option('--sources');
const catalogRoot = join(root, 'catalog/allen-bradley');
const validate = new Ajv({ allErrors: true }).compile(catalogSchema);
const versions = readdirSync(catalogRoot)
  .filter((name) => /^v\d+$/.test(name))
  .sort();
assert(versions.length, 'No catalogs found');
assert.deepEqual(
  JSON.parse(readFileSync(join(repository, 'catalog/allen-bradley/catalog.schema.json'), 'utf8')),
  catalogSchema,
  'Generated schema is stale'
);
for (const version of versions) {
  const catalog = JSON.parse(readFileSync(join(catalogRoot, version, 'catalog.json'), 'utf8'));
  const coverage = JSON.parse(readFileSync(join(catalogRoot, version, 'coverage.json'), 'utf8'));
  assert(validate(catalog), JSON.stringify(validate.errors?.slice(0, 12), null, 2));
  assert.equal(catalog.version, version);
  assert.equal(coverage.version, version);
  assert.equal(catalog.entries.length, coverage.entries);
  assert.equal(coverage.inventory.length, coverage.htmlFiles);
  assert.equal(
    new Set(coverage.inventory.map((s) => s.path)).size,
    coverage.htmlFiles,
    'Duplicate inventory path'
  );
  assert.deepEqual(coverage.missingIndexTargets, [], 'Source index contains missing targets');
  const ids = new Set();
  const sources = new Map();
  const issueCounts = {};
  let fields = 0;
  let derived = 0;
  let unknown = 0;
  for (const entry of catalog.entries) {
    assert(!ids.has(entry.id), `Duplicate identity: ${entry.id}`);
    ids.add(entry.id);
    assert.equal(entry.version, version);
    const tableIds = new Set([...entry.tables, ...entry.constructTables].map((t) => t.id));
    assert.equal(
      tableIds.size,
      entry.tables.length + entry.constructTables.length,
      `${entry.id}: duplicate table identity`
    );
    for (const source of entry.sources) {
      assert(!sources.has(source.path), `${source.path}: source assigned to multiple entries`);
      assert(
        !source.path.includes('..') && !source.path.includes('\\') && !source.path.startsWith('/'),
        'Source path must be portable and relative'
      );
      sources.set(source.path, { entry: entry.id, sha256: source.sha256 });
    }
    for (const t of entry.tables)
      for (const f of t.fields) {
        fields++;
        assert.equal(f.source.table, t.id);
        assert(f.source.rows.length && f.source.rows.every((row) => row <= t.rows.length));
        assert.equal(f.source.row, f.source.rows[0]);
        if (f.direction.basis === 'unknown') {
          unknown++;
          assert.equal(f.direction.role, null);
          assert.equal(f.direction.access, null);
        } else {
          assert(f.direction.evidence);
          assert(f.direction.role);
          assert(f.direction.access);
        }
        if (f.direction.basis === 'derived') {
          derived++;
          assert(f.description.includes(f.direction.evidence));
        }
      }
    for (const i of entry.interfaces) {
      for (const id of [...i.operandTables, ...i.memberTables])
        assert(tableIds.has(id), `${entry.id}: dangling table ${id}`);
      if (i.availability === 'unavailable')
        assert.equal(i.operandTables.length + i.memberTables.length, 0);
    }
    for (const i of entry.issues) {
      issueCounts[i.code] = (issueCounts[i.code] ?? 0) + 1;
      if (i.table) assert(tableIds.has(i.table));
    }
    const doc = join(root, 'docs/allen-bradley', version, entryFilename(entry));
    assert(existsSync(doc), `Missing generated page: ${doc}`);
    assert.equal(readFileSync(doc, 'utf8'), renderEntry(entry), `${doc}: stale generated content`);
  }
  for (const source of coverage.inventory) {
    if (source.entry) {
      assert(ids.has(source.entry), `${source.path}: missing entry`);
      assert.deepEqual(sources.get(source.path), { entry: source.entry, sha256: source.sha256 });
    } else assert(!sources.has(source.path));
    if (sourceRoot)
      assert.equal(
        fingerprint(readFileSync(join(sourceRoot, version, source.path))),
        source.sha256,
        `${source.path}: source fingerprint changed`
      );
  }
  assert.equal(sources.size, coverage.sourceTopics);
  assert.equal(
    coverage.inventory.filter((s) => s.disposition === 'duplicate-topic').length,
    coverage.duplicates
  );
  assert.deepEqual(issueCounts, coverage.issueCounts);
  const expectedFiles = new Set([
    'README.md',
    'RLL.md',
    'ST.md',
    'FBD.md',
    'SFC.md',
    ...catalog.entries.map(entryFilename),
  ]);
  const actualFiles = readdirSync(join(root, 'docs/allen-bradley', version));
  assert.deepEqual(
    [...expectedFiles].sort(),
    actualFiles.sort(),
    'Stale or untracked generated reference pages'
  );
  console.log(
    `${version}: validated ${catalog.entries.length} entries, ${fields} operand/member definitions, ${derived} derived and ${unknown} unknown directions; ${sources.size} traced source topics${sourceRoot ? '; all source fingerprints verified' : ''}.`
  );
}
