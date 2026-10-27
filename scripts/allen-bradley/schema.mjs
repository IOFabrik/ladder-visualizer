import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const string = { type: 'string' };
const nullable = { type: ['string', 'null'] };
const integer = { type: 'integer', minimum: 1 };
const strings = { type: 'array', items: string };
const array = (items) => ({ type: 'array', items });
const object = (properties, required = Object.keys(properties)) => ({
  type: 'object',
  properties,
  required,
  additionalProperties: false,
});
const language = { enum: ['RLL', 'ST', 'FBD', 'SFC'] };
const nullableLanguage = { enum: ['RLL', 'ST', 'FBD', 'SFC', null] };
const form = { enum: ['instruction', 'element', 'construct', 'block', 'function', 'unspecified'] };
const availability = { enum: ['documented', 'unavailable'] };
const evidence = object({ table: string, basis: { const: 'derived' }, evidence: string });
const field = object({
  name: string,
  order: integer,
  sourceLabel: string,
  instruction: nullable,
  dataTypes: array(object({ qualification: string, value: string })),
  format: nullable,
  description: string,
  required: { type: ['boolean', 'null'] },
  default: nullable,
  limits: nullable,
  direction: object({
    role: { enum: ['input', 'output', 'inout', null] },
    access: { enum: ['read', 'write', 'read-write', null] },
    basis: { enum: ['source-label', 'derived', 'unknown'] },
    evidence: nullable,
  }),
  source: object({ table: string, row: integer, rows: array(integer) }),
});
const rows = array(strings);
const source = object({
  path: string,
  sha256: { type: 'string', pattern: '^[0-9a-f]{64}$' },
  contentSha256: { type: 'string', pattern: '^[0-9a-f]{64}$' },
  tocPaths: array(strings),
});
const entry = object({
  id: string,
  version: { type: 'string', pattern: '^v[0-9]+$' },
  title: string,
  kind: { enum: ['instruction', 'language-construct', 'reference'] },
  mnemonics: strings,
  summary: nullable,
  qualifications: strings,
  sources: { ...array(source), minItems: 1 },
  languages: array(object({ language, availability, evidence: strings, syntax: strings })),
  tables: array(
    object({
      id: string,
      section: string,
      language: nullableLanguage,
      languages: array(language),
      form,
      instruction: nullable,
      structure: nullable,
      kind: { enum: ['operands', 'members'] },
      headers: strings,
      rows,
      fields: array(field),
    })
  ),
  constructTables: array(object({ id: string, section: string, headers: strings, rows })),
  noOperands: array(object({ language: nullableLanguage, form, evidence: string })),
  notes: array(object({ language: nullableLanguage, form, section: string, text: string })),
  syntax: array(object({ language, text: string })),
  relatedTopics: array(object({ path: string, label: string })),
  relatedEntries: array(
    object({ entry: string, title: string, sourcePath: string, filename: string })
  ),
  issues: array(
    object({ code: string, table: string, field: string, detail: string }, ['code', 'detail'])
  ),
  identities: array(object({ name: string, kind: string, sourceTable: string }, ['name', 'kind'])),
  interfaces: array(
    object({
      language,
      form,
      availability,
      operandTables: strings,
      memberTables: strings,
      associationEvidence: array(evidence),
    })
  ),
  syntaxSignatures: array(
    object({
      language,
      instruction: string,
      sourceText: string,
      arguments: array(
        object({
          name: string,
          position: integer,
          matchingFields: array(
            object({ table: string, row: integer, basis: { const: 'derived' }, evidence: string })
          ),
        })
      ),
    })
  ),
});
export const catalogSchema = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  title: 'Installed Allen-Bradley instruction interface catalog',
  ...object({
    schemaVersion: { const: 1 },
    version: { type: 'string', pattern: '^v[0-9]+$' },
    sourceKind: { const: 'installed-logix-designer-html-help' },
    locale: { const: 'en-US' },
    entries: array(entry),
  }),
};
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = new URL('../../catalog/allen-bradley/', import.meta.url);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL('catalog.schema.json', dir), JSON.stringify(catalogSchema, null, 2) + '\n');
}
