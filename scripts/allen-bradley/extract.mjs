import { createHash } from 'node:crypto';
import { JSDOM } from 'jsdom';

export const LANGUAGES = ['RLL', 'ST', 'FBD', 'SFC'];
export const normalize = (value) =>
  String(value ?? '')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
export const fingerprint = (value) => createHash('sha256').update(value).digest('hex');
export const slug = (value) =>
  normalize(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
const text = (node) => normalize(node?.textContent);
const isTypeHeader = (value) => /data\s*type\b|^type\b/i.test(value);

// Expand spans before interpreting columns. Some legacy tables put a callout before
// their actual header; others use a rowspan to share a description across members.
export function tableGrid(table) {
  const grid = [];
  const rows = [...table.querySelectorAll('tr')].filter((row) => row.closest('table') === table);
  for (let r = 0; r < rows.length; r++) {
    grid[r] ??= [];
    let c = 0;
    for (const cell of rows[r].cells) {
      while (grid[r][c] !== undefined) c++;
      const copy = cell.cloneNode(true);
      for (const child of copy.querySelectorAll('table')) child.remove();
      for (const br of copy.querySelectorAll('br')) br.replaceWith(' ');
      for (const block of copy.querySelectorAll('p,li,div')) block.append(' ');
      const value = text(copy);
      const rowSpan = Math.min(cell.rowSpan || rows.length - r, rows.length - r);
      const colSpan = Math.min(cell.colSpan || 1, 100);
      for (let dr = 0; dr < rowSpan; dr++) {
        grid[r + dr] ??= [];
        for (let dc = 0; dc < colSpan; dc++) grid[r + dr][c + dc] = value;
      }
      c += colSpan;
    }
  }
  return grid.map((row) => Array.from({ length: row.length }, (_, i) => row[i] ?? ''));
}

function languageHeading(value) {
  const v = normalize(value).replace(/:$/, '');
  if (/^(?:Relay )?Ladder (?:Diagrams?|Logic)$/i.test(v)) return ['RLL', 'instruction'];
  if (/^Structured Text$/i.test(v)) return ['ST', 'instruction'];
  if (/^(?:Sequential Function Chart(?: \(SFC\))?|SFC)$/i.test(v)) return ['SFC', 'element'];
  if (/^Function Block(?: Diagram)?$/i.test(v)) return ['FBD', 'unspecified'];
  if (/^FBD Block$/i.test(v)) return ['FBD', 'block'];
  if (/^FBD Function$/i.test(v)) return ['FBD', 'function'];
  return null;
}

function headerInfo(rows) {
  for (let i = 0; i < Math.min(rows.length, 6); i++) {
    const headers = rows[i];
    const typeColumn = headers.findIndex(isTypeHeader);
    const nameColumn = headers.findIndex((h) =>
      /^(?:(?:input|output|in.?out)(?:\s+(?:operand|parameter|member)s?)?|operands?|parameters?|members?|name|element|mnemonic|component)(?:\b|$)/i.test(
        h
      )
    );
    const taskColumn = headers.findIndex((h) => /check or set this (?:member|number)/i.test(h));
    if (
      (typeColumn >= 0 || headers.some((h) => /^(?:description|details|format)$/i.test(h))) &&
      (nameColumn >= 0 || taskColumn >= 0)
    ) {
      return {
        index: i,
        headers,
        nameColumn: taskColumn >= 0 ? taskColumn : nameColumn,
        kind:
          taskColumn >= 0
            ? 'members'
            : /member|parameter|mnemonic/i.test(headers[nameColumn])
              ? 'members'
              : 'operands',
      };
    }
  }
  return null;
}

function direction(sourceLabel, description) {
  // Names such as SBR's "Input Par" are deliberately not examined here.
  const role = /in.?out/i.test(sourceLabel)
    ? 'inout'
    : /^input\b/i.test(sourceLabel)
      ? 'input'
      : /^output\b/i.test(sourceLabel)
        ? 'output'
        : null;
  if (role)
    return {
      role,
      access: role === 'inout' ? 'read-write' : role === 'input' ? 'read' : 'write',
      basis: 'source-label',
      evidence: sourceLabel,
    };
  if (
    /\b(?:tag (?:in this routine )?(?:to store|into which to copy)|tag in this routine to copy result|destination (?:tag|for)|store(?:s)? (?:the )?result)\b/i.test(
      description
    )
  ) {
    return { role: 'output', access: 'write', basis: 'derived', evidence: description };
  }
  if (
    /\b(?:data from this routine to copy|value to (?:add|subtract|multiply|divide|compare)|source (?:tag|value)|enter the time in)\b/i.test(
      description
    )
  ) {
    return { role: 'input', access: 'read', basis: 'derived', evidence: description };
  }
  return { role: null, access: null, basis: 'unknown', evidence: null };
}

function fieldsFromTable(headers, rows, nameColumn, sourceLabel, tableId) {
  const descIndex = headers.findIndex((h) => /^(?:description|details|enter)$/i.test(h));
  const formatIndex = headers.findIndex((h) => /^format$/i.test(h));
  const typeIndices = headers.flatMap((h, i) => (isTypeHeader(h) ? [i] : []));
  let instruction = null;
  const groups = [];
  rows.forEach((row, index) => {
    if (row.length > 1 && row.every((cell) => cell === row[0])) {
      instruction = row[0].match(/^([A-Z0-9_]+) instruction$/i)?.[1]?.toUpperCase() ?? instruction;
      return;
    }
    if (!row[nameColumn] || row[nameColumn] === headers[nameColumn]) return;
    const previous = groups.at(-1);
    if (previous && previous.name === row[nameColumn] && previous.instruction === instruction) {
      previous.rows.push(row);
      previous.sourceRows.push(index + 1);
    } else
      groups.push({ name: row[nameColumn], instruction, rows: [row], sourceRows: [index + 1] });
  });
  return groups.map((group, index) => {
    const row = headers.map((_, i) =>
      [...new Set(group.rows.map((r) => r[i] ?? '').filter(Boolean))].join(' ')
    );
    const description = row[descIndex] ?? '';
    const required = /\b(?:parameters?|operands?) (?:are|is) optional\b|^\(?Optional\b/i.test(
      description
    )
      ? false
      : /\b(?:parameters?|operands?) (?:are|is) required\b|^Required\b/i.test(description)
        ? true
        : null;
    return {
      name: group.name,
      order: index + 1,
      sourceLabel,
      instruction: group.instruction,
      dataTypes: typeIndices.map((i) => ({ qualification: headers[i], value: row[i] ?? '' })),
      format: formatIndex < 0 ? null : (row[formatIndex] ?? null),
      description,
      required,
      default: description.match(/\bDefault\s*(?:is|=|:)?\s*.*?(?:\.(?=\s|$)|$)/i)?.[0] ?? null,
      limits:
        description.match(
          /\b(?:Valid\s*=|Range\s*[:=]|maximum of|maximum\s+\d).*?(?:\.(?=\s|$)|$)/i
        )?.[0] ?? null,
      direction: direction(sourceLabel, description),
      source: { table: tableId, row: group.sourceRows[0], rows: group.sourceRows },
    };
  });
}

export function parseTopic(html, { version, path, tocPaths = [] }) {
  // Parse only static markup. No scripts, resources or remote URLs are executed.
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1];
  const fragment = JSDOM.fragment(main ?? html);
  const root = fragment.querySelector('#content_section') ?? fragment;
  for (const e of root.querySelectorAll('script,style,.relatedtopics,nav,header,footer'))
    e.remove();
  const title =
    text(root.querySelector('h1')) ||
    normalize(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]);
  const breadcrumbs = tocPaths;
  const topicId = `${version}:${slug(title)}`;
  const mnemonics = [
    ...new Set(
      [
        ...title.matchAll(
          /\(([A-Za-z][A-Za-z0-9_]*(?:\s*[,/]\s*[A-Za-z][A-Za-z0-9_]*)*)(?:\s+-[^)]*)?\)/g
        ),
      ].flatMap((m) => m[1].split(/\s*[,/]\s*/))
    ),
  ];
  const contentHash = fingerprint(text(root));
  const relatedTopics = [...root.querySelectorAll('a[href]')].flatMap((a) => {
    const href = a.getAttribute('href');
    if (!/\.html?(?:#.*)?$/i.test(href) || /^[a-z]+:/i.test(href)) return [];
    const target = new URL(href, `https://installed-help.invalid/${path}`);
    return [{ path: decodeURIComponent(target.pathname.slice(1)), label: text(a) }];
  });
  const paragraphs = [...root.querySelectorAll('p')]
    .filter((p) => !p.closest('table') && !p.classList.contains('subheading'))
    .map(text);
  const qualification = paragraphs.filter((p) =>
    /^This (?:information|instruction) applies to/i.test(p)
  );
  const summary =
    paragraphs
      .find(
        (p) =>
          p.length > 30 &&
          !/^This (?:information|instruction) applies|^Tip:|^Important:|^Not Available|^This instruction is not available/i.test(
            p
          )
      )
      ?.match(/^.*?[.!?](?:\s|$)|^.{1,400}$/)?.[0]
      ?.trim() ?? null;
  const tables = [];
  const constructTables = [];
  const languages = new Map();
  let phase = 'intro';
  let currentLanguage = null;
  let languageGroup = [];
  let currentForm = 'unspecified';
  let section = 'Introduction';
  let structure = null;
  let instruction = mnemonics.length === 1 ? mnemonics[0] : null;
  const syntax = [];
  const noOperands = [];
  const notes = [];
  const issues = [];
  let tableOrdinal = 0;
  const getLanguage = (lang) => {
    if (!languages.has(lang))
      languages.set(lang, { language: lang, availability: 'documented', evidence: [], syntax: [] });
    return languages.get(lang);
  };
  // Use a single selector to preserve document order in detached legacy roots.
  // jsdom's selector-list ordering can group tag types in a DocumentFragment.
  const events = [...root.querySelectorAll('*')].filter(
    (e) =>
      /^(H[1-5]|P|TABLE|PRE)$/.test(e.tagName) && (!e.closest('table') || e.tagName === 'TABLE')
  );
  for (const e of events) {
    let value = text(e);
    if (e.tagName === 'P' && /^Structured text:\s*\w+\(/i.test(value)) {
      const call = value.replace(/^Structured text:\s*/i, '');
      getLanguage('ST').syntax.push(call);
      syntax.push({ language: 'ST', text: call });
      value = 'Structured Text';
    }
    if (e.tagName === 'P' && currentLanguage && /^\w+\s*\([^;]*\)\s*Operands$/i.test(value)) {
      const call = value.replace(/Operands$/i, '').trim();
      getLanguage(currentLanguage).syntax.push(call);
      syntax.push({ language: currentLanguage, text: call });
      value = 'Operands';
    }
    const combinedLanguage = /^Ladder (?:Diagram|Logic) and Structured Text$/i.test(value);
    const semanticHeading =
      /^(?:Available Languages?|(?:Supported )?Operands?|Description|Execution|Operation|Examples?|Affects Math Status Flags|Major\/Minor Faults)$/i.test(
        value
      ) ||
      languageHeading(value) ||
      combinedLanguage;
    const isHeading =
      /^H[1-5]$/.test(e.tagName) ||
      [...e.classList].some((c) => /^subheading\d*$/.test(c)) ||
      (e.tagName === 'P' && semanticHeading);
    if (isHeading && value) {
      section = value;
      if (/^Available Languages?:?$/i.test(value)) {
        phase = 'availability';
        currentLanguage = null;
      } else if (/^(?:Supported )?Operands?$/i.test(value)) {
        phase = 'interface';
        currentLanguage = null;
        languageGroup = [];
        currentForm = 'unspecified';
        structure = null;
      } else if (
        /^(?:Affects Math|Major\/Minor Faults|Execution|Operation|Examples?|See also)/i.test(value)
      ) {
        phase = 'other';
        currentLanguage = null;
      } else if (/^Description$/i.test(value)) {
        phase = 'description';
        currentLanguage = null;
      }
      const lang = languageHeading(value);
      if (lang) {
        [currentLanguage, currentForm] = lang;
        languageGroup = [currentLanguage];
        structure = null;
        if (phase === 'availability' || phase === 'interface' || phase === 'intro')
          getLanguage(currentLanguage).evidence.push(value);
      }
      if (combinedLanguage) {
        currentLanguage = null;
        languageGroup = ['RLL', 'ST'];
        currentForm = 'instruction';
        for (const l of languageGroup) getLanguage(l).evidence.push(value);
      }
      if (/\bStructure$/i.test(value) && value !== 'Structure')
        structure = value.replace(/\s+Structure$/i, '');
      const instructionHeading = value.replace(/\s+Instruction$/i, '');
      if (mnemonics.includes(instructionHeading)) instruction = instructionHeading;
    }
    if (e.tagName === 'P' && mnemonics.includes(value)) instruction = value;
    if (
      (phase === 'availability' || phase === 'intro') &&
      currentLanguage &&
      !isHeading &&
      e.tagName !== 'TABLE'
    ) {
      const lang = getLanguage(currentLanguage);
      if (/not available|not supported/i.test(value)) {
        lang.availability = 'unavailable';
        lang.evidence.push(value);
      } else if (value && /\(|;|:=/.test(value) && value.length < 1500) {
        lang.syntax.push(value);
        syntax.push({ language: currentLanguage, text: value });
      }
    }
    if (
      phase === 'interface' &&
      !isHeading &&
      e.tagName === 'P' &&
      value &&
      !e.querySelector('img') &&
      value.length < 2500
    ) {
      notes.push({ language: currentLanguage, form: currentForm, section, text: value });
      if (/^(?:None\.?|No operands\.?)$|\bthere are no operands\b/i.test(value))
        noOperands.push({ language: currentLanguage, form: currentForm, evidence: value });
      if (
        /This instruction is not available/i.test(value) &&
        currentLanguage &&
        languages.get(currentLanguage)?.availability === 'documented'
      )
        issues.push({
          code: 'source-availability-inconsistency',
          detail: `The source documents ${currentLanguage} availability but its operand section states: ${value}`,
        });
    }
    if (e.tagName !== 'TABLE') continue;
    tableOrdinal++;
    // A legacy layout table may wrap a real interface table. Inspect each table's
    // own rows rather than discarding nested tables or duplicating their contents.
    const rows = tableGrid(e);
    if (phase === 'availability') {
      for (const row of rows)
        for (const cell of row) {
          const lang = languageHeading(cell);
          if (lang) {
            [currentLanguage, currentForm] = lang;
            getLanguage(currentLanguage).evidence.push(cell);
          } else if (currentLanguage && /not available|not supported/i.test(cell)) {
            getLanguage(currentLanguage).availability = 'unavailable';
            getLanguage(currentLanguage).evidence.push(cell);
          }
        }
    }
    const info = headerInfo(rows);
    const constructHeader = rows.findIndex(
      (row) =>
        row.some((c) =>
          /(?:use this (?:operator|function|construct)|assign this qualifier)/i.test(c)
        ) ||
        (breadcrumbs.flat().some((p) => /Structured Text/i.test(p)) &&
          row.some((c) =>
            /^(?:Term|Operator|Precedence|Order|Character|Comment type|To add a comment)$/i.test(c)
          ))
    );
    if (constructHeader >= 0 && phase !== 'other') {
      constructTables.push({
        id: `table-${tableOrdinal}`,
        section,
        headers: rows[constructHeader],
        rows: rows.slice(constructHeader + 1),
      });
    }
    if (!info) continue;
    if (phase === 'other') continue;
    const id = `table-${tableOrdinal}`;
    const { headers, nameColumn, kind, index } = info;
    const data = rows.slice(index + 1);
    const table = {
      id,
      section,
      language: currentLanguage,
      languages: [...languageGroup],
      form: currentForm,
      instruction,
      structure,
      kind,
      headers,
      rows: data,
      fields: fieldsFromTable(headers, data, nameColumn, headers[nameColumn], id),
    };
    tables.push(table);
  }
  for (const table of tables)
    for (const field of table.fields) {
      if (
        /^ACC$/.test(field.name) &&
        field.dataTypes.some((t) => t.value === 'BOOL') &&
        /time.*milliseconds|accumulated time/i.test(field.description)
      ) {
        issues.push({
          code: 'source-type-inconsistency',
          table: table.id,
          field: field.name,
          detail:
            'Source declares BOOL while describing accumulated time in milliseconds. Preserved without correction.',
        });
      }
      if (!field.dataTypes.some((t) => t.value))
        issues.push({
          code: 'missing-source-type',
          table: table.id,
          field: field.name,
          detail:
            'The source has no separate data-type value for this field; consult its description and format.',
        });
    }
  const stConstruct =
    breadcrumbs.flat().some((p) => /Structured Text (?:Attributes|Components)/i.test(p)) ||
    /^(?:IF_THEN|CASE_OF|FOR_DO|WHILE_DO|REPEAT_UNTIL|EXIT|RETURN)\b/.test(title);
  const sfcConstruct =
    breadcrumbs
      .flat()
      .some((p) => /(?:Sequential Function Chart|SFC).*Instructions|^sfc$/i.test(p)) &&
    !mnemonics.length;
  if (stConstruct && !languages.has('ST'))
    languages.set('ST', {
      language: 'ST',
      availability: 'documented',
      evidence: ['Structured Text topic in the source index'],
      syntax: [],
    });
  if (sfcConstruct && !languages.has('SFC'))
    languages.set('SFC', {
      language: 'SFC',
      availability: 'documented',
      evidence: ['SFC topic in the source index'],
      syntax: [],
    });
  const kind =
    stConstruct || sfcConstruct
      ? 'language-construct'
      : mnemonics.length
        ? 'instruction'
        : 'reference';
  return {
    id: topicId,
    version,
    title,
    kind,
    mnemonics,
    summary,
    qualifications: qualification,
    sources: [{ path, sha256: fingerprint(html), contentSha256: contentHash, tocPaths }],
    languages: [...languages.values()],
    tables,
    constructTables,
    noOperands,
    notes,
    syntax,
    relatedTopics,
    issues,
  };
}

export function qualifyInterfaces(entry) {
  return entry.languages.flatMap((language) => {
    const own =
      language.availability === 'unavailable'
        ? []
        : entry.tables.filter(
            (t) =>
              t.language === language.language ||
              t.languages?.includes(language.language) ||
              (!t.language && !t.languages?.length)
          );
    const forms = [...new Set(own.map((t) => t.form).filter((f) => f !== 'unspecified'))];
    if (!forms.length)
      forms.push(
        language.language === 'SFC'
          ? 'element'
          : language.language === 'FBD'
            ? 'unspecified'
            : entry.kind === 'language-construct'
              ? 'construct'
              : 'instruction'
      );
    return forms.map((form) => {
      if (language.availability === 'unavailable')
        return {
          language: language.language,
          form,
          availability: 'unavailable',
          operandTables: [],
          memberTables: [],
          associationEvidence: [],
        };
      const applicable = own.filter((t) => t.form === form || t.form === 'unspecified');
      const operands = applicable.filter((t) => t.kind === 'operands');
      const types = new Set(
        operands.flatMap((t) => t.fields.flatMap((f) => f.dataTypes.map((d) => d.value)))
      );
      const shared = entry.tables.filter(
        (t) => t.kind === 'members' && t.structure && types.has(t.structure)
      );
      return {
        language: language.language,
        form,
        availability: language.availability,
        operandTables: operands.map((t) => t.id),
        memberTables: [
          ...new Set(
            [...applicable.filter((t) => t.kind === 'members'), ...shared].map((t) => t.id)
          ),
        ],
        associationEvidence: shared.map((t) => ({
          table: t.id,
          basis: 'derived',
          evidence: `Operand data type ${t.structure} matches the documented structure heading.`,
        })),
      };
    });
  });
}

export function syntaxSignatures(entry) {
  const canonical = (value) => value.toLowerCase().replace(/[^a-z0-9]/g, '');
  return entry.syntax.flatMap((s) => {
    const match = s.text.match(/^([A-Za-z][A-Za-z0-9_]*)\s*\(([^;]*)\)\s*;?$/);
    if (!match) return [];
    let depth = 0;
    let part = '';
    const args = [];
    for (const char of match[2]) {
      if (char === ',' && depth === 0) {
        args.push(part.trim());
        part = '';
        continue;
      }
      if (char === '(' || char === '[') depth++;
      if (char === ')' || char === ']') depth--;
      part += char;
    }
    if (part.trim()) args.push(part.trim());
    return [
      {
        language: s.language,
        instruction: match[1],
        sourceText: s.text,
        arguments: args.map((name, index) => ({
          name,
          position: index + 1,
          matchingFields: entry.tables.flatMap((t) =>
            t.fields
              .filter(
                (f) =>
                  (!t.instruction || t.instruction === match[1]) &&
                  (!f.instruction || f.instruction === match[1]) &&
                  canonical(f.name) === canonical(name)
              )
              .map((f) => ({
                table: t.id,
                row: f.source.row,
                basis: 'derived',
                evidence:
                  'Same instruction and normalized operand spelling; source table language remains authoritative.',
              }))
          ),
        })),
      },
    ];
  });
}
