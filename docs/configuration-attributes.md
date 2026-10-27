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
`sourcePath` addresses its own header. Mapped nested typed fields, including tasks, can be located through
`document.mappings`. Paths are not
stable identities across revisions. The optional `sourceElements` property allows
legacy/custom documents to omit this capability; a missing index means unavailable,
not an export with no attributes. The high-level L5X document APIs populate it.
The controller-only API and JSON input do not expose this index.

```tsx
import { SourceAttributeInspector, AttributeTable, findSourceElement } from 'ladder-visualizer';

<SourceAttributeInspector document={document} value={resource.data} />
// Embedding apps can use only the selected table, keeping Name first.
<SourceAttributeInspector document={document} value={resource.data} tableOnly pinName />

const element = findSourceElement(document, resource.data);
if (element) {
  // The same table is used for any element, with no property-name list.
  return <AttributeTable attributes={element.attributes} />;
}
```

`findSourceElement(document, value)` resolves original normalized objects through
resources and existing source mappings. It uses object identity within that
document, with no entity-name rules or path construction in the viewer. Copies,
objects from another parse, and ambiguous nested declarations return `undefined`.
For declarations without field mappings, lookup stays inside the original object's
owning resource and matching direct collection, requiring a unique exported Name.
Other unmapped elements remain accessible through the default source browser.
An unavailable header must not become an empty map in a comparison.

The inspector starts at the supplied `value`'s header, an explicit `initialPath`,
or the export root when neither is supplied. It browses children, returns to
parents, and searches element names and paths, showing 50 choices at a time.
Changing `value` or `document` resets the selected header; remount to reset all
navigation state. A missing requested header reports unavailable.

`tableOnly` (default `false`) removes the source heading/path and the entire
navigation panel. The supplied `value` or `initialPath` determines the table even
if the user previously browsed elsewhere. Its ordinary attribute filter and sort
controls remain. `className` applies directly to the table wrapper in this mode.
Normalized/JSON inspection keeps its labeled, lazy nested-property presentation.

`ControllerInfo` and `ModuleInfoTable` accept an optional `document` and use this
same inspector for their property content, including `tableOnly` and `pinName`. Controller counts and derived module
classification/location remain summaries. Nested ports, connections, keying and
unknown extension elements use the same attribute table, without manual field
lists or unit conversions. When no document is supplied, the inspector labels
its values **Normalized properties** and enumerates the model's scalar fields;
collections and metadata expand lazily. Dates use ISO text, and omitted values
stay omitted. This preserves JSON and controller-only API compatibility without
claiming that normalized defaults are exported XML attributes.

The demo opens the common property view directly for controllers, modules,
tasks, programs and tags. Routines, AOIs and data types have a **Properties**
section inside their existing tab, alongside their structured viewers. There is
no separate Attributes button or duplicate configuration tab.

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
`pinName` (default `false`) keeps an exported `Name` row first; normalized `name`
is used when no `Name` exists. It applies after any column/direction sort and
preserves normal filtering: a name excluded by the query is not shown. Missing
names are not invented, and comparison values/changes are untouched. The option
is available on `AttributeTable`, `ConfigurationTable`, `SourceAttributeInspector`,
`ControllerInfo` and `ModuleInfoTable`, including nested normalized tables.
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
The comparison preview shows available exported headers alongside typed details,
including a synthetic unknown task field. Nested objects that cannot be resolved within their original owner
remain available through source browsing; names alone never select a header.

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
The normal demo opens the common tag property view from motion navigation and
tag rows, including MESSAGE tags. Browse its Data children to inspect parameter
attributes. Configuration values also expand in `TagTable`; `ConfigurationTable`
remains available to hosts that need a focused tag/default-data comparison.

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
