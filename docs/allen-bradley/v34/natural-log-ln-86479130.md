# Natural Log (LN)

Logix Designer v34 · instruction

The LN instruction takes the natural log of the Source and stores the result in the Destination.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers. Controller differences are noted where applicable.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram; FBD Block; FBD Function |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-4 |  |
| FBD | block | table-5 | table-6, table-7 |
| FBD | function | table-8, table-9 |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-4"></a>

### Ladder Diagram — operands (table-4)

Language: RLL; form: instruction; instruction: LN.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Source | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | Immediate tag | Find the natural log of this value. |
| Destination | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | tag | Tag to store the result of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | unknown | unknown | unknown | not stated | — | — |
| Destination | output | write | derived | not stated | — | — |

<a id="table-5"></a>

### FBD Block — operands (table-5)

Language: FBD; form: block; instruction: LN.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| LN | FBD_MATH_ADVANCED | tag | LN structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| LN | unknown | unknown | unknown | not stated | — | — |

<a id="table-6"></a>

### FBD_MATH_ADVANCED Structure — members (table-6)

Language: FBD; form: block; instruction: LN; structure: FBD_MATH_ADVANCED.

| Input Members | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| Source | REAL | Value for which the instruction finds the natural log. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| Source | input | read | source-label | not stated | — | — |

<a id="table-7"></a>

### FBD_MATH_ADVANCED Structure — members (table-7)

Language: FBD; form: block; instruction: LN; structure: FBD_MATH_ADVANCED.

| Output Members | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if the instruction executed without fault when it was enabled. |
| Dest | REAL | Result of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Dest | output | write | source-label | not stated | — | — |

<a id="table-8"></a>

### FBD Function — operands (table-8)

Language: FBD; form: function; instruction: LN.

| Input Operands (Left Pin) | Input Operands (Left Pin) | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Description | Description |
| --- | --- | --- | --- | --- |
| Source | Source | SINT USINT INT UINT DINT UDINT LINT ULINT REAL LREAL | Value of which to find the natural log of this value. | Value of which to find the natural log of this value. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | input | read | source-label | not stated | — | — |

<a id="table-9"></a>

### FBD Function — operands (table-9)

Language: FBD; form: function; instruction: LN.

| Output Operand (Right Pin) | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Description |
| --- | --- | --- |
| Dest | REAL LREAL | Result of the function. |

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

- `14479.htm` — SHA-256 `19666863cea64ff2813956f9487cce248cec444cce41c123d333855e1184899b`
  - Instruction Set → Advanced Math Instructions → Natural Log (LN)
- `19412.htm` — SHA-256 `03a400fd65b2b6e35e9c41fed7d02e123ee067ec64e5f70319a09328603d584a`
  - Instruction Set → Advanced Math Instructions → Natural Log (LN)
- `19413.htm` — SHA-256 `03a400fd65b2b6e35e9c41fed7d02e123ee067ec64e5f70319a09328603d584a`
  - Instruction Set → Advanced Math Instructions → Natural Log (LN)
- `378634.htm` — SHA-256 `03a400fd65b2b6e35e9c41fed7d02e123ee067ec64e5f70319a09328603d584a`
  - Instruction Set → Advanced Math Instructions → Natural Log (LN)
