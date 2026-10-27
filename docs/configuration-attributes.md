# Exported attributes

`parseDocumentString`, `parseDocumentBuffer`, and `parseDocumentFile` expose
`PlcDocument.sourceElements`: every XML element header in source order. Capture
happens before typed normalization, without a list of element or attribute names.
Controllers, tasks, programs, routines, tags, AOIs, modules, data types, their
nested configuration elements, and unfamiliar extensions use the same model:

```ts
{
  sourcePath: '/RSLogix5000Content/Controller[1]/Tasks[1]/Task[1]',
  parentPath: '/RSLogix5000Content/Controller[1]/Tasks[1]',
  name: 'Task',
  attributes: { Name: 'PeriodicTask', Type: 'PERIODIC', Rate: '010.0' },
}
```

Attributes retain their XML-decoded strings, including unknown names, empty
values and surrounding whitespace. No absent fields or typed defaults are added.
XML entity spelling and attribute order are not retained. Empty containers have
an empty map; child attributes belong to their own elements. Text, descriptions,
routine bodies and opaque payloads remain in their existing representations.
Capturing a header does not decode a payload or upgrade a partial parse to complete.

`sourcePath` and `parentPath` describe locations in this document. Each resource's
`sourcePath` addresses its own header. Nested typed fields such as tasks and
program parameters can be located through `document.mappings`. Paths are not
stable identities across revisions. The optional `sourceElements` property allows
legacy/custom documents to omit this capability; a missing index means unavailable,
not an export with no attributes. The high-level L5X document APIs populate it.
The controller-only API and JSON input do not expose this index.

```tsx
import { SourceAttributeInspector, AttributeTable } from 'ladder-visualizer';

<SourceAttributeInspector document={document} initialPath={resource.sourcePath} />

const element = document.sourceElements?.find(item => item.sourcePath === resource.sourcePath);
if (element) {
  // The same table is used for any element, with no property-name list.
  return <AttributeTable attributes={element.attributes} />;
}
```

The inspector starts at `initialPath` (or the export root), browses direct children,
returns to parents, and searches element names and paths. Child/search lists show
50 items at a time. Remount with a new key to change the initial selection.
In the demo, select a task or program to open its attributes, or use **Attributes**
for the current controller, routine, module, AOI, data type or configuration tag.
The same inspector reaches nested elements that have no dedicated viewer.
Existing structured tables and logic viewers keep their domain-specific content.

## Motion and message values

L5X `Data` and applicable `DefaultData` owners normalize the `Axis`,
`CoordinateSystem`, `MotionGroup`, and `Message` representations into the same
`NormalizedConfigurationTagValue` shape:

```ts
{
  kind: 'configuration',
  elementName: 'MotionGroupParameters',
  attributes: {
    CoarseUpdatePeriod: '3000',
    Alternate1UpdateMultiplier: '1',
    Alternate2UpdateMultiplier: '1',
    // Every other exported attribute is retained too.
  },
}
```

Records live in `NormalizedTagData.values`, alongside the existing decorated
value model. No attribute-name list or axis-type list controls normalization.
Attribute names are case-sensitive; values retain their XML-decoded text, numeric
spelling, list order, surrounding whitespace and empty strings. XML entity spelling
and attribute order are not semantic changes. A missing attribute remains absent.
Repeated parameter elements remain separate records in source order.

The format-to-element mapping is intentionally small: AxisParameters,
CoordinateSystemParameters, MotionGroupParameters and MessageParameters. Unknown
formats, missing expected elements, unexpected children and nonempty element text
produce partial-status diagnostics. Known attributes still normalize, and the
document API retains the source representation for inspection. Callers should
present parser diagnostics alongside a table; an attribute table cannot describe
unsupported nested content.

## Viewing and comparing

