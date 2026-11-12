# Document comparison

`diffDocuments` compares supported normalized L5X fields and the original decoded
source text independently. It parses each supplied revision internally, so its
parse result always belongs to the text that the caller supplied.

```ts
import { diffDocuments } from 'ladder-visualizer';

const comparison = diffDocuments(
  { state: 'present', source: previousL5x },
  { state: 'present', source: currentL5x },
);

const programChanges = comparison.typed?.programs;
const sourceChanged = comparison.source.status === 'different';
```

Each revision has one of these inputs:

| Input | Meaning |
| --- | --- |
| `{ state: 'present', source }` | The loader read this revision's decoded L5X text. |
| `{ state: 'absent' }` | The loader established that the file does not exist in this revision. |
| `{ state: 'unavailable', reason }` | The loader could not obtain the revision. |

A read failure must remain `unavailable`. It does not establish file deletion.
Confirmed absence can produce typed additions or removals against a present
revision. An unavailable revision prevents typed comparison. A parse failure also
prevents typed comparison, while the supplied source text remains inspectable.

## Exploded preview revisions

Use `openExplodedPreview` for each explicitly selected folder/byte source, then
call the synchronous `compareExplodedPreviews(previous, current)`. The
[executable folder example](../examples/exploded-preview.ts) and
[README command](../README.md#run-the-folder-example) use only package-root
functions and the public `PreviewSource`, `ExplodedPreviewRevision` and
`ExplodedPreviewComparison` types. The selected order is retained; ACD digests
may differ, and the API does not infer a pair from names or occurrence paths.
Comparison uses the already-opened snapshots without rereading or reparsing.

`typed` and `coverage` retain the shared supported-field comparison contract.
`projectFiles` independently compares captured original bytes, while
`metadataFiles` contains only `manifest.json`,
`RSLogix5000Content/export-options.yaml` and `.gitattributes` changes.
Each change retains previous/current evidence and an added/removed/modified kind;
case-sensitive physical paths pair revisions. `source.fidelity` is `bytes`, in
contrast to the L5X wrapper's `decoded-text`. BOM, whitespace, line endings or
manifest edits can change bytes with zero typed changes. Metadata changes do not
add ladder changes, and missing/unreadable evidence stays in `unavailable` with
side-tagged diagnostics rather than becoming a proven deletion.

`affectedRoutines` retains the original RoutineDiff and program/AOI owner and
routine wrappers for each available side. Resolve a previous resource through
`comparison.previous.resolveSource` and a current resource through
`comparison.current.resolveSource`, then use that same revision's `readRaw`.
Whole-routine lookup identifies its original XML; `stContent.N.text` identifies
an actual ST sidecar line/edit variant. SFC `rawSource` uses originating-file
UTF-16 coordinates; RLL instruction ranges use `rung.raw` coordinates. Resource
IDs and source paths are local locations, not cross-revision identities.

Inventory integrity, supported layout, parse status and comparison coverage are
[separate results](l5x-compatibility.md#manifest-backed-exploded-preview-v2).
If a revision fails, typed comparison is unavailable and readable captured
originals remain available; the healthy side can still be browsed. The demo's
**Browse previous/current revision**, **Open original XML**, **Open original ST**
and **Return to comparison** use those captured revisions. Existing single-file
L5X opening remains available. Protected or unsupported bodies retain raw access
and explicit coverage limits rather than becoming empty implementations.

The authored DayOfWeek pair changes one rung under `MainProgram` / `Test_DOW`;
its legacy `totalChanges` is 3 because parent and child groups count separately.
Controller-description edits appear in `controllerInfo.changes` while that
legacy total remains zero. Neither total certifies project equivalence.
Release evidence combines the [parser corpus gate](exploded-preview-corpus.md)
and [comparison corpus gate](exploded-preview-corpus.md#two-revision-comparison-gate),
plus package and browser checks recorded in [parent #127](https://github.com/IOFabrik/ladder-visualizer/issues/127).

## Selected preview routines

For a bounded preview capture, index metadata with `indexExplodedPreview`, then
load only the selected routine on each side with `loadExplodedPreviewRoutine`.
`compareExplodedPreviewRoutines` compares those results through the same routine
engine used by controller comparison. It does not construct project documents or
scan other routines.

```ts
import {
  compareExplodedPreviewRoutines,
  indexExplodedPreview,
  loadExplodedPreviewRoutine,
  type VerifiedExplodedPreviewSource,
} from 'ladder-visualizer';

async function compareSelected(
  previous: VerifiedExplodedPreviewSource,
  current: VerifiedExplodedPreviewSource,
  previousPath: string,
  currentPath: string,
) {
  const previousIndex = await indexExplodedPreview(previous);
  const currentIndex = await indexExplodedPreview(current);
  const before = await loadExplodedPreviewRoutine(previous, previousIndex, previousPath);
  const after = await loadExplodedPreviewRoutine(current, currentIndex, currentPath);
  return compareExplodedPreviewRoutines(
    { kind: 'loaded', result: before },
    { kind: 'loaded', result: after },
  );
}
```

The caller authenticates both complete bounded inventories before supplying
`VerifiedExplodedPreviewSource`. The caller also matches the selected owner scope
and routine by their existing names. A missing capture or failed load is
`{ kind: 'unavailable' }`. Use `{ kind: 'absent' }` only when a verified usable
index proves that this selected routine is absent. It does not represent a
missing ACD or an unavailable inventory.

An indexed owner's `nameAvailable` is false when its descriptor has no usable
logical name or that name is ambiguous within the owner kind. Its physical
filename remains a navigation label. Selected loading then returns no routine
model and retains an owner-identity diagnostic. Index diagnostics also prevent
an omitted identity from establishing a supported addition or removal.
Missing logical names in routine, task, module, or declaration metadata produce
`UNAVAILABLE_PREVIEW_ENTITY_IDENTITY`. Omitted declaration headers and physical
routine labels remain unavailable identity evidence rather than verified
absence. Healthy selected items remain usable within that partial index.

`available: true` with an empty `routineDiffs` array means this selected routine
has zero supported changes. Uninspected routines remain uninspected. Unsupported
or unavailable bodies return `available: false`, with no invented additions or
removals. Each loaded side retains its own instruction context, source paths and
diagnostics. Usable partial results retain their notices and compare only the
supported normalized fields.

Selected FBD loading uses the existing normalized FBD semantics. Referenced Block
operands need a compact `readXmlDeclarationSchema` projection containing member
names, types and order without scalar values. Shared owner projections contain
only the selected declaration and its ancestors. A source without this optional
hook retains unresolved Block placeholders and explicit coverage diagnostics;
it does not transfer complete declaration value bodies to recover the schema.

## Selected preview declarations

`loadExplodedPreviewDeclaration(source, index, selected)` loads one declaration
selected from `index.declarations`. The result retains its canonical indexed
declaration, actual owning `sourcePath`, `ownerName`, diagnostics, and a
discriminated normalized `model`:

- `tag` for controller and program tags;
- `programParameter` and `programLocalTag` for program interfaces and locals;
- `aoiParameter` and `aoiLocalTag` for AOI interfaces and locals;
- `dataType` for declared data type headers and members.

Use the same verified source that produced the index. A standalone declaration
reads only its own file. An inline declaration requires
`readXmlDeclaration(path, kind, name, maxBytes)`, which returns the original owner
element and attributes, the selected collection wrapper, and only the named
declaration with its untouched value bodies. This response is bounded to 8 MiB.
The loader never falls back to transferring a complete shared owner file.

`compareExplodedPreviewDeclarations(previous, current)` accepts the same explicit
`loaded`, `absent`, and `unavailable` side states as routine comparison. Its
`declarationDiffs` entries contain a declaration `kind` and the existing typed
`diff` details. AOI parameter and local details use the same field lists that
drive existing AOI comparison summaries. Values, defaults, decorated and force
data, flags, descriptions, comments, and member changes retain existing engine
semantics. Matching uses the existing name within the same declaration kind,
scope, and owner name; file locations are original references, not match keys.
Owner-scoped loading requires a declared, unambiguous owner name. An unavailable
owner keeps its original source path and diagnostic, with no model, owner name,
value-body read, or shared-owner projection.

`available: true` with no declaration diffs means zero supported changes for the
selected item. A missing model or unusable side produces no invented typed
additions or removals. Only explicit `absent` states can produce selected-item
additions and removals. A usable partial representation retains its notices;
opaque content that cannot supply a supported model remains unavailable.
Unmodeled source attributes and content still require original inspection.

`sourcePath` always identifies the real captured whole file, including shared
Program and AOI files. Projection positions are not original-file positions.
The caller fetches that complete original only when the user opens it.
Module-generated I/O declarations have no existing normalized tag value model,
so selected declaration loading keeps them unavailable without reading their
bodies. Their originals remain accessible. Owner definition headers, task
schedules, and module properties belong to the separate property comparison
capability.

## Selected preview project properties

Property-capable indexes expose `propertyEntries` for controller, program, AOI,
task, and module definitions. Each entry retains its kind, name, actual captured
source file, and indexed root attributes. The field is optional for older index
consumers. A missing field does not prove that any definition is absent.

`loadExplodedPreviewProperties(source, index, entry)` returns the canonical entry,
actual `sourcePath`, diagnostics, and a discriminated property model. Controller,
program, and AOI models use `NormalizedControllerProperties`,
`NormalizedProgramProperties`, and `NormalizedAOIProperties`. These types exclude
project, declaration, default, and routine collections. Task and module models
retain their existing normalized fields. Shared header normalizers also serve
the eager parser, so selected loading does not construct empty project models.

The optional `readXmlProperties(path, kind, maxBytes)` source bridge is required.
Every response is bounded to 8 MiB and contains only these property subtrees:

- Controller: outer `RSLogix5000Content` attributes, `Controller` attributes,
  and the controller `Description` subtree.
- Program: root attributes and `Description`.
- AOI: root attributes, `Description`, `RevisionNote`, and `AdditionalHelpText`.
- Task: root attributes, `Description`, `EventInfo` attributes, and ordered
  `ScheduledPrograms/ScheduledProgram` headers.
- Module: root attributes, `Description`, `EKey`, port and bus headers, connection
  headers, and `InputTag` and `OutputTag` data type attributes.

Documentation subtrees retain their existing text and localized forms. Module
I/O values, raw configuration bodies, declarations, defaults, and routines are
excluded. Unsupported configuration remains in the captured original. A missing
bridge never triggers a complete-owner read. Missing, namespaced, or ambiguous
owner identity keeps typed properties unavailable while preserving originals.

`compareExplodedPreviewProperties(previous, current)` uses explicit `loaded`,
`absent`, and `unavailable` sides. Its `propertyDiffs` contain a definition kind
and the existing supported property changes. Each result retains both loaded
models and their independent notices. An available empty result applies only to
the selected definition. It never establishes project equivalence.

Program and task results retain assignment context from indexed headers and
schedules. `assignmentContext.available` means that the required metadata is
usable. Inconsistent assignments keep their `INCONSISTENT_TASK_ASSIGNMENT`
notices. Unavailable metadata keeps its own notice. Task schedule order remains
comparable. Program `executingTaskName` changes are suppressed only when both
exported schedules uniquely establish ownership, matching the existing engine.
The comparison owns this rule; a viewer does not filter supported property rows.

Controller name edits retain the existing controller-property behavior. Program,
AOI, task, and module matching uses existing names without rename inference.
Captured file locations remain original references. Projection positions are
not original-file positions, and complete originals require a separate read.

## Typed changes and original source

`comparison.typed` contains the controller comparison when both revisions supply
comparable normalized models. Task settings and ordered schedules, program
properties, parameter definitions and defaults, existing local declarations,
routines, tags, data types, AOIs and modules contribute their returned details.
This does not cover every construct that the parser preserves.

Motion and message configuration attributes participate in tag/default-data
changes as exact exported strings. Use `ConfigurationTable` or `diffAttributes`
to inspect individual fields; see the [attribute inspection contract](configuration-attributes.md).
Each present document also exposes all element headers through `sourceElements`.
After matching an entity within its owner, use its old and new source locations to
resolve each original object with `findSourceElement(document, object)` and pass
both available maps to `AttributeTable`. Objects without a source mapping remain
unavailable, rather than becoming added/removed headers. Exact exported strings and unknown attributes
remain inspectable even when their typed fields are unchanged or unmodeled.
The source index does not participate in typed counts or automatic matching;
occurrence paths must never be used to pair revisions.

For `diffDocuments`, `comparison.source.status` is `identical`, `different` or
`unavailable`, and `fidelity` is `decoded-text`. Text comparison retains whitespace, line endings,
XML comments, CDATA and attribute order. It does not compare original bytes or
decode protected payloads. A source difference does not prove an additional
untyped edit because the same edit may already appear in typed details.

Typed changes and source status stay separate. Zero typed changes can coexist
with different source text. Identical text does not certify project equivalence.
`comparison.coverage.complete` is always `false`. Its `limits` explain partial
parses, unavailable bodies, inconsistent task assignments and other comparison
boundaries. Parser completeness and comparison coverage are separate claims.

An encoded export target has no decoded implementation for typed comparison.
Opaque counterpart matching uses logical XML headers where available, scoped to
the owning program or AOI; original encoded attributes and payload remain
inspection evidence.
Protected, unsupported or unavailable routine bodies do not become empty
implementations or removed rungs. Available routine header changes can still
appear with `bodyComparison: 'unavailable'`. Omitted RLL and ST body elements are
unavailable; explicitly exported empty bodies remain comparable. Raw inspection
remains necessary for unsupported defaults and preserved content. An omitted optional field must not
be displayed as `false`, `0` or an empty implementation.

## Matching and counts

Programs and tasks match by name. Parameters match by name within their owning
program. A parameter rename produces a removal and an addition. Exported UIDs
remain comparable properties rather than evidence of stable identity across
revisions. Document occurrence paths are locations, not identity keys.

Duplicate names match one-to-one. The matcher reserves unchanged declarations
before pairing the remaining edited declarations. It does not discard duplicate
entries or infer renames.

Task schedules own ordered program references. A matching program
`executingTaskName` is context when each revision has one unique program and one
unique, agreeing task assignment. A coherent reassignment appears in task
details. Without task context, the program declaration compares locally.
Contradictory or ambiguous assignments remain explicit rather than being
silently suppressed.

`summary.tasks` counts returned task details. `summary.parameters` counts returned
program parameter details. Several changed fields on one parameter count as one
modified parameter. Program-local declarations retain their separate details and
existing tag summary behavior. Same-name tags, locals and parameters remain
separate collections.

Navigator badges use the count for their own group and hide zero counts. Parent
and child badges remain separate. Do not sum them into another navigator total.
The controller API retains `summary.totalChanges` for compatibility. This legacy
aggregate includes parent and child entity groups, so it is not a count of
distinct edits. It excludes controller metadata and original-source differences.

## Export evidence and remaining acceptance work

The existing v33-v35 program parameter, hierarchy and phase fixtures are schema
probes. They test normalized comparison behavior without establishing that
Studio 5000 emits each construct in the supported workflow.

The local AB-samples export corpus at
`68a6a4c05552f9837c95d0bb0accc20c98d7f9e5` supplies these observed shapes:

| Original export | Software revision | Target | Observed fields |
| --- | --- | --- | --- |
| `Equipment_Phase_Sequencer.L5X` | 17.00 | Controller | A periodic task with rate, priority, watchdog and seven ordered program references. Equipment Phase type, initial state and step, phase actions, edit and disabled flags. |
| `Articulated_DependentJ1J2J3J6_Sample.L5X` | 33.00 | Controller | `UseAsFolder="false"`. |
| `SCARA_IndependentJ1J2J3J6_Example_Rev01.L5X` | 33.00 | Controller | `UseAsFolder="false"`. |
| `Kinematics_Delta_5_Axis_Application.L5X` | 31.00 | Controller | `UseAsFolder="false"`. |

A scan of the corpus's root L5X exports found no program parameters, program
`UId` or `ParentUId`, or `PreStateRoutineName`. The observed flat folder flag does
not establish hierarchy-parent support. The v17 phase export does not establish
the same shape for v33-v35. Program parameter/default, hierarchy-parent and
additional phase metadata acceptance still require supported-range export
evidence. This implementation makes no new exported-shape claim for #104.

This library implementation does not close #89, #90 or #91. ControlZebra
application integration and supported-range export acceptance remain pending.
