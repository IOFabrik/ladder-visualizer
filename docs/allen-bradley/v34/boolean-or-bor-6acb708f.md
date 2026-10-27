# Boolean OR (BOR)

Logix Designer v34 · instruction

The BOR instruction logically ORs up to eight Boolean inputs.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available in ladder diagram. |
| FBD | documented | Function Block Diagram; FBD Block; FBD Function |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction |  |  |
| FBD | block | table-2 | table-3, table-4 |
| FBD | function | table-6, table-7 |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### FBD Block — operands (table-2)

Language: FBD; form: block; instruction: BOR.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| BOR tag | FBD_BOOLEAN_OR | structure | BOR structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| BOR tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### FBD_BOOLEAN_OR Structure — members (table-3)

Language: FBD; form: block; instruction: BOR; structure: FBD_BOOLEAN_OR.

| Input Members | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If cleared, the instruction does not execute and outputs are not updated. Set to 0 on first download. |
| In1 | BOOL | First Boolean input. Set to 0 on first download. |
| In2 | BOOL | Second Boolean input. Set to 0 on first download. |
| In3 | BOOL | Third Boolean input. Set to 0 on first download. |
| In4 | BOOL | Forth Boolean input. Set to 0 on first download. |
| In5 | BOOL | Fifth Boolean input. Set to 0 on first download. |
| In6 | BOOL | Sixth Boolean input. Set to 0 on first download. |
| In7 | BOOL | Seventh Boolean input. Set to 0 on first download. |
| In8 | BOOL | Eighth Boolean input. Set to 0 on first download. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | — | — |
| In1 | input | read | source-label | not stated | — | — |
| In2 | input | read | source-label | not stated | — | — |
| In3 | input | read | source-label | not stated | — | — |
| In4 | input | read | source-label | not stated | — | — |
| In5 | input | read | source-label | not stated | — | — |
| In6 | input | read | source-label | not stated | — | — |
| In7 | input | read | source-label | not stated | — | — |
| In8 | input | read | source-label | not stated | — | — |

<a id="table-4"></a>

### FBD_BOOLEAN_OR Structure — members (table-4)

Language: FBD; form: block; instruction: BOR; structure: FBD_BOOLEAN_OR.

| Output Members | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. |
| Out | BOOL | The output of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Out | output | write | source-label | not stated | — | — |

<a id="table-6"></a>

### FBD Function — operands (table-6)

Language: FBD; form: function; instruction: BOR.

| Input Operands (Left Pins) | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Description |
| --- | --- | --- |
| In1 | BOOL | First Boolean input. |
| In2 | BOOL | Second Boolean input. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| In1 | input | read | source-label | not stated | — | — |
| In2 | input | read | source-label | not stated | — | — |

<a id="table-7"></a>

### FBD Function — operands (table-7)

Language: FBD; form: function; instruction: BOR.

| Output Operand (Right Pin) | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Description |
| --- | --- | --- |
| Out | BOOL | The output of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Out | output | write | source-label | not stated | — | — |

## Interface notes

- FBD / function: See FBD Functions.

## Related reference topics

- [Bitwise Inclusive Or (OR)](bitwise-inclusive-or-or-e41fe9fd.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14808.htm` — SHA-256 `7fdee468b7e06cabf4e129b48e0b2cc2321bba050f0dd5d957e5c36165842595`
  - Instruction Set → Move/Logical Instructions → Boolean OR (BOR)
- `346306.htm` — SHA-256 `8f579b036aaf3564f93e5bb9d2032a50ce84f78e82801087957ae42554c026bd`
  - Instruction Set → Move/Logical Instructions → Boolean OR (BOR)
