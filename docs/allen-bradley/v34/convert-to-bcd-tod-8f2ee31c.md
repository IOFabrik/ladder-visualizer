# Convert to BCD (TOD)

Logix Designer v34 · instruction

The TOD instruction converts a decimal value (0 Source 99,999,999) to a BCD value and stores the result in the Destination.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers. Controller differences are noted where applicable.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram; FBD Block |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 |  |
| FBD | block | table-3 | table-4, table-5 |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: TOD.

| Operand | CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers Data Type | CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers Data Type | Format | Description |
| --- | --- | --- | --- | --- |
| Source | SINT INT DINT | SINT INT DINT LINT USINT UINT UDINT ULINT | Immediate tag | Value to convert to BCD 0 Source 99,999,999 |
| Destination | SINT INT DINT | SINT INT DINT LINT USINT UINT UDINT ULINT | tag | Tag to store the result |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | input | read | derived | not stated | — | — |
| Destination | output | write | derived | not stated | — | — |

<a id="table-3"></a>

### FBD Block — operands (table-3)

Language: FBD; form: block; instruction: TOD.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| TOD tag | FBD_CONVERT | Structure | TOD structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| TOD tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### FBD_CONVERT Structure — members (table-4)

Language: FBD; form: block; instruction: TOD; structure: FBD_CONVERT.

| Input Member | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If cleared, the instruction does not execute and outputs are not updated. Default is set. |
| Source | DINT | Input to the conversion instruction. Valid = any integer |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| Source | input | read | source-label | not stated | — | Valid = any integer |

<a id="table-5"></a>

### FBD_CONVERT Structure — members (table-5)

Language: FBD; form: block; instruction: TOD; structure: FBD_CONVERT.

| Output Member | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Enable output. |
| Dest | DINT | Result of the conversion instruction. Math status flags are set for this output. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Dest | output | write | source-label | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14674.htm` — SHA-256 `ecd9fbbf734e93d3929213f194be7f2d6eae9af4e236db7e20a5be6adb741c33`
  - Instruction Set → Math Conversion Instructions → Convert to BCD (TOD)
- `19233.htm` — SHA-256 `a2ab71a91d44735a1155ff61a6f799c12efefc034afcb423a335222bf7b31c96`
  - Instruction Set → Math Conversion Instructions → Convert to BCD (TOD)
