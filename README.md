# Ladder Visualizer

A React and TypeScript library for parsing, comparing, and rendering
Allen-Bradley/Rockwell PLC controller exports. It provides normalized controller
data, ladder-diagram components, inspection tables, and controller/rung diff
utilities.

L5X support is **beta**, with best-effort support for actual Studio 5000 offline
exports from versions **17–38**. The viewer and comparisons are intended for
reference only; some content may not parse or display correctly. Please report
observed bugs in [IOFabrik Discussions](https://github.com/orgs/IOFabrik/discussions).
See the [L5X compatibility contract](docs/l5x-compatibility.md) for tested export
shapes, diagnostics, and validation boundaries.

## Features

The internal [Allen-Bradley instruction reference](docs/allen-bradley/README.md)
documents versioned RLL, ST, FBD and SFC interfaces from installed Logix Designer
help, with structured catalogs and source traceability.

- Parse Rockwell JSON and L5X controller exports into a normalized domain model.
- Render virtualized SVG ladder diagrams, including parallel branches.
- Render read-only Function Block Diagram sheets with React Flow custom nodes and orthogonal edges.
- Browse controller metadata, tags, modules, data types, AOIs, and structured text.
- Inspect all 169 bundled Studio 5000 datatype definitions, with exported schemas taking precedence.
- Compare controllers and render inline, rung-level diffs.
- Customize the UI with CSS custom properties or typed light/dark theme objects.

## Install

```bash
npm install ladder-visualizer react react-dom
```

`react` and `react-dom` are peer dependencies and must be supplied by the host
application.

## Quick start

```tsx
import { parseString, VirtualizedLadderDiagram } from 'ladder-visualizer';
import 'ladder-visualizer/styles';

const result = parseString(l5xSource);

if (!result.success || !result.data) {
  throw new Error(result.errors?.map((error) => error.message).join('\n') ?? 'Parse failed');
}

const routine = result.data.programs[0]?.routines[0];

export function ControllerRoutine() {
  return routine ? (
    <VirtualizedLadderDiagram
      routine={routine}
      instructionContext={result.context}
    />
  ) : null;
}
```

For a normalized FBD routine, render its source-ordered sheets with `FBDDiagram`.
The viewer provides accessible sheet tabs and React Flow's native zoom, fit, and
pan interactions; only the active sheet is mounted:

```tsx
import { FBDDiagram } from 'ladder-visualizer';

const fbd = result.data.programs[0]?.routines.find((routine) => routine.type === 'FBD')?.fbd;

export function FunctionBlockRoutine() {
  return fbd ? <FBDDiagram body={fbd} /> : null;
}
```

Use `sheetIndex` to select a sheet from external application state and
`onSheetIndexChange` to observe tab navigation. Controls are shown by default;
`showControls={false}` hides them without replacing React Flow's viewport model.

Run `npm run preview:fbd` to open the dedicated FBD previewer. It includes the
topology and element-family fixtures, accessible sheet tabs, light/dark themes, grid
and minimap toggles, viewport controls, and renderer diagnostics.

Compare two normalized FBD revisions with `diffFBD(oldBody, newBody)` or read
`routineDiff.fbdDiff` from `diffControllers()`. Render both revisions with:

```tsx
import { FBDDiffDiagram } from 'ladder-visualizer';

<FBDDiffDiagram oldBody={olderRoutine.fbd} newBody={newerRoutine.fbd} height={700} />
```

The default overlay draws unchanged content once in normal theme colors. Changed
fields show their older values in red and newer values in green; moved blocks are
colored in full at their original positions. Automatic resizing retains both frame
and pin positions, and changed wires draw above block backgrounds. Added/deleted elements and changed wire
routes use the same green/red colors. Slightly offset strokes and collision-aware
labels keep both versions visible. Side-by-side views remain fully red/green.
A side-by-side switch,
source sheet number selection, version metadata, pan/zoom controls, and explicit
diagnostics are included. Missing or duplicate sheet numbers force separate views
without guessing a match. Omit either body to display an added or removed routine.
Import `ladder-visualizer/styles` as for the other viewers. `theme`, `width`,
`height`, `initialView`, and `onDiagnostics` configure the component.

Both FBD viewers use the internal `src/components/fbd/elements` library for
reference and connector shapes, instruction frames, pins, field labels, and theme
styles. The regular viewer adds React Flow handles; the comparison viewer adds
revision matching, colors, and collision placement. The static SVG renderer also
uses these shared elements. Add or change element artwork in that library so all
viewers stay consistent.

For a local comparison preview, run `npm run dev` and open
`/tests/visual/fbd-diff.html` (add `?theme=dark` for dark mode). The preview uses
controlled comparison deltas on the existing export-derived level-control fixture.

Use `parseFile()` for browser file uploads and `parseBuffer()` for an
`ArrayBuffer`. Parsers are registered automatically when importing from the
package root.

Each successful parse returns an isolated instruction `context` and binds RLL
arguments once against applicable, evidence-backed instruction definitions and
that controller's exported AOI interfaces. Ordinary rendering, comparison, and
layout use the same bindings. Pass the returned context to ladder renderers.
Parsing never clears or repopulates `globalInstructionRegistry`, so multiple
controllers remain isolated. Global AOI registration remains an explicit
compatibility operation through `registerAOIsFromController(controller)`.

Unavailable RLL metadata produces a generic block with unchanged raw arguments
and neutral positional labels. There are no unverified hints or nearest-version
fallbacks. Context-free legacy calls can therefore render generic blocks even
for familiar instruction names. Proven fields in a partially resolved definition
remain usable; uncertainty has structured diagnostics and a local explanation.
See the [RLL binding and compatibility contract](docs/rll-instruction-binding.md)
for version selection, AOIs, source preservation, and runtime coverage limits.
Low-level `l5xToNormalized()` and `jsonToNormalized()` callers can use
`finalizeController(controller)` to obtain the matching context and bind rungs
after all controller metadata is available.

## Predefined data types

L5X and Rockwell JSON results include all 169 reference types in
`controller.dataTypeCatalog`. Exported declarations and member structures take
precedence; `controller.dataTypes` remains the source-only collection used by
comparisons. `createPredefinedDataTypes()` returns an independent reference
catalog, and `withPredefinedDataTypes(exportedTypes)` enriches caller-provided
definitions. The [datatype catalog contract](docs/predefined-data-types.md)
documents metadata, provenance, string display, and source precedence.

## SFC raw routines

SFC routines retain their complete original `<Routine>` XML in `rawSource` when
parsed through the public L5X APIs. Select a routine in the demo to inspect its
source, or use the reusable component in your application:

```tsx
import { parseString, RawRoutineViewer } from 'ladder-visualizer';

const result = parseString(l5xSource, 'l5x');
const routine = result.data?.programs[0]?.routines.find(item => item.type === 'SFC');
if (routine?.rawSource) {
  return <RawRoutineViewer routine={routine} style={{ height: 480 }} />;
}
```

The source retains comments, CDATA, nested code, whitespace and line endings.
`rawSource.sourcePath` identifies the routine's owner; `startOffset` and
`endOffset` delimit its exact XML in the decoded input string (UTF-16 indexes,
exclusive end). `RawRoutineViewer` uses the same theme variables as
`StructuredTextViewer` and accepts `showLineNumbers`, `fontSize`, `className`,
and `style`. SFC semantic normalization and rich charts remain incomplete,
so raw access does not change a partial parse into a complete one.

## Exploded previews

The opt-in [64-project corpus gate](docs/exploded-preview-corpus.md) documents
release parity evidence and its ordinary CI fixture contracts.

`openExplodedPreview` opens one manifest-backed v2 XML preview from relative paths
and an async byte supplier. A folder, archive or Git adapter can provide the same
environment-neutral source. The opened revision keeps successfully captured original
bytes even if integrity, layout or parsing fails. A limit or cancellation can stop
capture before every file has been read:

```ts
import { openExplodedPreview } from 'ladder-visualizer';

async function openPreview(files: ReadonlyMap<string, Uint8Array>) {
  // Paths are relative to the .preview root and include manifest.json.
  return openExplodedPreview({
    entries: [...files].map(([path, bytes]) => ({ path, sizeBytes: bytes.byteLength })),
    readBytes: async path => files.get(path)!,
  }, { timeoutMs: 5_000 });
}
```

The revision exposes `parseResult`, `integrity`, `layout`, `diagnostics`, per-file
`availability`, observed `entries`, and `readRaw(path)` returning a fresh byte copy. Integrity and supported
layout are separate results. Successful documents keep `source.format = 'l5x'`.
The authored references cover the DayOfWeek controller/program/RLL pair and
program/AOI-owned structured-text sidecars, including separate online edit bodies.
Ambiguous sidecar attachments report unavailable structured data while retaining readable originals. Existing
synchronous string/buffer APIs and registered parser plugins keep their contracts.

Each availability entry identifies a physical `path`, its `available`, `partial`, or
`unavailable` interpretation state, and its diagnostics. A malformed routine, unsupported
file, or missing sidecar does not remove independently healthy resources. A damaged
controller or owner also makes its dependent files unavailable. Missing definitions
and preserved unsupported content retain supported fields with a partial notice.
Missing or unreadable declared bytes keep integrity invalid even when healthy files
remain interpretable. Hash mismatches, unsafe inventories, invalid manifests, and
resource limits reject the whole interpretation. Readable originals remain distinct
from missing bytes and present empty files.

### Browse selected preview content

Use `indexExplodedPreview` with a verified immutable source for metadata-first
navigation. Load selected RLL, ST, or FBD routines, declarations, and properties
without opening the complete project. The [selected browsing contract](docs/selected-preview-browsing.md)
describes bounded reads, motion membership, exported attributes, and partial-source ownership.

### Compare verified captures with bounded details

`prepareBoundedPreviewComparison` accepts an immutable, caller-verified source
pair and explicit Git file records. It indexes both revisions, prepares every
file subject with its required context, and returns compact subject results.
It retains one active selected detail pair rather than two complete normalized
projects. `resolve(id)` loads that file or indexed entry from the same capture.
An entry outside the Git subjects supplies neutral context without change records.

The [bounded comparison contract](docs/document-comparison.md#bounded-preview-comparisons)
documents ownership, unavailable evidence, and resource limits. Callers with
larger verified captures can set `resourceLimits.maxSourceBytes` per file,
`maxRevisionBytes` for the inventory and `maxDetailBytes` across both sides of a selection. The named
`inspectVerifiedPreviewPair` export in the [public example](examples/exploded-preview.ts)
accepts verified sources directly. It does not call `openExplodedPreview` first.
Original bytes and signed inventories remain the caller's separate immutable
evidence. Call `dispose()` when a comparison closes or is replaced.

### Run the folder example

The standalone folder command in the [TypeScript example](examples/exploded-preview.ts) loads actual
folders using only the public package root. It also ships in the npm package at
`examples/exploded-preview.ts`. The package root provides ESM, CommonJS and
matching TypeScript declarations. From this checkout, build and compile it:

```sh
npm ci
npm run build
npx tsc examples/exploded-preview.ts --rootDir examples --outDir examples/dist \
  --module NodeNext --moduleResolution NodeNext --target ES2022 --strict --skipLibCheck
node examples/dist/exploded-preview.js \
  tests/fixtures/exploded-preview/day-of-week/previous.preview \
  tests/fixtures/exploded-preview/day-of-week/current.preview
```

These [redistributable authored inputs](tests/fixtures/exploded-preview/day-of-week/README.md)
need no ACD. Their source hashes are synthetic revision markers. The JSON result
reports the changed routine-file subject owned by `MainProgram` / `Test_DOW`,
with `manifest.json` in `metadataFiles`. Each subject includes its typed changes,
captured previous/current original text and byte size, and affected routines with
origins from that same revision. Inspect the actual records; comparison totals
and count-only summaries are not part of the API. Both parses are partial and
`coverage.complete` is false.

Previous/current order is explicit. A failed inventory or unsupported layout
keeps readable originals and the healthy revision available; the example reports
unavailable typed coverage rather than an empty implementation. A formatting or
BOM edit can remain source-only. See
[ordered comparison and coverage](docs/document-comparison.md#exploded-preview-revisions)
and the [v2 physical profile](docs/l5x-compatibility.md#manifest-backed-exploded-preview-v2).

Run `npm run dev` and choose **Compare preview folders** to select previous and
current folders. The demo separates supported project changes, original project
files and packaging metadata. Open a file to inspect each revision's exact text,
byte count, BOM and line endings, or download its original bytes. Readable files
remain available when a revision fails; **Browse previous/current revision** opens
a healthy captured revision and **Return to comparison** restores the pair.

`AOIDiff.parameterDiffs` and `AOIDiff.localTagDiffs` expose named change records,
original previous/current declarations and changed properties. Defaults retain
their complete source-derived values, member names and array indices.
`StructuredTextComparison` shares the full-file ST highlighter and aligns each
revision's lines independently. Pass the selected reliable edit body's
`stContent` as `previous` and `current`; `[]` is captured empty content and
`undefined` is a proven absent counterpart. Keep unavailable bodies in Raw.

Use `revision.resolveSource(logicalPath)` for an element or source leaf, or pass
`{ resourceId, field }` for an exact normalized field binding. An omitted resource
ID refers only to `document.source`. Results retain every recorded binding rather
than choosing one when a field has multiple sources:

```ts
const rung = revision.parseResult.data?.resources.find(item => item.kind === 'rung');
if (rung?.kind === 'rung') {
  const contact = rung.data.instructions[0];
  const origins = revision.resolveSource({
    resourceId: rung.id, field: 'raw', textSpan: contact?.sourceSpan,
  });
  const originalFile = origins[0] && revision.readRaw(origins[0].filePath);
}
```

Each XML origin gives its file, existing physical XML element `sourcePath`, precise
`logicalPath` and optional relative `memberPath`. A restored rung Number has
`derived: true` and points to its original rung even when Number was absent there.
An optional `textSpan` is a half-open UTF-16 range in that rung's `raw` text; it is
not an XML-file offset. `revision.ownersOf(filePath)` returns all owning resource
wrappers in document order, including multiple occurrences backed by one file.
Task fields resolve through their controller owner. Unknown or unavailable
locations and metadata files produce empty lookup results. IDs and logical paths
belong to the opened revision; opening another revision leaves its existing raw
bytes and lookups intact.

For an ST routine field such as `stContent.0.text`, a sidecar origin has
`kind: 'structured-text'`, a one-based `line`, and `sourcePath: '#L1'` for the first
physical line. `onlineEditType` retains its exact variant, including a present
empty string; an absent variant omits the property. Regenerated line numbers have
`derived: true`. A newly created edit body refers to the complete sidecar with an
empty `sourcePath`. These text coordinates do not imply that regenerated XML
elements exist in the `.st` file. Original descriptor attributes still resolve to
their XML file. The demo's **Open original ST** opens the selected revision's
sidecar separately from **Open original XML**.

Compare two complete opened revisions synchronously. Supply the physical file
records captured by your Git adapter, including original paths for renames and
copies:

```ts
import {
	compareExplodedPreviews,
	type ExplodedPreviewRevision,
	type GitPreviewFileChange,
} from 'ladder-visualizer';

function comparePair(
	previous: ExplodedPreviewRevision,
	current: ExplodedPreviewRevision,
	gitFiles: readonly GitPreviewFileChange[],
) {
	const comparison = compareExplodedPreviews(previous, current, gitFiles);
	const subject = comparison.subjects[0];
	const affected = subject?.routines[0];
	const selection = affected?.current ?? affected?.previous;
	const revision = affected?.current ? comparison.current : comparison.previous;
	const origin = selection && revision.resolveSource(selection.routine.sourcePath)[0];
	const original = origin && revision.readRaw(origin.filePath);
	return { comparison, subject, original };
}
```

`subjects` follows the supplied file records. Each subject retains both physical
paths, captured evidence, owning resources, supported `typed` changes, and
`coverage`. Its `routines` retain the original owner and routine resources from
each revision. Complete revision context does not add unchanged dependency files
to the subject list. Resolve an origin through the same revision that owns its
resource.

A subject's `state` is `changed`, `source-only`, `unchanged`, or `unavailable`.
Original bytes determine `source.status` independently of typed changes;
`source.fidelity` is `bytes`. Formatting, BOMs, and line endings can produce a
`source-only` subject. Unavailable interpretation retains readable originals.
Uncertain counterparts remain distinct rather than establishing an addition or
removal. Physical paths are case-sensitive.

`subject.correspondence` retains uncertain old/current occurrences, their owner,
and the reason matching is unavailable. These records remain available when
`typed` is omitted. Missing names do not erase nested AOI declarations or UDT
members, and an unnamed declaration cannot prove absence of a named counterpart.

`metadataFiles` contains supplied `manifest.json` and `.gitattributes` records.
They stay outside PLC subjects. Export options remain ordinary file subjects.
The library reads manifests internally to verify complete captures. The
[folder example](examples/exploded-preview.ts) uses the public `diffPreviewFiles`
byte API to derive illustrative folder subjects. Those observations are not Git
records and do not replace an application's Git adapter.

Comparison performs no I/O and does not reopen either revision.
`coverage.complete` remains false. Supported comparisons do not certify
whole-project equivalence or Studio importability.

## L5X input safety

L5X parsing rejects XML `DOCTYPE` declarations and custom entities. Built-in
XML entities such as `&amp;` remain supported. The default resource guard accepts
at most 10 MiB of UTF-8 source, 100,000 XML elements, and 64 nested elements.
These defaults bound complete-document parsing. Bounded preview comparison
prepares selected details without increasing those limits.
The repository includes a small, sanitized controller example for local
development and integration testing.

Pass controlled overrides for trusted inputs, and use standard cancellation or
timeout controls at any public parsing entry point:

```ts
const result = parseString(l5xSource, 'l5x', {
  resourceLimits: {
    maxSourceBytes: 20 * 1024 * 1024,
    maxXmlNodes: 200_000,
  },
  signal: abortController.signal,
  timeoutMs: 5_000,
});
```

Failures use stable `ParseErrorCodes`, including
`SOURCE_BYTE_LIMIT_EXCEEDED`, `XML_NODE_LIMIT_EXCEEDED`,
`XML_DEPTH_LIMIT_EXCEEDED`, `UNSAFE_XML_ENTITY`, `PARSE_CANCELLED`, and
`PARSE_TIMEOUT`.

## Theming

Import the default stylesheet, or import only the CSS variables when integrating
with an existing design system:

```ts
import 'ladder-visualizer/styles';
// or
import 'ladder-visualizer/styles/variables';
```

For a programmatic theme, pass `DARK_THEME` or a partial `LadderDiagramTheme` to
`VirtualizedLadderDiagram`. Applying the `ladder-visualizer-dark` class also
enables the built-in dark-mode variables.

## Development

`diffControllers` compares supported normalized fields, including task settings,
ordered program schedules, program metadata, scoped parameters and local tags.
Use `diffDocuments` when original L5X source must remain inspectable alongside
typed results. Source status and typed records are independent. An empty supported
diff does not establish project equivalence. See the
[document comparison contract](docs/document-comparison.md) for availability,
matching, inspectable details and export-evidence limits.

The [bounded comparison contract](docs/document-comparison.md#bounded-preview-comparisons)
uses the selected-preview readers for immutable revision pairs and compact Git
subjects. The complete-preview APIs remain available for callers that need
complete normalized documents. Library, application, desktop, and SDK
qualification remain separate evidence.

Run `npm run dev` and open `/preview/comparison.html` to inspect the initial
task, program and parameter Inspector components, source-only and mixed changes,
and unavailable-revision states. The preview uses synthetic comparison deltas;
it does not establish supported Studio export shapes or application integration.

Development and CI use Node.js 24.

`TagTable`, `AOIParameterTable`, and `AOILocalTagTable` show continuous virtualized
rows. Search covers collection metadata without traversing unloaded member values.
Sortable metadata headings use natural, case-insensitive ordering and default to
Name ascending. A tag table keeps one expanded top-level owner, including its
nested expansion state, across scrolling and sorting. Filtering that owner out
closes its detail.

`ContinuousTable` provides the shared viewport, fixed controls, sticky headings,
and logical row groups. `MetadataTable` adds metadata search, sorting, and one
expanded detail. Indexed callers retain their own metadata and selected-model
loaders. `getIndexKey` lets lazy row providers supply virtual keys without
constructing every row. Both components require a parent with a bounded height.

`PlcDocument.sourceElements` captures every XML element's exported attributes before
normalization. `SourceAttributeInspector` browses controllers, tasks, programs,
routines, modules, AOIs, tags, data types and unknown nested elements through one
searchable table. Controller, module, task, program and tag selections use this
property view directly; routines and other structured views include a **Properties**
section in their existing tab. `ControllerInfo` and `ModuleInfoTable` accept a
`document` for exported attributes and retain normalized-property browsing for JSON.
Set `tableOnly` on the inspector or controller/module component to omit the source
browser and show only the supplied entity's table. Set `pinName` on these components,
`AttributeTable` or `ConfigurationTable` to keep `Name` (normalized `name`) first
regardless of sort column/direction. Both options default to `false`.

Motion groups, axes, coordinate systems and messages expose exported configuration
fields through `ConfigurationTable`; `AttributeTable` and `diffAttributes` work
with any string attribute map. No attribute names or engineering units need to be
known in advance. See the [attribute inspection contract](docs/configuration-attributes.md)
and `/preview/configuration.html` for viewing, comparison and motion navigation.

```bash
npm install
npm run dev        # start the internal library test bench
npm run build      # type-check and package the library
npm run test:run   # run tests once
npm run test:visual # run Chromium visual baselines
npm run lint       # lint source files
```

### Ownership and internal test bench

ladder-visualizer owns Rockwell parsing and normalization, declaration catalogs,
scoped semantic identities, selected-entity loading, source provenance, instruction
contexts, comparison, and reusable rendering primitives. Supported behavior is
defined by the available APIs and the [compatibility contract](docs/l5x-compatibility.md).

IOFabrik owns its production theme, viewer shell, navigation and tab interactions,
view composition, project lifecycle, Wails and repository integration, preview
verification and snapshot lifetime, and SDK and native actions. The library must
not depend on those host services. See the application's
[PLC viewer ownership guide](https://github.com/IOFabrik/IOFabrik-CE/blob/main/docs/technical/frontend/Viewer%20System.md#plc-viewer-ownership).

`demo/` and the browser preview pages are internal test benches for developing and
testing library changes. They are not products, independent feature roadmaps, or
authorities for IOFabrik's UX. Update their wiring when needed to exercise library
behavior. Passing their checks does not establish application integration or
native acceptance.

The existing IOFabrik L5X module hierarchy defines the expected Rockwell I/O tree.
`buildModuleHierarchy(controller.modules)` exposes those pure relationship rules.
Its nodes reference actual normalized modules and exported ports, group supported
buses by their exported sizes, and order bus members by numeric slot. Missing,
ambiguous, and cyclic parents remain reachable under an `unresolved` node.
The app and internal navigator adapt this same model to their own presentation.
The common PLC shell, labels, selection, and tab interactions remain app-owned.

Alongside fixtures, spot-check changed behavior with compatible real projects from
[AB-samples](https://github.com/IOFabrik/AB-samples) and
[proj_1-studio5000](https://github.com/nikteworks/proj_1-studio5000). Inspect actual
content, the export profile, and the supported Logix version before selecting a
file. For FBD changes, choose an ACD exploded preview that contains FBD routines;
an RLL-only project is not FBD evidence. Use compatible cases from both corpora
where available, and record missing compatibility or access as an acceptance
limitation rather than a pass.

Record the corpus revision, file path, exercised entity, expected and observed
results, and tested application and library commits. Fixture or test-bench success
alone does not establish support for a Studio export shape or native SDK behavior. Keep
originals unchanged and customer data and credentials out of published evidence.

## Repository layout

```text
src/
  components/  React and SVG rendering components
  diff/        controller, attribute and inline rung comparison
  layout/      ladder-diagram geometry and measurement
  parsers/     JSON and L5X parsing into normalized data
  styles/      CSS variables and default styles
  types/       public TypeScript contracts
demo/          internal Vite test bench for library changes
examples/      small, representative controller exports
tests/         unit and integration tests
```

The example controller contains synthetic test logic and sanitized metadata. Do
not commit production controller exports without first removing personal,
network, project-serial, customer, and proprietary process information.

## License

Copyright (c) 2026 onwards IOFabrik.

Ladder Visualizer is licensed under the [GNU Affero General Public License
v3.0 or later](LICENSE) (`AGPL-3.0-or-later`). The corresponding source code
is available in this repository.

Third-party packages retain their own licenses; see
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
