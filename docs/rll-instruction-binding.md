# RLL instruction definitions and operand binding

![Light-theme RLL binding preview](assets/rll-bindings-light.png)

[Dark-theme preview](assets/rll-bindings-dark.png). These browser captures use
controlled demonstration calls; actual export evidence is described separately
below.

RLL exports contain mnemonic calls with positional arguments. The runtime RLL
library resolves those calls against source-qualified definitions before layout
or rendering. It replaces the old handwritten display catalog; ordinary ladder
views, comparison views, and measurement consume the same binding presentation.
The definition and resolution modules under `src/rll` do not depend on React.

## Evidence and scope

The [Allen-Bradley evidence catalog](allen-bradley/README.md) records the installed
v34/v38 help, including its contradictions and missing classifications. It is an
evidence source, not an automatically valid call signature. Reviewed annotations
establish argument positions using explicit syntax and version-qualified export
evidence. Source table order alone does not establish invocation order.

Runtime coverage is incremental. The first slice covers representative contacts,
coils, fixed arithmetic, timer/counter structures, JSR/SBR/RET, and exported AOIs.
The [generated runtime coverage ledger](../catalog/allen-bradley/rll-runtime-coverage.json)
distinguishes catalog inventory from reviewed argument bindings and unresolved
gaps. A documented instruction is not
automatically a fully resolved runtime instruction. FBD, ST and SFC integration
remain outside this module's scope.

| Coverage in this slice | v34 | v38 |
| --- | ---: | ---: |
| Source interface candidates inventoried | 321 | 308 |
| Runtime definitions | 31 | 33 |
| Definitions with reviewed positional contracts | 31 | 2 |
| Runtime definitions with unresolved positions | 0 | 31 |

The inventory includes explicit unavailability and unresolved language identities;
these counts are not a claim that every candidate is an RLL instruction. Reviewed
positions also do not imply every semantic field is known: datatype, role and
access claims retain their individual evidence limits. v38 positive export
conformance remains unverified; those definitions retain only independently
established metadata and neutral rows where argument positions are unresolved.

The [SDK evidence corpus](../tests/fixtures/rll/README.md) retains original v34.01
rung strings and declaration properties with source fingerprints. Synthetic test
envelopes and negative cases are separate from actual export evidence. No v38
export-conformance claim follows from those v34 examples.

## Resolution policy

Built-in selection uses the export's software revision and processor context,
not controller firmware revision as a substitute for software revision. Evidence
is qualified by software major version and documented controller family; it does
not establish every minor release's behavior. The resolver never chooses the
newest or nearest definition for an unsupported or missing version. It never
borrows a definition from another language.

When applicable verified RLL metadata is unavailable, the instruction renders as
the existing generic block. Its mnemonic and all raw arguments remain visible,
with neutral `Param N` labels. There are no unverified names, types, directions,
descriptions, member references, or contact/coil hints. This rule also applies to
context-free legacy calls, including familiar mnemonics such as XIC and OTE.

Within an applicable definition, proven positions can bind independently.
Ambiguous positions remain neutral. For example, the v38 TON help gives different
Preset/Accum table orders for TIMER and TIMER_T without establishing that either
table is the serialized RLL call order. An exported tag type can distinguish
structure variants, but cannot prove an undocumented argument position.

Missing metadata and binding problems preserve successful source parsing. They
do not discard a rung or turn successful grammar parsing into failure. Binding
diagnostics are separate from grammar diagnostics.

## Binding contract

The conventional v34 timer/counter pseudo-operand positions have an independent
serialization reference in Rockwell's [Import/Export manual, chapter 9](https://literature.rockwellautomation.com/idc/groups/literature/documents/rm/1756-rm014_-en-p.pdf).
Reviewed annotations pair that neutral-text format with the actual v34 exports
and version-qualified help. They do not extrapolate it to v38 TIMER_T. The same
manual has an SBR row that conflicts with the observed v34 calls; that discrepancy
is retained in the annotations rather than applied across versions.

