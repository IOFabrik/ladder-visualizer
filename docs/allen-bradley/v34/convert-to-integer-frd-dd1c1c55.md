# Convert to Integer (FRD)

Logix Designer v34 · instruction

The FRD instruction converts a BCD value (Source) to a decimal value and stores the result in the Destination.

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

Language: RLL; form: instruction; instruction: FRD.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Source | SINT INT DINT | SINT INT DINT LINT USINT UINT UDINT ULINT | Immediate tag | value to convert to decimal |
| Destination | SINT INT DINT | SINT INT DINT LINT USINT UINT UDINT ULINT | tag | tag to store the result |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | input | read | derived | not stated | — | — |
| Destination | output | write | derived | not stated | — | — |

<a id="table-3"></a>

### FBD Block — operands (table-3)

Language: FBD; form: block; instruction: FRD.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| FRD tag | FBD_CONVERT | Structure | FRD structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| FRD tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### FBD_CONVERT Structure — members (table-4)

Language: FBD; form: block; instruction: FRD; structure: FBD_CONVERT.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If cleared, the instruction does not execute and outputs are not updated. Default is set. |
| Source | DINT | Input to the conversion instruction. Valid = any integer |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| Source | input | read | source-label | not stated | — | Valid = any integer |

<a id="table-5"></a>

### FBD_CONVERT Structure — members (table-5)

Language: FBD; form: block; instruction: FRD; structure: FBD_CONVERT.

| Output Parameters | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Enable output. |
| Dest | DINT | Result of the conversion instruction. |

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

- `14675.htm` — SHA-256 `4a5cc9c1f9d9dcbfe70a6977a09a474e5ae2234af34dd604b31f362519e10dd6`
  - Instruction Set → Math Conversion Instructions → Convert to Integer (FRD)
- `19240.htm` — SHA-256 `f3a14e0150bf15649010a1c9459b204aedf01cf014db6bb959d9c9d96a543178`
  - Instruction Set → Math Conversion Instructions → Convert to Integer (FRD)
