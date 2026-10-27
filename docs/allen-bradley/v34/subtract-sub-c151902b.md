# Subtract (SUB)

Logix Designer v34 · instruction

When enabled, the SUB instruction and the operator '-' subtracts Source B from Source A.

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
| FBD | block | table-6 | table-7, table-8 |
| FBD | function | table-9, table-10 |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-4"></a>

### Ladder Diagram — operands (table-4)

Language: RLL; form: instruction; instruction: SUB.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Source A | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL LTIME TIME TIME32 LDT DT | immediate tag | Value from which to subtract Source B. |
| Source B | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL LTIME TIME TIME32 LDT DT | immediate tag | Value to subtract from Source A. |
| Dest | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL LTIME TIME TIME32 LDT DT | tag | Tag to store result of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source A | unknown | unknown | unknown | not stated | — | — |
| Source B | input | read | derived | not stated | — | — |
| Dest | output | write | derived | not stated | — | — |

<a id="table-6"></a>

### FBD Block — operands (table-6)

Language: FBD; form: block; instruction: SUB.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| SUB | FBD_MATH | tag | SUB structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SUB | unknown | unknown | unknown | not stated | — | — |

<a id="table-7"></a>

### FBD_MATH Structure — members (table-7)

Language: FBD; form: block; instruction: SUB; structure: FBD_MATH.

| Input Members | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| SourceA | REAL | Value from which to subtract SourceB. |
| SourceB | REAL | Value to subtract from SourceA. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| SourceA | input | read | source-label | not stated | — | — |
| SourceB | input | read | source-label | not stated | — | — |

<a id="table-8"></a>

### FBD_MATH Structure — members (table-8)

Language: FBD; form: block; instruction: SUB; structure: FBD_MATH.

| Output Members | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if the instruction executed without fault when it was enabled. |
| Dest | REAL | Result of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Dest | output | write | source-label | not stated | — | — |

<a id="table-9"></a>

### FBD Function — operands (table-9)

Language: FBD; form: function; instruction: SUB.

| Input Operands (Left Pins) | Input Operands (Left Pins) | CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers Data Type | Description | Description |
| --- | --- | --- | --- | --- |
| SourceA (top) | SourceA (top) | SINT USINT INT UINT DINT UDINT LINT ULINT REAL LREAL | Value from which to subtract SourceB. | Value from which to subtract SourceB. |
| SourceB (bottom) | SourceB (bottom) | SINT USINT INT UINT DINT UDINT LINT ULINT REAL LREAL | Value to subtract from SourceA. | Value to subtract from SourceA. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SourceA (top) | input | read | source-label | not stated | — | — |
| SourceB (bottom) | input | read | source-label | not stated | — | — |

<a id="table-10"></a>

### FBD Function — operands (table-10)

Language: FBD; form: function; instruction: SUB.

| Output Operand (Right Pin) | CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers Data Type | Description |
| --- | --- | --- |
| Dest | DINT UDINT LINT ULINT REAL LREAL | Result of the function. |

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

- `14616.htm` — SHA-256 `ce0796491ea0439a8cf20e0054a18556dc9550065b1b320739978a88ecdb9eda`
  - Instruction Set → Compute/Math Instructions → Subtract (SUB)
- `344118.htm` — SHA-256 `1b5fb702dab32bd74812c494f5a208eba767c1f4760d6d246ee5ca36d0ac4b62`
  - Instruction Set → Compute/Math Instructions → Subtract (SUB)
- `78641.htm` — SHA-256 `1b5fb702dab32bd74812c494f5a208eba767c1f4760d6d246ee5ca36d0ac4b62`
  - Instruction Set → Compute/Math Instructions → Subtract (SUB)
