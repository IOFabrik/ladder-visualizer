# Absolute Value (ABS)

Logix Designer v34 · instruction

When enabled, the ABS instruction and operator take the absolute value of Source.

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

Language: RLL; form: instruction; instruction: ABS.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Source | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | immediate tag | Value of which to take the absolute value. |
| Dest | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | tag | Tag to store result of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | unknown | unknown | unknown | not stated | — | — |
| Dest | output | write | derived | not stated | — | — |

<a id="table-5"></a>

### FBD Block — operands (table-5)

Language: FBD; form: block; instruction: ABS.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| ABS | FBD_MATH_ADVANCED | tag | ABS structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| ABS | unknown | unknown | unknown | not stated | — | — |

<a id="table-6"></a>

### FBD_MATH_ADVANCED Structure — members (table-6)

Language: FBD; form: block; instruction: ABS; structure: FBD_MATH_ADVANCED.

| Input Members | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| Source | REAL | Value of which to take the absolute value. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| Source | input | read | source-label | not stated | — | — |

<a id="table-7"></a>

### FBD_MATH_ADVANCED Structure — members (table-7)

Language: FBD; form: block; instruction: ABS; structure: FBD_MATH_ADVANCED.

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

Language: FBD; form: function; instruction: ABS.

| Input Operand (Left Pin) | Input Operand (Left Pin) | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Description |
| --- | --- | --- | --- |
| Source | Source | SINT USINT INT UINT DINT UDINT LINT ULINT REAL LREAL | Value of which to take the absolute value. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | input | read | source-label | not stated | — | — |

<a id="table-9"></a>

### FBD Function — operands (table-9)

Language: FBD; form: function; instruction: ABS.

| Output Operand (Right Pin) | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Description |
| --- | --- | --- |
| Dest | SINT USINT INT UINT DINT UDINT LINT ULINT REAL LREAL | Result of the function. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Dest | output | write | source-label | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14598.htm` — SHA-256 `8382fe81786b25474345c3d5433e3cfa1d0e2f2f1b63d5dbf77472b09a8e9980`
  - Instruction Set → Compute/Math Instructions → Absolute Value (ABS)
- `19149.htm` — SHA-256 `4f6c487aed2760af5b7a5d2b9815747ad935181c8ca54a38995aa435effc1a94`
  - Instruction Set → Compute/Math Instructions → Absolute Value (ABS)
- `19151.htm` — SHA-256 `4f6c487aed2760af5b7a5d2b9815747ad935181c8ca54a38995aa435effc1a94`
  - Instruction Set → Compute/Math Instructions → Absolute Value (ABS)
- `346249.htm` — SHA-256 `6d13fc3186ae78de548da64934342963593f4de2e71be8407b23c442db957886`
  - Instruction Set → Compute/Math Instructions → Absolute Value (ABS)
