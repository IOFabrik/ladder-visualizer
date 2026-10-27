# Allen-Bradley instruction reference

This internal reference records the instruction interfaces documented in the
installed English Studio 5000 Logix Designer help. The first snapshots were taken
on 2026-10-27 from **v34** and **v38**. It includes RLL, ST, FBD and SFC, including
ST operators/control statements and SFC elements and action qualifiers.

| Version | All topics | RLL | ST | FBD | SFC |
| --- | --- | --- | --- | --- | --- |
| v34 | [Index](v34/README.md) | [RLL](v34/RLL.md) | [ST](v34/ST.md) | [FBD](v34/FBD.md) | [SFC](v34/SFC.md) |
| v38 | [Index](v38/README.md) | [RLL](v38/RLL.md) | [ST](v38/ST.md) | [FBD](v38/FBD.md) | [SFC](v38/SFC.md) |

The structured sources are [v34 catalog](../../catalog/allen-bradley/v34/catalog.json)
and [v38 catalog](../../catalog/allen-bradley/v38/catalog.json), described by the
[JSON Schema](../../catalog/allen-bradley/catalog.schema.json). The corresponding
coverage ledgers account for every HTML file, including supporting help topics,
duplicate instruction pages and files outside the instruction reference.

## Reading the catalog

Each entry belongs to one software version and retains the exact source title,
instruction identities, language availability, controller qualifications and
source fingerprints. A source topic can describe several instructions; several
source paths can describe an identical interface. Neither HTML-file counts nor
topic-entry counts are a count of distinct instructions.

`interfaces` keeps language and form separate. FBD Block and FBD Function are
distinct forms. Shared control-structure member tables are associated with a
language only through its operand type or a shared source section. Their
association evidence remains visible. An absent language is **not documented by
that entry**; `unavailable` means the source explicitly says it is unavailable.
In combined topics, language availability is topic-level: inspect the specific
instruction's table labels and syntax instead of assuming every mnemonic supports
every language. Source spellings and aliases remain version-specific.

`tables` retains source headers and rows and supplies normalized operand/member
fields. Consecutive rows describing the same operand are grouped; `source.rows`
retains every contributing data row after the detected header. Table numbers count
content tables in document order, excluding navigation. Controller-specific type
columns remain separate.
The field `order` describes table order. `syntaxSignatures.arguments.position`
describes explicit call syntax, including control/count arguments that may lack a
corresponding operand table. Optional/variadic groups remain identified by their
source descriptions and limits; a syntax position does not imply fixed arity.

The source table label is separate from a field's normalized role/access.
Directions are `source-label`, `derived` with supporting evidence, or `unknown`.
For example, SBR's operand named **Input Par** is a destination receiving copied
data; its name alone does not establish read access. Stateful tags and SFC members
remain unknown where the source does not establish a direction. A label-based
input/output role is an interface classification, not a complete scan-time
read/write analysis. `null` means unstated or unresolved, never false or zero.

Descriptions retain parameter conditions that cannot safely be flattened into a
boolean or one number. Defaults and limits are extracted only where stated.
`constructTables` retains operator/function/qualifier syntax and qualifications;
constructs do not acquire invented output operands. Explicit zero-operand
declarations are recorded separately from absent or unrecognized tables.

## Source uncertainty

The catalog preserves the installed source's claims. For example, both versions'
TONR member tables label `ACC` as `BOOL` while describing accumulated milliseconds.
These contradictions are flagged, not corrected. Missing type cells, declarations
without interface tables and any unresolved language association are listed in
each entry and counted in the coverage ledger.

The reference covers interface metadata and short source purpose summaries.
Execution algorithms, timing, complete fault behavior and worked examples remain
in the original help. The catalog does not modify the runtime display registry,
parsers, renderer or UI, and is not included in the published package's `files`.

## Reproducing the snapshots and reference

Raw HTML, images and ZIPs stay outside the repository. Use an existing licensed
installation and an empty snapshot destination. The PowerShell acquisition script
reads each installed `ENU/v<major>/Bin/Help/ENU/rs5000` directory and creates ZIPs
and an archive-hash manifest; it does not alter the installed help. Authentication
is handled outside these scripts.

```powershell
.\snapshot-help.ps1 -OutputDirectory C:\Temp\logix-help-snapshot
```

Transfer that directory through the existing environment's access mechanism.
Then, from this checkout with its pinned development dependencies installed:

```bash
python3 scripts/allen-bradley/unpack-help.py \
  --archives /path/outside/repository/archives \
  --output /path/outside/repository/help
npm run ab:extract -- --sources /path/outside/repository/help \
  --cache /path/outside/repository/parsed-cache
npm run ab:validate -- --sources /path/outside/repository/help
npm run ab:test
```

The unpacker normalizes Windows ZIP separators and verifies each archive hash.
The extractor reads UTF-8 HTML without executing embedded scripts or fetching
network resources. v34 discovery uses its `toc.json` instruction tree plus
interface signatures; v38 uses `help/clinset`, linked ST reference metadata and
interface signatures. Every HTML file receives a coverage disposition. Parsing
caches include the parser fingerprint, source hash and index context.

`ab:validate` checks the JSON Schema, identities, table/field references, inventory
coverage and generated pages. With `--sources`, it additionally verifies every
inventoried HTML fingerprint. CI can validate the committed catalogs and generated
reference without requiring the licensed source installation. Rebuilds are
deterministic and prune obsolete generated Markdown in version directories.
Edit the extractor or source-qualified annotations, then regenerate; do not edit
versioned reference pages by hand.

Rockwell Automation owns the original help content (the sampled v34/v38 notices
state 2022/2025 respectively). Source-relative paths and hashes provide attribution
and traceability. The original manuals and graphics are not redistributed here.
