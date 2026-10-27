# Bitwise Not (NOT)

Logix Designer v34 · instruction

The NOT instruction performs a bitwise inversion of the Source and places the result in Dest.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers. Controller differences are noted where applicable.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram; Function Block; FBD Function |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-4 |  |
| FBD | function | table-6, table-9, table-10 | table-7, table-8 |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-4"></a>

### Ladder Diagram — operands (table-4)

Language: RLL; form: instruction; instruction: NOT.

| Operand | CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers Data Type | CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers Data Type | Format | Description |
| --- | --- | --- | --- | --- |
| Source | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | immediate tag | Value to NOT //FLOAT includes REAL and LREAL data types. Tip: Floating point inputs are converted to integer which may cause an overflow. |
| Dest | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | tag | Tag to store result of the instruction. Tip: If the destination type is FLOAT, the resultant value will be converted to floating point. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | unknown | unknown | unknown | not stated | — | — |
| Dest | output | write | derived | not stated | — | — |

<a id="table-6"></a>

### Function Block — operands (table-6)

Language: FBD; form: unspecified; instruction: NOT.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| NOT | FBD_CONVERT | tag | NOT structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| NOT | unknown | unknown | unknown | not stated | — | — |

<a id="table-7"></a>

### FBD_CONVERT Structure — members (table-7)

Language: FBD; form: unspecified; instruction: NOT; structure: FBD_CONVERT.

| Input Members | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| Source | DINT | Value to NOT. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| Source | input | read | source-label | not stated | — | — |

<a id="table-8"></a>

### FBD_CONVERT Structure — members (table-8)

Language: FBD; form: unspecified; instruction: NOT; structure: FBD_CONVERT.

| Output Members | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if the instruction executed without fault when it was enabled. |
| Dest | DINT | Result of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Dest | output | write | source-label | not stated | — | — |

<a id="table-9"></a>

### FBD Function — operands (table-9)

Language: FBD; form: function; instruction: NOT.

| Input Operands (Left Pins) | Input Operands (Left Pins) | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Description | Description |
| --- | --- | --- | --- | --- |
| Source (top) | Source (top) | SINT USINT INT UINT DINT UDINT LINT ULINT REAL LREAL | Value to NOT. | Value to NOT. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source (top) | input | read | source-label | not stated | — | — |

<a id="table-10"></a>

### FBD Function — operands (table-10)

Language: FBD; form: function; instruction: NOT.

| Output Operand (Right Pin) | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Description |
| --- | --- | --- |
| Dest | DINT UDINT LINT ULINT | Result of the function. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Dest | output | write | source-label | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- FBD / function: See FBD Functions.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14669.htm` — SHA-256 `2bf8d43196219897964aedc383775e87e81471a133cd80c3f83171a4d4b1061c`
  - Instruction Set → Move/Logical Instructions → Bitwise Not (NOT)
- `19220.htm` — SHA-256 `f49b7151ace6e6ae85353b6847bafb9089161685145ea37873ef60dfc37a7138`
  - Instruction Set → Move/Logical Instructions → Bitwise Not (NOT)
- `378639.htm` — SHA-256 `4d0851605ee14e3f13434ba5332601b92fb338cfab2acb1f153373171fc0d96b`
  - Instruction Set → Move/Logical Instructions → Bitwise Not (NOT)
