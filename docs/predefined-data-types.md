# Studio 5000 predefined datatype catalog

Both Rockwell parsers expose all **169 reference types** through
`controller.dataTypeCatalog`, even when the project does not reference them.
The source declarations remain in `controller.dataTypes`; bundled definitions
do not become document resources or datatype changes in comparisons.

The catalog contains 149 predefined structures, three predefined strings
(`STRING`, `STRING_16`, `STRING_32`), 16 atomic types, and memberless `MODULE`.
Its 4,836 members come from the 164 PDF reports documented in
[issue #118](https://github.com/IOFabrik/ladder-visualizer/issues/118).
`MODULE` uses the user's memberless classification recorded in that issue.
The reports do not specify atomic byte sizes or the Studio version that printed
them. The catalog is a common reference snapshot, not a per-version availability
or binary layout guarantee; it does not add version gates or change parse status.

## Source precedence

Exported information always supersedes the reference catalog:

1. An explicit datatype or AOI parameter definition remains authoritative.
2. An exported decorated structure supplies its observed member layout when no
   explicit definition exists. Even a partial observed layout replaces the
   bundled layout **as a whole**. Catalog-only fields and byte sizes are not
   appended to it, and conflicting source observations retain the existing
   `Conflict` behavior.
3. A referenced type without a member definition uses the bundled definition,
   if known. Other unknown types remain `Unresolved`.

For example, an export containing only `TIMER.PRE`, `ACC`, and `EN` displays
those three observed members. A `TIMER` reference without a structure uses the
full five-member printed definition. Exported values are never replaced by
catalog data, and missing values are not synthesized.

Bundled structures use `resolution: 'Predefined'`; atomic types and `MODULE`
use `Atomic`. Exported schemas retain `Declared`, `Inferred`, or `Conflict`.
L5X's existing packed-storage `BIT` primitive remains recognized when referenced,
but is not added as a 170th item in the standalone Studio catalog.

## Library use

```ts
import {
  createPredefinedDataTypes,
  withPredefinedDataTypes,
  createTagResolver,
  parseString,
} from 'ladder-visualizer';

const referenceTypes = createPredefinedDataTypes(); // Fresh, independent objects.
const controller = parseString(exportText, 'l5x').data!;
const timer = createTagResolver(controller).getDataType('TIMER');

// For a caller-created normalized controller: declarations win by default.
controller.dataTypeCatalog = withPredefinedDataTypes(controller.dataTypes);
```

`withPredefinedDataTypes` also accepts an existing derived catalog, preserving
exported definitions and replacing entries explicitly marked `Unresolved` when
the reference catalog knows the type. It does not mutate the supplied array.
Both parser mappers apply it directly, so low-level `l5xToNormalized` and
`jsonToNormalized` callers receive the same reference definitions.

`sizeInBytes` preserves the reported structured-type size. Member `dimensions`,
`radix` and `externalAccess` retain the printed extents, all seven styles
(including literal `NullType`), and Read/Write or Read Only access.
Type `provenance` records the issue, PDF filenames, page counts and SHA-256
checksums; member `provenance` identifies source PDF pages. Blank descriptions
remain absent. No storage offsets, hidden backing fields, BOOL packing, atomic
widths, or member values are inferred from the printed sizes.

The navigator includes all bundled types. `DataTypeTable` retains its three
columns and formats array extents in the datatype cell, while links still open
the base type. Pass the resolved catalog to `TagTable` for raw-only structure
fallback. Readable exported string values remain scalar text; explicitly
exported structures retain their own rows. When no string value is available,
the known `LEN` and `DATA` structure can be expanded with unknown leaf values.
FBD ports continue to depend on the operand's exported decorated structure;
there is no new catalog fallback for FBD inference.

## Maintaining the reference data

`src/data-types/predefined-data.ts` is the checked-in transcription. Each member
tuple lists name, base datatype, dimensions, style, access and PDF page. Keep
member order and source identifiers intact. New evidence should be reconciled
with the issue and its PDF checksums before changing a definition.

`tests/fixtures/data-types/pdf-catalog-fingerprints.json` records a SHA-256 per
structured definition from the audited PDF extraction. Each hash covers compact
JSON `[name, sizeInBytes, category, memberTuples]`. The tests compare every public
member against these fingerprints, check all 169 names and 164 source files,
and exercise source precedence, isolated catalog instances, source-only diffs,
JSON/L5X integration, arrays, strings and memberless types. Update a fingerprint
only alongside intentionally reviewed source evidence, not to accept a test
failure. These PDF checks establish catalog transcription accuracy; synthetic
precedence tests do not expand Studio export conformance claims.
