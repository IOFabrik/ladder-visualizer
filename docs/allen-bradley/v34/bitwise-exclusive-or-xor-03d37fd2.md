# Bitwise Exclusive Or (XOR)

Logix Designer v34 · instruction

The XOR instruction performs a bitwise XOR operation using the bits in Source A and Source B and places the result in Dest.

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

Language: RLL; form: instruction; instruction: XOR.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Source A | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | immediate tag | Value to XOR with Source B. //Float includes REAL and LREAL data types. Tip: Float inputs are converted to integer which may cause an overflow. |
| Source B | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | immediate tag | Value to XOR with Source A. Tip: Float inputs are converted to integer which may cause an overflow. |
| Dest | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | tag | Tag to store result of the instruction. Tip: If the destination type is Float, the resultant value will be converted to Float. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source A | unknown | unknown | unknown | not stated | — | — |
| Source B | unknown | unknown | unknown | not stated | — | — |
| Dest | output | write | derived | not stated | — | — |

<a id="table-6"></a>

### Function Block — operands (table-6)

Language: FBD; form: unspecified; instruction: XOR.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| XOR | FBD_LOGICAL | tag | XOR structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| XOR | unknown | unknown | unknown | not stated | — | — |

<a id="table-7"></a>

### FBD_LOGICAL Structure — members (table-7)

Language: FBD; form: unspecified; instruction: XOR; structure: FBD_LOGICAL.

| Input Members | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| SourceA | DINT | Value to XOR with SourceB. |
| SourceB | DINT | Value to XOR with SourceA. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| SourceA | input | read | source-label | not stated | — | — |
| SourceB | input | read | source-label | not stated | — | — |

<a id="table-8"></a>

### FBD_LOGICAL Structure — members (table-8)

Language: FBD; form: unspecified; instruction: XOR; structure: FBD_LOGICAL.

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

Language: FBD; form: function; instruction: XOR.

| Input Operands (Left Pins) | CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers Data Type | Description |
| --- | --- | --- |
| SourceA (top) | SINT USINT INT UINT DINT UDINT LINT ULINT REAL LREAL | Value to OR with Source B. |
| SourceB (bottom) | SINT USINT INT UINT DINT UDINT LINT ULINT REAL LREAL | Value to OR with Source A. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SourceA (top) | input | read | source-label | not stated | — | — |
| SourceB (bottom) | input | read | source-label | not stated | — | — |

<a id="table-10"></a>

### FBD Function — operands (table-10)

Language: FBD; form: function; instruction: XOR.

| Output Operand (Right Pin) | Output Operand (Right Pin) | CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers Data Type | Description |
| --- | --- | --- | --- |
| Dest | DINT UDINT LINT ULINT | DINT UDINT LINT ULINT | Result of the function. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Dest | output | write | source-label | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14683.htm` — SHA-256 `ca8124d92f69dae50ecf58c1829e515c5d0ebd225e47a9c98a01609c514f63be`
  - Instruction Set → Move/Logical Instructions → Bitwise Exclusive Or (XOR)
- `19219.htm` — SHA-256 `736593fe545ccd5e979f698de76d6b4cca803b8c951d551b8e8cc497a6b9fa6c`
  - Instruction Set → Move/Logical Instructions → Bitwise Exclusive Or (XOR)
- `378653.htm` — SHA-256 `bc5570616797db7610779f4b1d59504adcaa8b45d62cfe26c60e8e089082807e`
  - Instruction Set → Move/Logical Instructions → Bitwise Exclusive Or (XOR)
