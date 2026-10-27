import { readFileSync, readdirSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  parseTopic,
  fingerprint,
  normalize,
  slug,
  qualifyInterfaces,
  syntaxSignatures,
} from './extract.mjs';
import { renderReference } from './render.mjs';
import { refineDirections } from './refine.mjs';

const repository = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const sourceRoot = option('--sources');
if (!sourceRoot)
  throw new Error(
    'Usage: node scripts/allen-bradley/build.mjs --sources /path/to/help-snapshots [--version v34] [--out /path/to/output]'
  );
const destination = resolve(option('--out') ?? repository);
const cache = option('--cache') ? resolve(option('--cache')) : null;
const parserHash = fingerprint(readFileSync(new URL('./extract.mjs', import.meta.url)));
const versions = readdirSync(sourceRoot, { withFileTypes: true })
  .filter((d) => d.isDirectory() && /^v\d+$/.test(d.name))
  .map((d) => d.name)
  .filter((v) => !option('--version') || v === option('--version'))
  .sort();
if (!versions.length) throw new Error('No v<major> help directories found');
const json = (path, value) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
};
function files(root, dir = root) {
  return readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name, 'en'))
    .flatMap((d) =>
      d.isDirectory()
        ? files(root, join(dir, d.name))
        : /\.html?$/i.test(d.name)
          ? [relative(root, join(dir, d.name)).replaceAll('\\', '/')]
          : []
    );
}
function indexPaths(root) {
  const map = new Map();
  if (existsSync(join(root, 'toc.json'))) {
    function visit(nodes, parents = []) {
      for (const node of nodes) {
        const path = [...parents, node.text];
        if (path.includes('Instruction Set') && node.url) {
          const url = node.url.split('#')[0];
          if (!map.has(url)) map.set(url, []);
          map.get(url).push(path);
        }
        visit(node.children ?? [], path);
      }
    }
    visit(JSON.parse(readFileSync(join(root, 'toc.json'), 'utf8')));
  }
  return map;
}

