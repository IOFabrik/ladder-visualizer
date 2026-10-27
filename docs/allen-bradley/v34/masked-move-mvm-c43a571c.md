# Masked Move (MVM)

Logix Designer v34 · instruction

The MVM instruction copies the Source to a Destination and allows portions of the data to be masked.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers. Controller differences are noted where applicable.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-3 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-3"></a>

### Ladder Diagram — operands (table-3)

Language: RLL; form: instruction; instruction: MVM.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Source | SINT INT DINT | immediate tag | Value to move |
| Mask | SINT INT DINT | immediate tag | Which bits to block or pass |
| Dest | SINT INT DINT | tag | Tag to store the result |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | input | read | derived | not stated | — | — |
| Mask | unknown | unknown | unknown | not stated | — | — |
| Dest | output | write | derived | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction. See Data Conversions.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14691.htm` — SHA-256 `97c043c4230a179d3e278702108ed62d04f3f20ef6b57b4975695c0c4f31eb2f`
  - Instruction Set → Move/Logical Instructions → Masked Move (MVM)