```tsx
import { ConfigurationTable, AttributeTable, diffAttributes } from 'ladder-visualizer';

// Also accepts an AOI/local-tag DefaultData array. A program parameter's
// singular defaultData can be wrapped in an array.
<ConfigurationTable data={tag.data} />
<ConfigurationTable data={currentTag?.data} previousData={previousTag?.data} compare />

// For any already-matched pair of elements, use their source attribute maps.
<AttributeTable attributes={currentAttributes} previousAttributes={previousAttributes} compare />
const rows = diffAttributes(previousAttributes, currentAttributes);
```

The tables filter names and values, sort columns, wrap long text, and use the
existing theme variables. Comparison lists added, removed, modified and unchanged
attributes. `""` denotes an exported empty string; `Not present` denotes absence.
The explicit `compare` flag permits whole-record additions and removals.
An undefined side means the record is absent. A failed or unavailable revision
must instead remain unavailable in the host; use `diffDocuments` to establish
revision availability before rendering a configuration comparison.

Match owners using the existing entity rules (name within the owning scope), then
look up each side's header in its own document. Do not join two source indexes by
occurrence path: inserting or reordering a program changes those paths. A renamed
entity follows the existing addition/removal convention. Unknown element families
need explicit pairing or host-defined identity before a two-sided comparison.

`sourceElements` does not change normalized diff counts. An unknown controller or
routine attribute edit can leave typed counts at zero while changing the source.
Use the attribute table for an explicitly selected pair and retain the original
source/coverage indicators; this is not a new whole-document semantic diff.
The comparison preview shows exported task, program and parameter headers alongside
their existing typed details, including a synthetic unknown task field.

`diffAttributes` compares strings exactly: `1.0` versus `1` is modified. It returns
all rows in attribute-name order and does not interpret units, bit fields, paths,
axis lists or kinematics. `diffControllers` already compares normalized tag data
and reports configuration changes as tag `data` property changes; the same holds
for normalized defaults in their owning entities. `ConfigurationTable` pairs
records by format, element name and occurrence, retaining separate repeated
records rather than flattening them into one map.

## Motion navigation

`ProgramNavigator` displays controller MOTION_GROUP tags and their AXIS_* and
COORDINATE_SYSTEM members. It reads `AxisParameters.MotionGroup` and
`CoordinateSystemParameters.MotionGroupInstance`, matching unique group names
case-insensitively. Missing, conflicting and ambiguous references remain visible
under **Unassigned or unresolved**. It does not guess group membership from
position in the file or infer hardware connections.

`onMotionTagSelect(tag, controllerTagIndex)` lets a host open a configuration view;
the controlled selection key is `motion-tag-${controllerTagIndex}`. Selecting a
group inspects its attributes; the chevron or arrow keys expand its members.
The normal demo opens configuration tabs from motion navigation and tag rows,
including MESSAGE tags. Configuration values also expand in `TagTable`.

Run `npm run dev` and open `/preview/configuration.html` for export-derived v34
examples, synthetic comparison deltas, and light/dark themes.

## Evidence and remaining limits

The general attribute index is checked against an independent DOM traversal of
controller configuration, task, program parameter, motion/message, encoded AOI,
and full example fixtures. Synthetic cases check unknown namespaces, repeated
children, exact strings, controller-only exports, scoped names and reordering.
These checks demonstrate capture fidelity, not validation of unfamiliar fields.
A local run against all 64 original L5X exports in AB-samples at
`a91dbe8f69107fe4e4e2cff5febca812312a33c1` matched 146,065 element headers and
326,419 attributes against independent Python ElementTree extraction through the
built public document API. All 64 documents retained partial status for their
existing unmodeled content; header capture does not establish full normalization.

The [fixture provenance](../tests/fixtures/l5x/configuration/README.md) records
actual v34.01 evidence and the four axis categories absent from AB-samples.
The parser is not gated by axis category, software revision or the incomplete
XSD attribute inventory. Generic display is available without deciding units or
reproducing Studio's property tabs. Friendly labels, unit conversion, live values,
motion validation and hardware association resolution are outside this slice.
The [best-effort beta policy](l5x-compatibility.md) still applies.
