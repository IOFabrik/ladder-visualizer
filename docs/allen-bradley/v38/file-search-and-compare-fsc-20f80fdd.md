# File Search and Compare (FSC)

Logix Designer v38 · instruction

The FSC instruction compares values in an array, element by element.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers. Controller differences are noted where applicable.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 | table-2 |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: FSC.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Control | CONTROL | CONTROL | Tag | Control structure for the operation |
| Length | DINT | DINT | Immediate | This represents the CONTROL structure .LEN |
| Position | DINT | DINT | Immediate | This represents the CONTROL structure .POS |
| Mode | DINT | DINT | Immediate | Shows how to distribute the operation. Select INC, ALL, or enter number in the range of 1 to 2147483647 |
| Expression | SINT INT DINT REAL STRING | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL String type | Immediate Tag | An expression consisting of tags and/or immediate values separated by operators |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Control | unknown | unknown | unknown | not stated | — | — |
| Length | unknown | unknown | unknown | not stated | — | — |
| Position | unknown | unknown | unknown | not stated | — | — |
| Mode | unknown | unknown | unknown | not stated | — | — |
| Expression | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### CONTROL Structure — members (table-2)

Language: RLL; form: instruction; instruction: FSC; structure: CONTROL.

| Mnemonic | Data Type | Description |
| --- | --- | --- |
| .EN | BOOL | The enable bit indicates the FSC instruction is enabled. |
| .DN | BOOL | The done bit is set when the instruction has operated on the last element (.POS = .LEN). |
| .ER | BOOL | The error bit is not modified. |
| .IN | BOOL | The inhibit bit indicates the FSC instruction detected a true comparison. You must clear this bit to continue the search operation. |
| .FD | BOOL | The found bit indicates the FSC instruction detected a true comparison. |
| .LEN | DINT | The length specifies the number of elements in the array on which the instruction operates. |
| .POS | DINT | The position contains the position of the current element that the instruction is accessing. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN | unknown | unknown | unknown | not stated | — | — |
| .DN | unknown | unknown | unknown | not stated | — | — |
| .ER | unknown | unknown | unknown | not stated | — | — |
| .IN | unknown | unknown | unknown | not stated | — | — |
| .FD | unknown | unknown | unknown | not stated | — | — |
| .LEN | unknown | unknown | unknown | not stated | — | — |
| .POS | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Except when specified, structure operands are shared by multiple instructions.
- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data conversions.
- RLL / instruction: Length and Position (corresponding to .LEN and .POS in the control tag) are pseudo-operands. For details, see Pseudo-operand initialization.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/arrayfilemisc/file-search-and-compare-fsc.html` — SHA-256 `492e8736293788b8a88d85939e60ebfa86f877ca55876e64c638f865c4830912`
  - Instruction Set → arrayfilemisc → File Search and Compare (FSC)