`Instruction.binding` contains the selected definition, stable operand identities,
raw source argument indexes, types and roles where established, provenance,
diagnostics, and a presentation shared by every RLL rendering path. Original
`operands`, `source`, `sourceSpan`, and `operandSpans` remain unchanged.

The following are distinct:

- An invocation argument and its exact position in the source call.
- A backing structure's member, such as `TimerTag.PRE`.
- A displayed field and its source argument index.
- A parameter's Input/Output/InOut role and any separately established access.
- Contact/coil/box presentation and condition/operation placement.

The old categories named `input` and `output` describe contact and coil
presentation. They do not establish operand direction. InOut parameters are one
binding, not two invented visual operands. Unstated types, roles, and access
remain absent rather than guessed.

`TON(TimerTag,?,?)` retains both literal `?` arguments. Proven member references
may be displayed separately; stored tag values are not substituted into the
source. Each display row retains its original `sourceIndex`, so comparison
highlights cannot move when metadata enriches a row.

The first slice validates argument structure, counts, and binding rules. Known
exported tag types can help distinguish documented variants. It does not perform
general expression type checking, PLC simulation, or scan-time read/write
analysis. Unresolved expressions stay available as raw source.

## AOIs and isolation

AOI definitions come from the parsed controller, preserving declaration order,
parameter types, usage, requiredness and visibility. The instance argument is
separate from parameters. Visibility alone does not establish which parameters
appear in a serialized call; optional and implicit parameters must not shift the
remaining labels. If the applicable invocation rule cannot establish a mapping,
the corresponding argument remains unresolved.

Exported AOI evidence can remain usable when built-in help metadata is unavailable
for that controller's version. Each parsed controller owns its own context and
bindings. A previous revision's AOI interface cannot leak into the current
revision. Global registration is an explicit compatibility operation and does
not change bindings already returned by parsing.

## Public APIs and compatibility

Full L5X/JSON parsing finalizes bindings after controller metadata and AOI
interfaces are available. Continue passing the returned `context` to viewers.
Low-level callers can supply explicit context:

```ts
import { parseRungDetailed, resolveRLLInstruction } from 'ladder-visualizer';

const context = {
  softwareRevision: '34.01',
  processorType: '1756-L73',
};
const rung = parseRungDetailed('XIC(Start)OTE(Run);', context);
const timer = resolveRLLInstruction(
  { mnemonic: 'TON', operands: ['CookTimer', '?', '?'] },
  {
    ...context,
    lookupOperandType: operand => operand === 'CookTimer' ? 'TIMER' : undefined,
  },
);
```

The existing registry/context APIs remain callable through adapters to the new
core. Context-free built-in arrays are deprecated and empty; an empty registry
does not silently acquire bundled metadata. `createInstructionRegistry(context)`
provides applicable definitions. Mutable caller registrations remain explicit
presentation declarations and do not acquire invented semantic types or roles.
Registration, overwrite, removal, and global opt-in operations continue to apply
to subsequent binding operations.

Regenerate compact runtime data with `npm run rll:generate`; validate committed
outputs with `npm run rll:check`. CI checks these artifacts separately from the
help-reference extraction tests (`npm run ab:test`). The full evidence catalogs
and raw manuals are not bundled into the runtime package.

This preserves callable interfaces while deliberately changing unsupported
context-free rendering to the generic fallback. Applications that previously
depended on ambient built-in/global metadata should retain the parsed document's
bindings and pass its isolated context.

## Diagnostics and comparison

The normalized binding exposes structured diagnostics with source positions
where available. A subtle instruction-local marker provides an accessible
explanation; no dedicated diagnostics panel is added. Raw source remains usable
when metadata is missing, ambiguous, or inconsistent with the argument count.

Logical comparison remains source based. Binding provenance, diagnostic changes,
presentation categories, and catalog updates do not create rung changes by
themselves. Source argument indexes drive operand highlights. Different revision
contexts can render different verified labels without rewriting either revision.
