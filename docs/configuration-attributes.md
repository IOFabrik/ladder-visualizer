# Configuration attributes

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

// The lower-level table works with any string attribute map.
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

The [fixture provenance](../tests/fixtures/l5x/configuration/README.md) records
actual v34.01 evidence and the four axis categories absent from AB-samples.
The parser is not gated by axis category, software revision or the incomplete
XSD attribute inventory. Generic display is available without deciding units or
reproducing Studio's property tabs. Friendly labels, unit conversion, live values,
motion validation and hardware association resolution are outside this slice.
The [best-effort beta policy](l5x-compatibility.md) still applies.
