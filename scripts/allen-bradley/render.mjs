import { mkdirSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { slug } from './extract.mjs';

const cell = (value) =>
  String(value ?? '—')
    .replaceAll('|', '\\|')
    .replace(/[\r\n]+/g, ' ')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
export const entryFilename = (entry) => `${slug(entry.title)}-${entry.id.split(':').at(-1)}.md`;
function table(headers, rows) {
  return [
    `| ${headers.map(cell).join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
    ...rows.map((row) => `| ${headers.map((_, i) => cell(row[i])).join(' | ')} |`),
    '',
  ].join('\n');
}
export function renderEntry(entry) {
  const lines = [
    `# ${entry.title}`,
    '',
    `Logix Designer ${entry.version} · ${entry.kind}`,
    '',
    entry.summary ?? 'See the source topic for the purpose of this construct.',
    '',
    ...entry.qualifications,
    '',
  ];
  lines.push(
    '## Languages',
    '',
    table(
      ['Language', 'Availability', 'Source evidence'],
      entry.languages.map((l) => [l.language, l.availability, [...new Set(l.evidence)].join('; ')])
    )
  );
  lines.push(
    table(
      ['Language', 'Form', 'Operand tables', 'Member tables'],
      (entry.interfaces ?? []).map((i) => [
        i.language,
        i.form,
        i.operandTables.join(', '),
        i.memberTables.join(', '),
      ])
    )
  );
  if (entry.mnemonics.length > 1)
    lines.push(
      `This source topic documents ${entry.mnemonics.map((m) => `\`${m}\``).join(', ')}. Instruction-specific tables retain their labels.`,
      ''
    );
  if (entry.syntax.length)
    lines.push(
      '## Source syntax',
      '',
      ...entry.syntax.flatMap((s) => [`**${s.language}**`, '', '```text', s.text, '```', ''])
    );
  for (const s of entry.syntaxSignatures ?? [])
    lines.push(
      table(
        [`${s.instruction} argument`, 'Position', 'Matching source fields'],
        s.arguments.map((a) => [
          a.name,
          a.position,
          a.matchingFields.map((f) => `${f.table} row ${f.row}`).join('; ') ||
            'No documented matching type/role',
        ])
      )
    );
  lines.push(
    '## Operands and members',
    '',
    'Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.',
    ''
  );
  for (const n of entry.noOperands ?? [])
    lines.push(
      `Source declares no operands for ${n.language ?? 'the documented interface'}: ${n.evidence}`,
      ''
    );
  for (const t of entry.tables) {
    lines.push(
      `<a id="${t.id}"></a>`,
      '',
      `### ${t.section} — ${t.kind} (${t.id})`,
      '',
      `Language: ${t.language ?? 'shared or unspecified'}; form: ${t.form}; instruction: ${t.instruction ?? 'shared or unspecified'}${t.structure ? `; structure: ${t.structure}` : ''}.`,
      '',
      table(t.headers, t.rows)
    );
    lines.push(
      table(
        ['Name', 'Role', 'Access', 'Basis', 'Required', 'Default', 'Limits'],
        t.fields.map((f) => [
          f.name,
          f.direction.role ?? 'unknown',
          f.direction.access ?? 'unknown',
          f.direction.basis,
          f.required === null ? 'not stated' : f.required ? 'yes' : 'no',
          f.default,
          f.limits,
        ])
      )
    );
  }
  if (entry.constructTables?.length)
    lines.push(
      '## Operators, constructs and qualifiers',
      '',
      ...entry.constructTables.flatMap((t) => [
        `### ${t.section} (${t.id})`,
        '',
        table(t.headers, t.rows),
      ])
    );
  if (entry.notes.length)
    lines.push(
      '## Interface notes',
      '',
      ...entry.notes.map((n) => `- ${n.language ?? 'Shared'} / ${n.form}: ${n.text}`),
      ''
    );
  if (entry.issues.length)
    lines.push(
      '## Source uncertainties and extraction notices',
      '',
      ...entry.issues.map(
        (i) =>
          `- **${i.code}**${i.table ? ` (${i.table}${i.field ? `, ${i.field}` : ''})` : ''}: ${i.detail}`
      ),
      ''
    );
  if (entry.relatedEntries?.length)
    lines.push(
      '## Related reference topics',
      '',
      ...entry.relatedEntries.map((r) => `- [${r.title}](${r.filename})`),
      ''
    );
  lines.push(
    '## Sources',
    '',
    'Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.',
    ''
  );
  for (const s of entry.sources)
    lines.push(
      '- `' + s.path + '` — SHA-256 `' + s.sha256 + '`',
      ...s.tocPaths.map((p) => `  - ${p.join(' → ')}`)
    );
  return lines.join('\n') + '\n';
}
export function renderReference(catalog, coverage, destination) {
  const dir = join(destination, 'docs/allen-bradley', catalog.version);
  mkdirSync(dir, { recursive: true });
  const expectedFiles = new Set([
    'README.md',
    'RLL.md',
    'ST.md',
    'FBD.md',
    'SFC.md',
    ...catalog.entries.map(entryFilename),
  ]);
  // This directory contains generated pages only. Never remove non-Markdown files.
  for (const file of readdirSync(dir))
    if (file.endsWith('.md') && !expectedFiles.has(file)) unlinkSync(join(dir, file));
  for (const entry of catalog.entries)
    writeFileSync(join(dir, entryFilename(entry)), renderEntry(entry));
  for (const language of ['RLL', 'ST', 'FBD', 'SFC']) {
    const entries = catalog.entries.filter((e) =>
      e.languages.some((l) => l.language === language && l.availability !== 'unavailable')
    );
    writeFileSync(
      join(dir, language + '.md'),
      `# ${language} — Logix Designer ${catalog.version}\n\n` +
        'This index lists topics documenting this language. Combined topics retain their instruction-specific tables and source syntax; a topic-level language declaration does not imply every mnemonic supports every form.\n\n' +
        table(
          ['Instruction or construct', 'Kind', 'Forms'],
          entries.map((e) => [
            `[${e.title}](${entryFilename(e)})`,
            e.kind,
            e.interfaces
              .filter((i) => i.language === language)
              .map((i) => i.form)
              .join(', '),
          ])
        )
    );
  }
  const lines = [
    `# Allen-Bradley reference — ${catalog.version}`,
    '',
    'Generated from the installed English Logix Designer HTML help. This reference documents interfaces; it does not change parser or renderer behavior.',
    '',
    '[RLL](RLL.md) · [ST](ST.md) · [FBD](FBD.md) · [SFC](SFC.md)',
    '',
    `${coverage.htmlFiles} HTML files inventoried; ${coverage.candidateTopics} candidate topics inspected; ${coverage.entries} catalog entries; ${coverage.duplicates} duplicate topics retained as source references. Entries can document multiple instruction identities. These numbers are not a count of distinct callable instructions.`,
    '',
    '## Index',
    '',
    table(
      ['Instruction or construct', 'Identities', 'Languages'],
      catalog.entries.map((e) => [
        `[${e.title}](${entryFilename(e)})`,
        e.identities.map((i) => i.name).join(', '),
        e.languages
          .map((l) => `${l.language}${l.availability === 'unavailable' ? ' (unavailable)' : ''}`)
          .join(', '),
      ])
    ),
    '## Notices',
    '',
    ...Object.entries(coverage.issueCounts).map(([code, count]) => `- ${code}: ${count}`),
    '',
  ];
  writeFileSync(join(dir, 'README.md'), lines.join('\n'));
}
