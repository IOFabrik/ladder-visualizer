# Bitwise Inclusive Or (OR)

Logix Designer v38 · instruction

The OR instruction performs a bitwise OR operation using the bits in Source A and Source B and places the result in Dest.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers. Controller differences are noted where applicable.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram; FBD Block; FBD Function; Function Block |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | function | table-2, table-5, table-6 | table-3, table-4 |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: OR.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Source A | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | immediate tag | Value to OR with Source B. //Float includes REAL and LREAL data types. Tip: Float inputs are converted to integer which may cause an overflow. |
| Source B | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | immediate tag | Value to OR with Source A. Tip: Float inputs are converted to integer which may cause an overflow. |
| Dest | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | tag | Tag to store result of the instruction. Tip: If the destination type is Float, the resultant value will be converted to Float. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source A | unknown | unknown | unknown | not stated | — | — |
| Source B | unknown | unknown | unknown | not stated | — | — |
| Dest | output | write | derived | not stated | — | — |

<a id="table-2"></a>

### Function Block — operands (table-2)

Language: FBD; form: unspecified; instruction: OR.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| OR | FBD_LOGICAL | tag | OR structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| OR | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### FBD_LOGICAL Structure — members (table-3)

Language: FBD; form: unspecified; instruction: OR; structure: FBD_LOGICAL.

| Input Members | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| SourceA | DINT | Value to OR with SourceB. |
| SourceB | DINT | Value to OR with SourceA. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| SourceA | input | read | source-label | not stated | — | — |
| SourceB | input | read | source-label | not stated | — | — |

<a id="table-4"></a>

### FBD_LOGICAL Structure — members (table-4)

Language: FBD; form: unspecified; instruction: OR; structure: FBD_LOGICAL.

| Output Members | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if the instruction executed successfully when it was enabled. |
| Dest | DINT | Result of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Dest | output | write | source-label | not stated | — | — |

<a id="table-5"></a>

### FBD Function — operands (table-5)

Language: FBD; form: function; instruction: OR.

| Input Operands (Left Pins) | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers | Description |
| --- | --- | --- |
| SourceA (top) | SINT USINT INT UINT DINT UDINT LINT ULINT REAL LREAL | Value to OR with Source B. |
| SourceB (bottom) | SINT USINT INT UINT DINT UDINT LINT ULINT REAL LREAL | Value to OR with Source A. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SourceA (top) | input | read | source-label | not stated | — | — |
| SourceB (bottom) | input | read | source-label | not stated | — | — |

<a id="table-6"></a>

### FBD Function — operands (table-6)

Language: FBD; form: function; instruction: OR.

| Output Operand (Right Pin) | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers | Description |
| --- | --- | --- |
| Dest | DINT UDINT LINT ULINT | Result of the function. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Dest | output | write | source-label | not stated | — | — |

## Interface notes

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Except when specified, structure operands are shared by multiple instructions.
- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- FBD / function: See FBD Functions.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/move-logical/bitwise-inclusive-or--or-.html` — SHA-256 `3c270e1587c189f0e86cdf3274e4e36e0494ab8c4bc2ca066cc58f208789fe28`
  - Instruction Set → move-logical → Bitwise Inclusive Or (OR)
