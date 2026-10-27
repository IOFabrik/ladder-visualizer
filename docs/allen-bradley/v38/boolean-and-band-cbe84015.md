# Boolean AND (BAND)

Logix Designer v38 · instruction

The BAND instruction logically ANDs up to eight Boolean inputs.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers. Controller differences are noted where applicable.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available in ladder diagram. |
| FBD | documented | Function Block Diagram; FBD Block; FBD Function |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction |  |  |
| FBD | block | table-1 | table-2, table-3 |
| FBD | function | table-4, table-5 |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### FBD Block — operands (table-1)

Language: FBD; form: block; instruction: BAND.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| BAND tag | FBD_BOOLEAN_AND | structure | BAND structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| BAND tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### FBD_BOOLEAN_AND Structure — members (table-2)

Language: FBD; form: block; instruction: BAND; structure: FBD_BOOLEAN_AND.

| Input Members | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If cleared, the instruction does not execute and outputs are not updated. Default is set. |
| In1 | BOOL | First Boolean input. Set to 1 on first download. |
| In2 | BOOL | Second Boolean input. Set to 1 on first download. |
| In3 | BOOL | Third Boolean input. Set to 1 on first download. |
| In4 | BOOL | Forth Boolean input. Set to 1 on first download. |
| In5 | BOOL | Fifth Boolean input. Set to 1 on first download. |
| In6 | BOOL | Sixth Boolean input. Set to 1 on first download. |
| In7 | BOOL | Seventh Boolean input. Set to 1 on first download. |
| In8 | BOOL | Eighth Boolean input. Set to 1 on first download. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| In1 | input | read | source-label | not stated | — | — |
| In2 | input | read | source-label | not stated | — | — |
| In3 | input | read | source-label | not stated | — | — |
| In4 | input | read | source-label | not stated | — | — |
| In5 | input | read | source-label | not stated | — | — |
| In6 | input | read | source-label | not stated | — | — |
| In7 | input | read | source-label | not stated | — | — |
| In8 | input | read | source-label | not stated | — | — |

<a id="table-3"></a>

### FBD_BOOLEAN_AND Structure — members (table-3)

Language: FBD; form: block; instruction: BAND; structure: FBD_BOOLEAN_AND.

| Output Members | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. |
| Out | BOOL | The output of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Out | output | write | source-label | not stated | — | — |

<a id="table-4"></a>

### FBD Function — operands (table-4)

Language: FBD; form: function; instruction: BAND.

| Input Operands (Left Pins) | Data Type | Description |
| --- | --- | --- |
| In1 | BOOL | First Boolean input |
| In2 | BOOL | Second Boolean input |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| In1 | input | read | source-label | not stated | — | — |
| In2 | input | read | source-label | not stated | — | — |

<a id="table-5"></a>

### FBD Function — operands (table-5)

Language: FBD; form: function; instruction: BAND.

| Output Operand (Right Pin) | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers | Description |
| --- | --- | --- |
| Out | BOOL | The output of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Out | output | write | source-label | not stated | — | — |

## Interface notes

- FBD / function: See FBD Functions.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/move-logical/boolean-and--band-.html` — SHA-256 `bd60b550d2c88ef7ac8edab0a4851a936a37fe0187ad44037689a159ed4502db`
  - Instruction Set → move-logical → Boolean AND (BAND)
