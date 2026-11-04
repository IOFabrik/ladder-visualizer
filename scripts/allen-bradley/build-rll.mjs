import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../../', import.meta.url);
const read = (path) => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const annotations = read('scripts/allen-bradley/rll-reviewed.json');
const families = [
  ['Compact GuardLogix 5370', 'compact-guardlogix-5370'],
  ['CompactLogix 5370', 'compactlogix-5370'],
  ['GuardLogix 5570', 'guardlogix-5570'],
  ['ControlLogix 5570', 'controllogix-5570'],
  ['Compact GuardLogix 5380', 'compact-guardlogix-5380'],
  ['CompactLogix 5380', 'compactlogix-5380'],
  ['CompactLogix 5480', 'compactlogix-5480'],
  ['GuardLogix 5580', 'guardlogix-5580'],
  ['ControlLogix 5580', 'controllogix-5580'],
  ['ControlLogix 5590', 'controllogix-5590'],
];
const familyIds = (text) => families.filter(([name]) => text.includes(name)).map(([, id]) => id);
const id = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, '');
const category = (mnemonic) => Object.entries(annotations.groups).find(([, names]) => names.includes(mnemonic))?.[0];
const definitions = [];
const coverage = [];

for (const version of ['v34', 'v38']) {
  const catalog = read(`catalog/allen-bradley/${version}/catalog.json`);
  for (const entry of catalog.entries) {
    const rllInterfaces = entry.interfaces.filter((i) => i.language === 'RLL');
    if (!rllInterfaces.length) continue;
    if (!entry.mnemonics.length) {
      coverage.push({ version, mnemonic: null, definition: null, status: 'no-definition', sourceEntry: entry.id, reason: 'No explicit instruction identity.' });
      continue;
    }
    for (const mnemonic of entry.mnemonics) {
      const group = category(mnemonic);
      if (!rllInterfaces.some((i) => i.availability === 'documented')) {
        coverage.push({ version, mnemonic, definition: null, status: 'no-definition', sourceEntry: entry.id, reason: 'RLL is explicitly unavailable in this source topic.' });
        continue;
      }
      if (!group) {
        coverage.push({ version, mnemonic, definition: null, status: 'no-definition', sourceEntry: entry.id, reason: 'Outside the reviewed first runtime slice.' });
        continue;
      }
      const reviewed = version === 'v34' ? annotations.reviewedV34Invocations[mnemonic] : undefined;
      const sourceTables = entry.tables.filter((table) => table.language === 'RLL' && table.kind === 'operands' && (!table.instruction || table.instruction === mnemonic));
      if (entry.mnemonics.length > 1 && !sourceTables.some((table) => table.instruction === mnemonic) && !reviewed) {
        coverage.push({ version, mnemonic, definition: null, status: 'interface-identified', sourceEntry: entry.id, reason: 'Combined-topic RLL availability does not independently establish this instruction identity.' });
        continue;
      }
      const applicableFamilies = [...new Set([
        ...familyIds(entry.qualifications.join(' ')),
        ...entry.tables.filter((t) => t.language === 'RLL').flatMap((t) => t.fields.flatMap((f) => f.dataTypes.flatMap((type) => familyIds(type.qualification)))),
      ])];
      if (!applicableFamilies.length) {
        coverage.push({ version, mnemonic, definition: null, status: 'interface-identified', sourceEntry: entry.id, reason: 'No explicit controller qualification; runtime definition withheld.' });
        continue;
      }
      const provenance = entry.sources.map((source) => ({
        kind: 'installed-help', reference: `catalog/allen-bradley/${version}/catalog.json`,
        entryId: entry.id, sourcePath: source.path, sha256: source.sha256,
      }));
      const reviewProvenance = reviewed ? [{
        kind: 'reviewed-annotation', reference: 'scripts/allen-bradley/rll-reviewed.json',
        sourcePath: reviewed.sourcePath, sha256: reviewed.sha256,
      }] : [];
      const neutralProof = annotations.conventionalTimerSerialization?.softwareMajors.includes(Number(version.slice(1)))
        && annotations.conventionalTimerSerialization.instructions[mnemonic];
      const neutralProvenance = neutralProof ? [{
        kind: 'vendor-specification', reference: `${annotations.conventionalTimerSerialization.url}#page=${neutralProof.printedPage}`,
        sourcePath: annotations.conventionalTimerSerialization.publication,
        sha256: annotations.conventionalTimerSerialization.sha256,
      }] : [];
      const operand = (field, table) => {
        const typeAlternatives = field.dataTypes.filter((t) => t.value).map((t) => ({
          controllerFamilies: familyIds(t.qualification).length ? familyIds(t.qualification) : applicableFamilies,
          types: t.value === 'String type' ? [t.value] : t.value.split(/\s+/).filter(Boolean),
        }));
        return {
          id: id(field.name), label: field.name, description: field.description,
          required: field.required, conditions: field.description, default: field.default,
          limits: field.limits, format: field.format,
          ...(typeAlternatives.length ? { types: [...new Set(typeAlternatives.flatMap((t) => t.types))], typeAlternatives } : {}),
          ...(field.direction.role ? { role: field.direction.role } : {}),
          ...(field.direction.access ? { access: field.direction.access } : {}),
          provenance: [{ ...provenance[0], tableId: table.id, field: field.name }],
        };
      };
      let signatures = [];
      if (entry.noOperands.some((n) => n.language === 'RLL')) {
        signatures = [{ kind: 'fixed', operands: [], minimum: 0, maximum: 0, provenance }];
      } else if (sourceTables.length) {
        // Preserve overload claims separately: an unknown String-table direction
        // must never inherit the numeric table's known direction or format.
        for (const table of sourceTables) {
          const fields = table.fields.map((f) => operand(f, table));
          if (mnemonic === 'JSR' && reviewed) {
            const count = { id: 'inputcount', label: 'Input Count', provenance: reviewProvenance };
            for (const field of fields.slice(1)) field.repetition = { minimum: 0, maximum: 40, condition: field.description };
            signatures.push({ kind: 'jsr', operands: [fields[0], count, fields[1], fields[2]], minimum: 2, maximum: 82, provenance: [...provenance, ...reviewProvenance] });
          } else if ((mnemonic === 'SBR' || mnemonic === 'RET') && reviewed) {
            // Source descriptions explicitly permit up to 40 parameters; exports establish zero and repeated slots.
            if (!sourceTables.some((t) => t.fields.some((f) => /40/.test(f.description)))) throw new Error(`Missing variadic limit: ${entry.id}`);
            fields[0].repetition = { minimum: 0, maximum: 40, condition: fields[0].description };
            signatures.push({ kind: 'variadic', operands: fields, minimum: 0, maximum: 40, provenance: [...provenance, ...reviewProvenance] });
          } else if (reviewed) {
            const timer = ['TON', 'TOF', 'RTO', 'CTU', 'CTD'].includes(mnemonic);
            if (timer) fields.forEach((field) => {
              if (field.id === 'preset') field.member = 'PRE';
              if (field.id === 'accum') field.member = 'ACC';
            });
            if (neutralProof && fields.map((f) => f.id).join(',') !== neutralProof.operandIds.join(',')) throw new Error(`Neutral Text and help signature disagree: ${entry.id}`);
            signatures.push({ kind: timer ? 'timer' : 'fixed', operands: fields, minimum: fields.length, maximum: fields.length,
              ...(sourceTables.length > 1 && fields[0]?.types ? { firstOperandTypes: fields[0].types } : {}),
              ...(timer && !neutralProof ? { boundPositions: [0] } : {}), provenance: [...provenance, ...reviewProvenance, ...neutralProvenance] });
          } else {
            const timer = ['TON', 'TOF', 'RTO'].includes(mnemonic);
            signatures.push({ kind: 'unresolved', operands: fields, minimum: 0, maximum: 9007199254740991,
              ...(timer ? { firstOperandTypes: fields[0].types, boundPositions: [0] } : {}), provenance });
          }
        }
      }
      const individualTitle = entry.mnemonics.length > 1
        ? entry.title.match(new RegExp(`(?:^|,\\s*(?:and\\s+)?)([^,(]+)\\s*\\(${mnemonic}\\)`))?.[1].trim()
        : undefined;
      const summary = (mnemonic === 'SBR' || mnemonic === 'RET') ? sourceTables[0]?.fields[0]?.description : entry.summary;
      const notes = [...entry.issues.map((issue) => issue.detail), ...entry.notes.filter((note) => note.language === 'RLL').map((note) => note.text),
        ...(mnemonic === 'SBR' ? [annotations.exceptions['neutral-text:SBR']] : [])];
      const definition = {
        id: `rockwell:${version}:RLL:${mnemonic}`, mnemonic,
        displayName: individualTitle ?? entry.title.replace(/\s*\([^)]*\)/g, '').trim(), ...(summary ? { summary } : {}),
        ...(notes.length ? { notes } : {}),
        category: group, symbolType: group === 'input' ? 'contact' : group === 'output' ? 'coil' : 'box',
        softwareMajor: Number(version.slice(1)), controllerFamilies: applicableFamilies,
        signatures, provenance: [...provenance, ...reviewProvenance, ...neutralProvenance],
      };
      definitions.push(definition);
      coverage.push({ version, mnemonic, definition: definition.id, status: signatures.some((s) => s.kind !== 'unresolved' && !s.boundPositions) ? 'position-bound' : 'partial', sourceEntry: entry.id });
    }
  }
}
definitions.sort((a, b) => a.id.localeCompare(b.id, 'en'));
coverage.sort((a, b) => `${a.version}:${a.sourceEntry}:${a.mnemonic}`.localeCompare(`${b.version}:${b.sourceEntry}:${b.mnemonic}`, 'en'));
const contents = `// Generated by scripts/allen-bradley/build-rll.mjs. Do not edit.\nimport type { RLLInstructionDefinition } from './types';\n\nexport const RLL_BUILT_IN_DEFINITIONS: readonly RLLInstructionDefinition[] = ${JSON.stringify(definitions)};\n`;
const ledger = `${JSON.stringify({ schemaVersion: 1, inventory: coverage, definitions: coverage.filter((c) => c.definition) }, null, 2)}\n`;
const outputs = [['src/rll/catalog.generated.ts', contents], ['catalog/allen-bradley/rll-runtime-coverage.json', ledger]];
for (const [path, content] of outputs) {
  const url = new URL(path, root);
  if (process.argv.includes('--check')) {
    if (readFileSync(url, 'utf8') !== content) throw new Error(`Stale generated RLL artifact: ${path}`);
  } else writeFileSync(fileURLToPath(url), content);
}
console.log(`RLL: ${definitions.length} version-qualified identities; ${coverage.filter((c) => c.status === 'position-bound').length} reviewed positional interfaces; ${coverage.filter((c) => c.status === 'partial').length} partial interfaces.`);
