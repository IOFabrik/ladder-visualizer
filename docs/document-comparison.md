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
not authenticate manifests or invoke the SDK.

Preparation indexes both revisions and resolves every supplied Git file subject
with the declarations, type definitions, and routine context required for that
subject. Jobs run serially. Their full models are released between subjects,
leaving compact summaries and indexed navigation. A large unrelated value body
does not need to become a normalized object graph.

Pass `resourceLimits` to change what one comparison accepts:

| Limit | Default | Applies to |
| --- | --- | --- |
| `maxFiles` | 2,048 | Supported files in each revision |
| `maxXmlNodes` | 100,000 | XML elements read for one change, both sides together |
| `maxSourceBytes` | 10 MiB | Bytes read for one change, on each side |
| `maxXmlDepth` | 64 | Nesting in each XML file |

The total size of a revision has no limit, because the caller already holds its
bytes. Each permitted XML element allows 10 objects in the loaded change. It
also allows 2 names, numbers, or symbols in the text of one ladder routine, or
10 in one Structured Text routine: 200,000 and 1,000,000 by default. A change
over a limit is `unavailable` with a diagnostic, and the other subjects stay
usable. Tag, type, and property reads above 8 MiB, and arrays of more than
16,384 elements, stay Raw only at any setting. Time and memory grow with the
change, so raise a limit only as far as your host can hold.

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

Each detail job shares the default 10 MiB read allowance and 100,000 XML-element
allowance across both sides and their required projections. A separate
100,000-object check bounds retained models. Projections and source validation
must also obey byte, depth, time, cancellation, and work limits. Full-source
validation is independent of semantic node accounting. A readable prefix cannot
prove that the unretained suffix is valid XML.

`inspectVerifiedPreviewPair` in [the example](../examples/exploded-preview.ts)
accepts two verified sources and resolves one changed file. The example also
[runs from the command line](../README.md#run-the-folder-example) on two folders.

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

## Structured Text comparison

`StructuredTextComparison` uses the full-file viewer's syntax highlighting and the
existing sequence alignment. Pass the `stContent` lines of the previous and
current routine from a reliable body. Each revision is highlighted in source order
before alignment, so multiline comments cannot inherit state from the other side.
Original line numbers, blank lines and trailing newlines remain inspectable.
An empty array is captured empty content; an omitted array means a proven absent
body. Callers keep protected, unsupported or uncertain bodies in Raw.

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
