# Document comparison

`diffDocuments` compares supported normalized L5X fields and the original decoded
source text independently. It parses each supplied revision internally, so its
parse result always belongs to the text that the caller supplied.

The API reference below describes shipped behavior. The
[approved comparison design](#approved-comparison-design-pending-implementation)
records pending implementation requirements separately.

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

## Approved comparison design, pending implementation

Status: approved design, pending implementation. Application work is tracked in
[IOFabrik #225](https://github.com/IOFabrik/IOFabrik-CE/issues/225). Library work is
split across [#199](https://github.com/IOFabrik/ladder-visualizer/issues/199),
[#200](https://github.com/IOFabrik/ladder-visualizer/issues/200), and
[#201](https://github.com/IOFabrik/ladder-visualizer/issues/201).
This section defines the target contract. It does not add APIs or change the
current examples or count contract above. The
[selected-browsing API reference](selected-preview-browsing.md) also describes
shipped behavior. The current eager opener can fail structured parsing for an
entire revision after a file diagnostic, and comparison is not Git-file-scoped.

### Complete context and file scope

The planned comparison loads both complete revision contexts and calculates all
comparisons during initial loading. L5X uses each complete export. ACD comparison
uses each complete preview directory, including declarations, dependencies,
routine descriptors, and ST sidecars. Navigation and non-diff details use those
complete models. A detached preview XML file or ST sidecar is not a standalone
L5X project.

Git records determine the files in an ACD comparison and retain each side's
physical path. The library resolves their logical owners within the full
contexts. Full-context differences must not add unchanged files to that list.
Formatting, BOM, metadata, or protected-payload changes can remain source-only
changes. A Git file change does not prove a typed entity change.

The app excludes only the manifest and `.gitattributes` files from the bundled
preview and opens their text diffs separately. The current `metadataFiles`
classification does not justify dropping other requested files, including
`export-options.yaml`, from that comparison.

Direct source edits and dependency-derived rendering changes remain distinct.
For example, changing an AOI parameter from Input to Output can change the
normalized ports of an unchanged FBD routine. That routine does not become a
changed file. If its XML also has a whitespace edit, owner filtering alone still
cannot attribute the derived port changes to a direct routine edit.

### Availability and correspondence

The target reader isolates unavailable files or scopes while retaining healthy
Pretty views, original bytes, navigation evidence, and source origins. Dependent
views explain missing definitions or context. Root or owner failures can affect
multiple dependent files, so fallback boundaries must follow actual dependencies.
Unreadable, unsupported, protected, or missing context never becomes an empty
implementation or a fabricated addition or removal.

An unavailable historical preview produces a notice and original-source access
where possible. Historical comparison offers no generation action. Unknown or
protected representations retain Raw inspection and an explanation of the limit.

Only established unique counterparts are paired. Ambiguous entries remain
separate and reachable. Git rename evidence preserves old and new file paths;
it does not prove a semantic rename. Meaningful order changes, including task
schedules, UDT members, and AOI interfaces, require explicit comparison evidence.
Export renumbering alone must not cause cascading edits.

Routine edit variants require reliable identities. Base, named, present-empty,
and absent variants remain distinct. A representation without a reliable
comparison stays Raw instead of combining competing bodies into one routine.

### Details, shared rendering, and ownership

The target removes comparison totals, count badges, count-only summaries, and
count-driven empty or unchanged states. AOI parameter and local-tag changes
become inspectable records with old and new values and changed fields. Current
`summary.totalChanges`, parameter summaries, and badge behavior remain shipped
behavior until this work replaces them. Parser fixture inventory counts are
separate test evidence and remain useful.

The design requires full-file and comparison views to share ST line rendering
and syntax highlighting. Each side must retain its own line numbers, source
origins, and multiline-comment state. Added and removed lines must remain visible
alongside unchanged context. Both full models must retain the canonical module
hierarchy, including exported parent, port, bus, and slot context and unresolved
relationships.

The app owns Git records, revision pairing, complete data delivery, session
lifetime, navigation, tabs, and native actions. The planned comparison integration
replaces range and projection delivery with complete revision inputs. Full-file
browsing retains its selected-content delivery contract. The library
owns Rockwell parsing, availability, correspondence, direct-source comparison,
provenance, and reusable rendering. The internal bench exercises those contracts.
Additional vendors can supply their own models without a universal PLC model.
The approved work replaces the internal design directly, without migration, deprecation,
compatibility-shim, or rollout work.

### Required qualification

Implementation starts with independently expected failing tests, then makes them
pass. Three actual independent review and fix cycles are required. Every P1 and
P2 finding must be resolved and verified in each cycle.

Qualification requires compatible real cases from both
[AB-samples](https://github.com/IOFabrik/AB-samples) and
[proj_1-studio5000](https://github.com/nikteworks/proj_1-studio5000), selected after
inspection of their contents and export versions. Candidate cases include AB
ST, AOI, module, and equipment-phase previews; the CF_Read_Write description pair;
TemperatureControl contact, duplicate-JSR, and FBD changes; and Delta
coordinate-system tag data. Expected results must come from independent source
inspection or a suitable native oracle, never from the comparator under test.
Controlled copies must be labeled separately from unmodified real projects.

Evidence must record full source commits, the installed library revision,
export and controller versions, input hashes, and expected and observed results.
Private corpus payloads must stay out of public fixtures and public reports. App
qualification must use the installed public package, including its exports,
types, and styles, without source aliases or local-library symlinks.
Authored fixture results, component and browser checks, native exporter results,
Windows desktop acceptance, and SDK acceptance remain separate evidence.
The existing corpus gates and examples do not establish these pending criteria.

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
