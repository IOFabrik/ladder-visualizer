# Document comparison

`diffDocuments` compares supported normalized L5X fields and the original decoded
source text independently. It parses each supplied revision internally, so its
parse result always belongs to the text that the caller supplied.

This page describes complete-document comparison and bounded comparison of
verified exploded-preview captures. These APIs keep interpretation, original
source differences, and unavailable evidence separate.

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

## Bounded preview comparisons

`prepareBoundedPreviewComparison` accepts two immutable, verified sources and
explicit physical file records. The caller owns verification, capture lifetime,
original bytes, and the selected revision identities. An adapter must not read
the current working file while serving an older captured revision.

```ts
import { prepareBoundedPreviewComparison } from 'ladder-visualizer';

const comparison = await prepareBoundedPreviewComparison({
	identity: capturedPairIdentity,
	previous: { state: 'present', source: verifiedPreviousSource },
	current: { state: 'present', source: verifiedCurrentSource },
	files: gitFileRecords,
	signal,
});

try {
	const subject = comparison.subjects[0];
	if (subject) {
		const selected = await comparison.resolve(subject.id, signal);
		inspect(selected.entries, selected.diagnostics);
	}
} finally {
	comparison.dispose();
}
```

Each revision input is `present` with a `VerifiedExplodedPreviewSource`, proven
`absent`, or `unavailable` with diagnostics. The verification contract is the
same as [selected preview browsing](selected-preview-browsing.md). This API does
not authenticate manifests, invoke the SDK, or call `openExplodedPreview` as a
preparation step.

Preparation indexes both revisions and resolves every supplied Git file subject
with the declarations, type definitions, and routine context required for that
subject. Jobs run serially. Their full models are released between subjects,
leaving compact summaries and indexed navigation. A large unrelated value body
does not need to become a normalized object graph.

Use a subject's `itemChanges` to decorate changed navigation entries and build
changed declaration rows. Each record retains the verified `previousId` and
`currentId` pair with its `kind`. An addition has only `currentId`; a removal has
only `previousId`. Keep the containing subject to identify the physical source.
Do not infer another pair from declaration names. The subject's
`previousIds` and `currentIds` describe physical ownership, which can include
unchanged inline declarations and their owner. File ownership alone does not
establish a change to each contained entry.
The subject's `state` describes the file result. Each detail entry's `changeKind`
describes its supported addition, removal, or modification.

`resolve(id)` accepts a prepared subject ID or an indexed item ID. A Git-owned
selection retains its physical file scope, including separate XML descriptor
and ST sidecar evidence. An indexed routine selection compares each logical pair
once, using the union of its supplied Git file subjects. XML descriptor changes
own exported properties and inline edit bodies. Sidecar changes own only their
corresponding ST bodies. Unchanged sidecars do not hide changed inline edits.
An indexed selection outside all supplied Git subjects
returns `state: 'context'` and neutral per-side models. It supplies no property
changes, routine diff, or addition and removal classification.

Subject states remain `changed`, `source-only`, `unchanged`, and `unavailable`.
These describe the supported file scope. They do not certify project equivalence.
Protected content can have a source-only difference without a decoded PLC model.
Unavailable reads, parse failures, unknown counterparts, and exhausted budgets
do not establish an empty implementation or an addition or removal.
Unsupported description, comment, or datatype-member bodies also remain
unavailable instead of becoming an empty text field or a false removal. Their
captured originals and independently healthy subjects remain inspectable.
Datatype members require nonblank logical names for a selected model.
When a detail fails after establishing a reliable counterpart, its entries
retain the per-side item references needed to inspect both originals. These
references do not imply that a partial parsed model is available.

Selected routine context requires a complete, unambiguous AOI parameter
interface before it supplies RLL member types or called-AOI definitions.
Incomplete context retains the routine body and reports an explicit diagnostic;
surviving parameter headers alone do not establish that interface.
An unnamed local tag does not invalidate a complete parameter interface.
A missing parameter name does not hide a verified FBD local-tag schema.

Two uniquely verified controller roots are the same comparison subject even
when their exported names differ. Their selected properties use the supported
L5X controller field comparison. Preserved vendor metadata does not repeat
those fields as an object-level change.

The comparison caches one active detail pair. Superseded requests can be aborted,
and `dispose()` cancels pending work and releases the cache. Resolving another
selection can repeat bounded parsing from the same immutable capture, but it
cannot substitute another revision's bytes. The caller must unmount inactive
detail views and release any results it retains itself.

