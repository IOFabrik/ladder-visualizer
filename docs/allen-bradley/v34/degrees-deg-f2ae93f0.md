# Degrees (DEG)

Logix Designer v34 · instruction

When enabled, the DEG instruction converts the Source (in radians) to degrees and stores the result in the Destination.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers. Controller differences are noted where applicable.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram; Function Block; FBD Function; FBD Block |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-4 |  |
| FBD | block | table-5 | table-8, table-9 |
| FBD | function | table-6, table-7 | table-8, table-9 |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-4"></a>

### Ladder Diagram — operands (table-4)

Language: RLL; form: instruction; instruction: DEG.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Source | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | Immediate tag | Value to convert to degrees |
| Destination | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | tag | Tag to store the result |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | input | read | derived | not stated | — | — |
| Destination | output | write | derived | not stated | — | — |

<a id="table-5"></a>

### FBD Block — operands (table-5)

Language: FBD; form: block; instruction: DEG.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| DEG | FBD_MATH_ADVANCED | tag | DEG structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| DEG | unknown | unknown | unknown | not stated | — | — |

<a id="table-6"></a>

### FBD Function — operands (table-6)

Language: FBD; form: function; instruction: DEG.

| Input Operands (Left Pins) | Input Operands (Left Pins) | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Description |
| --- | --- | --- | --- |
| Source | Source | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | Value to convert to degrees |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | input | read | source-label | not stated | — | — |

<a id="table-7"></a>

### FBD Function — operands (table-7)

Language: FBD; form: function; instruction: DEG.

| Output Operand (Right Pin) | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Description |
| --- | --- | --- |
| Dest | REAL LREAL | Result of the function |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Dest | output | write | source-label | not stated | — | — |

<a id="table-8"></a>

### FBD_MATH_ADVANCED Structure — members (table-8)

Language: FBD; form: function; instruction: DEG; structure: FBD_MATH_ADVANCED.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is True. |
| Source | REAL | Input to the conversion instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is True. | — |
| Source | input | read | source-label | not stated | — | — |

<a id="table-9"></a>

### FBD_MATH_ADVANCED Structure — members (table-9)

Language: FBD; form: function; instruction: DEG; structure: FBD_MATH_ADVANCED.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if the instruction executed without fault when it was enabled. |
| Dest | REAL | Result of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Dest | output | write | source-label | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- FBD / function: See FBD Functions.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14663.htm` — SHA-256 `1cb422ec75e247244cc75a66c9aece9aa373e6afe463133f89f4d4ddda3f33a4`
  - Instruction Set → Math Conversion Instructions → Degrees (DEG)
- `19262.htm` — SHA-256 `b34b1f23c132cd515bf13d8846f32dbb17c67573e8201614f51702e7afce0a93`
  - Instruction Set → Math Conversion Instructions → Degrees (DEG)
- `19263.htm` — SHA-256 `b34b1f23c132cd515bf13d8846f32dbb17c67573e8201614f51702e7afce0a93`
  - Instruction Set → Math Conversion Instructions → Degrees (DEG)
- `378626.htm` — SHA-256 `21a9d8a3f4135fbaad18be04d371e07f77737b7b148cafbfa831250b211b26d6`
  - Instruction Set → Math Conversion Instructions → Degrees (DEG)
