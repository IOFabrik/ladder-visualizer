# Bit Field Distribute (BTD)

Logix Designer v34 · instruction

The BTD instruction copies the specified bits from the Source, shifts the bits to the appropriate position, and writes the bits into the Destination.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: BTD.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Source | SINT INT DINT | immediate tag | Tag that contains the bits to move |
| Source bit | DINT | immediate (0-31) | Number of the bit (lowest bit number) from where to start the move Must be within the valid range for the Source data type |
| Destination | SINT INT DINT | tag | Tag where to move the bits |
| Destination bit | DINT | immediate (0-31) | The number of the bit to which the data should be moved must be within the valid range for the Destination data type. |
| Length | DINT | immediate (1-32) | Number of bits to move |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | unknown | unknown | unknown | not stated | — | — |
| Source bit | unknown | unknown | unknown | not stated | — | — |
| Destination | unknown | unknown | unknown | not stated | — | — |
| Destination bit | unknown | unknown | unknown | not stated | — | — |
| Length | input | read | derived | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction. See Data Conversion.

## Related reference topics

- [Clear (CLR)](clear-clr-18fa01f5.md)
- [Masked Move (MVM)](masked-move-mvm-c43a571c.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14677.htm` — SHA-256 `c1eba496b99436c9bd68b75e742c85b79694aa63711425ed7c455a912d585b52`
  - Instruction Set → Move/Logical Instructions → Bit Field Distribute (BTD)
