# Selected preview browsing

`indexExplodedPreview` and the selected loaders accept one
`VerifiedExplodedPreviewSource`. The caller verifies and retains the immutable
capture, controls original-file reads, and releases it when browsing ends.
Selected loading does not call `openExplodedPreview` or reconstruct a complete
controller.

This page documents the shipped selected-browsing APIs. The
[approved eager comparison design](document-comparison.md#approved-comparison-design-pending-implementation)
is pending implementation and does not change this current API reference.

## Metadata and identities

The index contains programs, AOIs, tasks, routines, declarations, and
`propertyEntries`. A declaration identity includes its kind, scope, `ownerPath`,
name, and physical `sourcePath`. A property identity includes kind, name, and
physical `sourcePath`. Pass the indexed entry to its loader. A bare declaration
name does not establish its owner.

Owners with `nameAvailable: false` have missing or ambiguous exported names.
Their physical names remain navigation labels. Such labels cannot establish
operand scope, declaration ownership, or AOI identity.

An owner's `declarationCollections` lists its exported `tag`, `parameter`, and
`localTag` collection headers, including empty collections. An empty list means
the readable descriptor supplied none of those headers. An undefined field means
the metadata could not establish collection presence. These facts reuse the
existing bounded metadata projection and do not transfer declaration values.
Check `hasUnavailableOwnerDeclarations(index, owner)` before treating an indexed
collection as complete. Unnamed declarations or unreadable split-tag metadata
prevent an empty row list from proving an exported empty collection.

Unavailable declaration metadata also prevents proving a local declaration absent.
Selected FBD blocks remain unresolved when their owner's declaration metadata is
incomplete. They do not borrow a same-named controller definition. Complete local
metadata still permits controller lookup when the local declaration is absent.

Controller motion tags carry compact `motion` metadata. Its `kind` is `group`,
`axis`, or `coordinateSystem`. Axis and coordinate-system membership is `named`
with `groupName`, `ungrouped` when the exported reference is explicitly empty,
or `unavailable` when no unique relationship is supplied. Navigation must keep
unresolved named references visible. Group lookup must reject ambiguous names.
The index retains relationships, not detailed configuration values.

Module property entries expose `moduleTopology` when bounded root, port, and bus
metadata is readable. This model uses the same module normalization as L5X and
feeds `buildModuleHierarchy`. It includes parent and parent-port references,
category, slot, and each port's bus size. It excludes descriptions, connections,
and I/O values. Missing topology keeps its physical property entry and original
path available. An absent bus or size does not establish a backplane.

Unsupported port collections, repeated singleton buses, opaque module metadata,
and unreadable projections leave topology unavailable. Missing, ambiguous, and
cyclic parents remain reachable through the canonical hierarchy's unresolved
nodes. These navigation models do not establish exported values or selected
module detail completeness.

## Selected reads and models

`loadExplodedPreviewRoutine(source, index, routineId, options)` loads the selected
RLL, ST, or FBD body. FBD normalization receives the captured processor and
software version, visible operand scopes, required value-free member schemas,
and referenced AOI parameter interfaces. Missing or ambiguous context remains a
diagnostic. Unsupported graphical routine kinds keep their exported header
attributes and original-source access.

`loadExplodedPreviewDeclaration(source, index, declaration, options)` loads one
controller or program tag, program parameter or local tag, AOI parameter or
local tag, or datatype definition. Shared owners require `readXmlDeclaration`;
there is no fallback that transfers an entire program or AOI. The returned
`dataTypeCatalog` contains the required datatype closure, indexed AOI parameter
interfaces, required module schemas, and applicable bundled reference definitions.
AOI defaults and whole owner bodies are not read for this schema. Module-defined
types require bounded `readXmlSchema` projections. Matching module providers use
the eager catalog's merge rules; unavailable or conflicting evidence does not
become an expandable type. Unrelated datatype and tag bodies are not read.

`loadExplodedPreviewProperties(source, index, entry, options)` reads controller,
task, program, AOI, or module properties through `readXmlProperties`. This
projection excludes declarations, routine bodies, and module I/O values. Routine
properties accompany the selected-routine result; datatype properties accompany
the selected declaration. Module projections retain supported port, bus, and
connection headers with their exported attributes.
Configuration tag headers retain exported attributes such as `ConfigSize`.
Configuration value bodies remain excluded and require separate original-file
inspection.

All loaders accept the existing operation timeout, byte, node, depth, and
cancellation budgets. Declaration and property responses are limited to 8 MiB.
Selected declarations also reject arrays with more than 16,384 elements in one
expansion or models that require more than 100,000 visited objects. Oversized
results retain selected exported headers and the physical original path, but do
not supply a model that could block the browser during expansion.

A missing model means unavailable supported content. It does not prove empty
content. Original files remain a separate caller-controlled inspection path.
A selected read failure does not invalidate independent indexed destinations.

## Exported attributes and source ownership

Selected results expose `sourceElements`, `sourceElementPath`, and
`sourceIndexComplete: false`. `sourcePath` remains the physical captured owning
file. Element paths describe the selected projection. They are not original-file
positions or a complete project source index. In particular, a projected second
parameter can become the first parameter occurrence within its projection.

Header identity checks use the index's XML attribute interpretation. Literal
attribute tabs and line breaks normalize as XML whitespace; whitespace character
references remain distinct. The selected `sourceElements` evidence remains
unchanged by these identity checks.

Pass these headers directly to the existing inspector. This displays exported
attribute strings, including unknown, empty, and nested attributes, without
showing normalized defaults as exported values:

```tsx
<SourceAttributeInspector
  sourceElements={result.sourceElements ?? []}
  initialPath={result.sourceElementPath}
/>
```

`ModuleInfoTable` accepts the same `sourceElements` and `initialPath` props.
`TagTable` accepts `result.dataTypeCatalog` through its existing `dataTypes` prop.
Use the normalized model for supported value presentation and the selected
headers for exported property inspection.

Each response belongs to the source capture and selection that produced it.
Abort superseded loads, reject late results, and retain only the active selected
detail. Opening an original or downloading it must read the physical owner from
that same capture.