Selected datatype entries expose `dataTypeDiff` from the existing L5X datatype
and member comparison. `changes` contains supported datatype properties and
verified member order, while `dataTypeDiff.memberDiffs` contains changed members.
The selected revision models retain every member for context. Summaries do not
retain these models or member changes.

By default, each verified revision can contain 10 MiB, including the manifest.
A single declaration or property response can contain 8 MiB. A detail job can
read 10 MiB across both sides, including projections and dependencies.

For larger verified captures, set `resourceLimits: { maxSourceBytes: 150_000_000 }`
per file and selected response. Set `maxRevisionBytes: 300_000_000` to allow
companion files in each inventory and `maxDetailBytes: 600_000_000` for reads
across both revisions of one detail. The revision limit defaults to the file
limit. The detail limit defaults to the revision limit. All three values
must be nonnegative safe integers in bytes. An oversized revision is unavailable
before indexing. Exhausting a detail allowance affects only that detail.

Byte overrides preserve the 2,048-file limit per revision, the 100,000 XML-element
allowance per detail and the 100,000-object check on retained models. Before
normalization, ladder routines allow up to 100,000 lexical units. Expression
scanning allows 1,000,000 tokens, 100,000 reference and argument slots, and
64 nesting levels. Overly complex selections report
`PREVIEW_EXPRESSION_LIMIT_EXCEEDED` and leave the originals available.
Projections and source validation
must also obey byte, depth, time, cancellation, and work limits. Full-source
validation is independent of semantic node accounting. A readable prefix cannot
prove that the unretained suffix is valid XML.

The named `inspectVerifiedPreviewPair` export in
[the public example](../examples/exploded-preview.ts) accepts verified sources
directly and resolves one prepared subject. Its standalone folder command uses
the separate complete-preview API below.

<a id="exploded-preview-revisions"></a>

## Complete preview comparisons

Use `openExplodedPreview` to capture each complete preview directory, then pass
explicit file records to the synchronous comparator:

```ts
import { openExplodedPreview, compareExplodedPreviews } from 'ladder-visualizer';

const previous = await openExplodedPreview(previousSource);
const current = await openExplodedPreview(currentSource);
const comparison = compareExplodedPreviews(previous, current, [
  { path: 'RSLogix5000Content/Programs/Main/Routines/Logic.xml', status: 'modified' },
  { path: 'RSLogix5000Content/Programs/Main/Routines/Current.st',
    oldPath: 'RSLogix5000Content/Programs/Main/Routines/Previous.st', status: 'renamed' },
]);

for (const subject of comparison.subjects) {
  const changes = subject.typed?.programs;
  const previousOriginal = subject.previous.evidence;
  const currentOriginal = subject.current.evidence;
}
```

