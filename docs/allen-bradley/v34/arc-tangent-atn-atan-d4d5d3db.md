# Arc Tangent (ATN, ATAN)

Logix Designer v34 · instruction

When enabled, the ATN instruction computes the arc tangent of the Source value and stores the result in the Destination (in radians).

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers. Controller differences are noted where applicable.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram; FBD Block; FBD Function; Function Block |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-4 |  |
| FBD | function | table-5, table-8, table-9 | table-6, table-7 |
| ST | instruction |  |  |

This source topic documents `ATN`, `ATAN`. Instruction-specific tables retain their labels.

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-4"></a>

### Ladder Diagram — operands (table-4)

Language: RLL; form: instruction; instruction: shared or unspecified.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Source | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | Immediate tag | Value to convert to arc tangent. |
| Destination | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | tag | Tag to store the result of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | input | read | derived | not stated | — | — |
| Destination | output | write | derived | not stated | — | — |

<a id="table-5"></a>

### Function Block — operands (table-5)

Language: FBD; form: unspecified; instruction: shared or unspecified.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| ATN tag | FBD_MATH_ADVANCED | tag | ATN structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| ATN tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-6"></a>

### FBD_MATH_ADVANCED Structure — members (table-6)

Language: FBD; form: unspecified; instruction: shared or unspecified; structure: FBD_MATH_ADVANCED.

| Input Member | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| Source | REAL | Input to the trigonometric instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| Source | input | read | source-label | not stated | — | — |

<a id="table-7"></a>

### FBD_MATH_ADVANCED Structure — members (table-7)

Language: FBD; form: unspecified; instruction: shared or unspecified; structure: FBD_MATH_ADVANCED.

| Output Member | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if the instruction executed without fault when it was enabled. |
| Dest | REAL | Result of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Dest | output | write | source-label | not stated | — | — |

<a id="table-8"></a>

### FBD Function — operands (table-8)

Language: FBD; form: function; instruction: shared or unspecified.

| Operand | Operand | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Description |
| --- | --- | --- | --- |
| Source | Source | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | Value to convert to arc tangent. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | input | read | derived | not stated | — | — |

<a id="table-9"></a>

### FBD Function — operands (table-9)

Language: FBD; form: function; instruction: shared or unspecified.

| Output Operand (Right Pin) | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Description |
| --- | --- | --- |
| Dest | REAL LREAL | Result of the function. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Dest | output | write | source-label | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- FBD / function: See FBD Functions.
- FBD / function: The ATN operator can be used in various RLL expressions. Similarly, the ATAN function is invoked in Structured Text statements. Both ATN/ATAN return a floating point result containing the arc tangent of the Source. Depending on the context this value may then be type converted if appropriate.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14749.htm` — SHA-256 `5dfc05d5ea151a4410bad677bf4f260306ef2cb67c9fa8a3548f13f3032ce968`
  - Instruction Set → Trigonometric Instructions → Arc Tangent (ATN, ATAN)
- `19157.htm` — SHA-256 `cbc2bc1a8307663951b94aef2155a47515e1bbd4b54cd5d2e2a5b649d3f12e1b`
  - Instruction Set → Trigonometric Instructions → Arc Tangent (ATN, ATAN)
- `19158.htm` — SHA-256 `2294a0bcbb6cd36fab4a319317a9cdb01edbbcb499b59382bf7da61258e2a95d`
  - Instruction Set → Trigonometric Instructions → Arc Tangent (ATN, ATAN)
- `378620.htm` — SHA-256 `320a72c512bf14f487859554a48d8feef500d9df5c12197766e6801d3ad42ab5`
  - Instruction Set → Trigonometric Instructions → Arc Tangent (ATN, ATAN)
