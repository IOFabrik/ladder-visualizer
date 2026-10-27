# File Average (AVE)

Logix Designer v38 · instruction

The AVE instruction calculates the mean of a set of values.


## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: AVE.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Array Tag | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | tag | Find the average of the values in this array specify the first element of the group of elements to average Do not use CONTROL.POS in the subscript |
| Dimension to vary | DINT | DINT | immediate (0, 1, 2) | Which dimension to use the order of the dimensions is: array[0,1,2] |
| Destination | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | tag | Result of the operation |
| Control | CONTROL | CONTROL | tag | Control structure for the operation |
| Length | DINT | DINT | immediate | Number of elements of the array to average |
| Position | DINT | DINT | immediate | Offset into the specified array which identifies the current element that the instruction is accessing. initial value is typically 0 |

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
- RLL / instruction: Length and Position (corresponding to .LEN and .POS in the control tag) are pseudo-operands. For details, see Pseudo-operand initialization.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/arrayfilemisc/file-average-ave.html` — SHA-256 `79d0a328c071d149ab4531ca15b7c06cb4d9d91f0edf6cba3690c7ecd7cad8c0`
  - Instruction Set → arrayfilemisc → File Average (AVE)