The app supplies Git records. The [executable folder example](../examples/exploded-preview.ts)
and [README command](../README.md#run-the-folder-example) instead use public
`diffPreviewFiles` byte observations as illustrative folder subjects. Those
observations do not establish Git history. Both use package-root functions and
public types.

`previous` and `current` retain the complete opened snapshots. Comparison does
not reread or reparse them. Each subject retains its original file record and
both physical paths, original byte evidence, owners, typed records, coverage,
and affected routine wrappers. Only explicit file records create subjects;
changes elsewhere in the full contexts cannot add files. A rename record
preserves both paths without proving that logical declarations are counterparts.

`subject.source.fidelity` is `bytes`, in contrast to the L5X wrapper's
`decoded-text`. `subject.state` distinguishes supported changes, source-only
changes, unchanged input, and unavailable comparison. Formatting, BOM, line
endings, or protected-payload changes can remain source-only. Missing or
unreadable evidence remains unavailable; it does not establish deletion.
`subject.correspondence` retains the uncertain old/current objects and owner even
when typed comparison is unavailable. Missing nested names still have physical
source ownership. They require Raw instead of becoming an unchanged declaration
or a proven addition or removal.
`metadataFiles` contains only supplied `manifest.json` and `.gitattributes`
records. Other requested files, including `export-options.yaml`, remain subjects.

`subject.routines` retains each original RoutineDiff and its program/AOI owner
and routine wrappers. Resolve a previous resource through
`comparison.previous.resolveSource` and a current resource through
`comparison.current.resolveSource`, then call that revision's `readRaw`.
Whole-routine lookup identifies original XML; `stContent.N.text` identifies an
actual ST sidecar line/edit variant. SFC `rawSource` uses originating-file UTF-16
coordinates; RLL instruction ranges use `rung.raw` coordinates. Resource IDs and
source paths locate content within one revision. They do not establish identity
across revisions.

Full contexts still supply declarations and dependencies for browsing and
rendering. An AOI interface change can alter the rendered ports of an unchanged
FBD caller; that does not create a caller subject or a direct caller edit. A
formatting-only caller subject likewise excludes those inherited port changes.

Inventory integrity, layout support, per-file availability, parse status, and
comparison coverage are [separate results](l5x-compatibility.md#manifest-backed-exploded-preview-v2).
A malformed or unavailable file preserves healthy scopes and readable captured
originals. Missing owner or root context can affect dependent scopes, which
retain explicit availability evidence. The demo's **Browse previous/current
revision**, **Open original XML**, **Open original ST**, and **Return to
comparison** use the captured revisions. Existing single-file L5X opening remains
available. Protected or unsupported bodies retain Raw access and coverage limits.

The authored DayOfWeek pair exposes its changed rung under `MainProgram` /
`Test_DOW`; controller-description edits appear in `controllerInfo.changes`.
Inspect those records and coverage to assess the change. Release evidence combines
the [parser corpus gate](exploded-preview-corpus.md) and
[comparison corpus gate](exploded-preview-corpus.md). Those gates do not certify
project equivalence.

## Matching and inspectable details

Programs and tasks match by name. Parameters match by name within their owning
program. A parameter rename produces a removal and an addition. Exported UIDs
remain comparable properties rather than evidence of stable identity across
revisions. Document occurrence paths are locations, not identity keys.

Only proven unique counterparts match. Ambiguous duplicate declarations remain
separate and inspectable through their source evidence. Names, occurrence paths,
and Git rename records do not establish semantic renames.

Task schedules own ordered program references. A matching program
`executingTaskName` is context when each revision has one unique program and one
unique, agreeing task assignment. A coherent reassignment appears in task
details. Without task context, the program declaration compares locally.
Contradictory or ambiguous assignments remain explicit rather than being
silently suppressed.

Task, program parameter and program-local changes retain their own detail records.
AOIs expose `parameterDiffs` and `localTagDiffs`, including added and removed
declarations. Each record retains its name, kind, original old/current objects and
changed properties. Defaults preserve complete nested values, source member names,
array indices, representation order and numeric strings. Same-name tags, locals
and parameters remain separate collections.

Comparison models contain no totals or count-only summaries. Inspect actual
records and coverage to distinguish changed, unchanged, source-only and unavailable
results. Controller metadata changes remain in `controllerInfo.changes`.

<a id="approved-comparison-design-pending-implementation"></a>

## Application adapter contracts

The bounded API above and the complete-preview API have separate loading
contracts. An application selects the appropriate API explicitly. Bounded
comparison does not fall back to complete-project normalization when a selected
detail fails. The [selected-browsing API reference](selected-preview-browsing.md)
documents the source callbacks reused by bounded comparison.

### Complete context and file scope

An ACD source capture includes its complete preview directory, with declarations,
dependencies, routine descriptors, and ST sidecars. Complete captured bytes do
not require complete normalized models. Bounded comparison uses metadata indexes
and selected dependency closures. A detached preview XML file or ST sidecar is
not a standalone L5X project.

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

Comparison isolates unavailable files or scopes while retaining healthy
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

Comparison totals, count badges and count-only summaries are removed. Parser
fixture inventory counts remain separate test evidence. Domain numbers, such as
line numbers, array dimensions and module slots, remain visible.

`StructuredTextComparison` uses the full-file viewer's syntax highlighting and the
existing sequence alignment. Pass `previous` and `current` arrays of `STLine` from
the selected reliable routine body. Each revision is highlighted in source order
before alignment, so multiline comments cannot inherit state from the other side.
Original line numbers, blank lines and trailing newlines remain inspectable.
An empty array is captured empty content; an omitted array means a proven absent
body. Callers keep protected, unsupported or uncertain bodies in Raw.

The indexed revisions retain the canonical module hierarchy, including exported
parent, port, bus, and slot context and unresolved relationships. Selected
attribute paths remain local to their projections, rather than claiming a
complete original-file occurrence index.

The app owns Git records, revision pairing, complete source captures, session
lifetime, navigation, tabs, and native actions. Bounded range and projection
callbacks read only those captures. Full-file browsing retains its
selected-content delivery contract. The library
owns Rockwell parsing, availability, correspondence, direct-source comparison,
provenance, and reusable rendering. The internal bench exercises those contracts.
Additional vendors can supply their own models without a universal PLC model.

### Required qualification

Qualification uses independently established source expectations and relevant
regressions. Library fixture results, application integration, and native
execution remain separate evidence.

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
The existing corpus gates and examples establish only their recorded library
contracts. They do not establish the remaining application, desktop, or SDK criteria.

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
