# File Average (AVE)

Logix Designer v34 · instruction

The AVE instruction calculates the mean of a set of values.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers. Controller differences are noted where applicable.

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

Language: RLL; form: instruction; instruction: AVE.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Array Tag | SINT INT DINT REAL | tag | Find the average of the values in this array specify the first element of the group of elements to average Do not use CONTROL.POS in the subscript |
| Dimension to vary | DINT | immediate (0, 1, 2) | Which dimension to use the order of the dimensions is: array[0,1,2] |
| Destination | SINT INT DINT REAL | tag | Result of the operation |
| Control | CONTROL | tag | Control structure for the operation |
| Length | DINT | immediate | Number of elements of the array to average |
| Position | DINT | immediate | Offset into the specified array which identifies the current element that the instruction is accessing. initial value is typically 0 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Array Tag | unknown | unknown | unknown | not stated | — | — |
| Dimension to vary | unknown | unknown | unknown | not stated | — | — |
| Destination | output | write | derived | not stated | — | — |
| Control | unknown | unknown | unknown | not stated | — | — |
| Length | unknown | unknown | unknown | not stated | — | — |
| Position | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction. See Data Conversion.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14507.htm` — SHA-256 `1995d67d671e04a42cd78a6a6634618b542c3d1edde2958e4286e4944c6f1475`
  - Instruction Set → Array (File)/Misc Instructions → File Average (AVE)