for (const version of versions) {
  const root = resolve(sourceRoot, version);
  const toc = indexPaths(root);
  const inventory = [];
  const entries = [];
  const dedup = new Map();
  let candidates = 0;
  for (const path of files(root)) {
    const bytes = readFileSync(join(root, path));
    const html = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
    const title = normalize(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? path);
    const tocPaths = toc.get(path) ?? [];
    const inInstructionTree = tocPaths.length || path.startsWith('help/clinset/');
    const linkedLanguage =
      /^(?:common-content|help\/clinset)\//.test(path) &&
      /(?:structured-text|(?:arithmetic|relational|logical|bitwise)-operators|action-qualifier)/i.test(
        path
      );
    const interfaceSignature =
      /Available Languages/.test(html) && /(?:>\s*Operands?\s*<)/i.test(html);
    const row = {
      path,
      title,
      sha256: fingerprint(bytes),
      disposition: 'outside-instruction-scope',
      entry: null,
    };
    inventory.push(row);
    if (!inInstructionTree && !linkedLanguage && !interfaceSignature) continue;
    candidates++;
    if (path.startsWith('help/clinset/'))
      tocPaths.push(['Instruction Set', path.split('/')[2], title]);
    if (
      /<meta name="DC.relation" content="[^"]*(?:structured-text-attributes|st-components--(?:assignments|expressions|constructs))\.html"/i.test(
        html
      )
    )
      tocPaths.push(['Instruction Set', 'Structured Text Attributes', title]);
    if (linkedLanguage && !tocPaths.length)
      tocPaths.push([
        'Instruction Set',
        /action-qualifier/i.test(path) ? 'SFC Instructions' : 'Structured Text Attributes',
        title,
      ]);
    const constructScope = tocPaths
      .flat()
      .some((p) =>
        /Structured Text Attributes|(?:Sequential Function Chart|SFC).*Instructions|^sfc$/i.test(p)
      );
    if (
      !/Available Languages|>\s*Operands?\s*</i.test(html) &&
      !constructScope &&
      !/\([A-Z][A-Z0-9_, ]+\)/.test(title)
    ) {
      row.disposition = 'supporting-topic';
      continue;
    }
    const cachePath = cache
      ? join(
          cache,
          fingerprint(JSON.stringify([parserHash, version, path, row.sha256, tocPaths])) + '.json'
        )
      : null;
    const entry =
      cachePath && existsSync(cachePath)
        ? JSON.parse(readFileSync(cachePath, 'utf8'))
        : parseTopic(html, { version, path, tocPaths });
    if (cachePath && !existsSync(cachePath)) json(cachePath, entry);
    refineDirections(entry);
    if (
      /wiring and programming example|Flow Chart|^(?:Instruction Set|.* Instructions|L8 controllers for tables)/i.test(
        entry.title
      ) &&
      !entry.tables.length &&
      !entry.constructTables.length
    ) {
      row.disposition = 'supporting-topic';
      continue;
    }
    if (
      !entry.tables.length &&
      !entry.constructTables.length &&
      !/Available Languages?|>\s*(?:Supported )?Operands?\s*</i.test(html) &&
      entry.kind !== 'language-construct'
    ) {
      row.disposition = 'supporting-topic';
      continue;
    }
    if (entry.kind === 'reference' && !entry.languages.length && !entry.tables.length) {
      row.disposition = 'supporting-topic';
      continue;
    }
    // Attribute catalog tables alone do not make a page a callable instruction.
    if (entry.kind === 'reference' && !entry.languages.length) {
      row.disposition = 'supporting-topic';
      continue;
    }
    if (entry.kind === 'instruction' && !entry.languages.length && !entry.tables.length) {
      row.disposition = 'supporting-topic';
      continue;
    }
    if (!entry.languages.length)
      entry.issues.push({
        code: 'language-unspecified',
        detail: 'The topic has interface tables but no recognized language declaration.',
      });
    const identity = fingerprint(
      JSON.stringify({
        title: entry.title,
        kind: entry.kind,
        qualifications: entry.qualifications,
        languages: entry.languages,
        tables: entry.tables,
        constructTables: entry.constructTables,
        notes: entry.notes,
        syntax: entry.syntax,
      })
    );
    const previous = dedup.get(identity);
    if (previous) {
      previous.sources.push(...entry.sources);
      row.disposition = 'duplicate-topic';
      row.entry = previous.id;
      continue;
    }
    entry.id += `:${identity.slice(0, 8)}`;
    entry.identities = (entry.mnemonics.length ? entry.mnemonics : [slug(entry.title)]).map(
      (name) => ({ name, kind: entry.kind })
    );
    for (const t of entry.constructTables) {
      const index = t.headers.findIndex((h) =>
        /(?:use this (?:operator|function|construct)|assign this qualifier)/i.test(h)
      );
      for (const row of t.rows)
        if (row[index])
          entry.identities.push({
            name: row[index],
            kind: /qualifier/i.test(t.headers[index])
              ? 'qualifier'
              : /function/i.test(t.headers[index])
                ? 'function'
                : /operator/i.test(t.headers[index])
                  ? 'operator'
                  : 'construct',
            sourceTable: t.id,
          });
    }
    entry.interfaces = qualifyInterfaces(entry);
    entry.syntaxSignatures = syntaxSignatures(entry);
    if (!entry.tables.length && !entry.constructTables.length && !entry.noOperands.length)
      entry.issues.push({
        code: 'no-interface-table',
        detail:
          'No typed operand/member or construct table is present or recognized; consult the source syntax.',
      });
    dedup.set(identity, entry);
    entries.push(entry);
    row.disposition = 'catalogued';
    row.entry = entry.id;
    if (candidates % 100 === 0) console.log(`${version}: inspected ${candidates} candidate topics`);
  }
  const missingIndexTargets = [...toc.keys()].filter((path) => !existsSync(join(root, path)));
  const sourceEntries = new Map(entries.flatMap((e) => e.sources.map((s) => [s.path, e])));
  for (const e of entries) {
    e.relatedEntries = [
      ...new Map(
        e.relatedTopics.flatMap((t) => {
          const target = sourceEntries.get(t.path);
          return target && target.id !== e.id
            ? [
                [
                  target.id,
                  {
                    entry: target.id,
                    title: target.title,
                    sourcePath: t.path,
                    filename: `${slug(target.title)}-${target.id.split(':').at(-1)}.md`,
                  },
                ],
              ]
            : [];
        })
      ).values(),
    ];
  }
  const catalog = {
    schemaVersion: 1,
    version,
    sourceKind: 'installed-logix-designer-html-help',
    locale: 'en-US',
    entries: entries.sort((a, b) => a.id.localeCompare(b.id, 'en')),
  };
  const coverage = {
    schemaVersion: 1,
    version,
    htmlFiles: inventory.length,
    candidateTopics: candidates,
    entries: entries.length,
    sourceTopics: inventory.filter((r) => r.entry).length,
    duplicates: inventory.filter((r) => r.disposition === 'duplicate-topic').length,
    missingIndexTargets,
    issueCounts: {},
    inventory,
  };
  for (const entry of entries)
    for (const issue of entry.issues)
      coverage.issueCounts[issue.code] = (coverage.issueCounts[issue.code] ?? 0) + 1;
  json(join(destination, 'catalog/allen-bradley', version, 'catalog.json'), catalog);
  json(join(destination, 'catalog/allen-bradley', version, 'coverage.json'), coverage);
  renderReference(catalog, coverage, destination);
  console.log(
    `${version}: ${inventory.length} HTML files; ${candidates} candidates; ${entries.length} catalog entries; ${coverage.duplicates} duplicates; issues ${JSON.stringify(coverage.issueCounts)}`
  );
}
