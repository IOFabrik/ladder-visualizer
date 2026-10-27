# File Standard Deviation (STD)

Logix Designer v38 · instruction

The STD instruction calculates the standard deviation of a set of values in one dimension of the Array and stores the result in the Destination.


## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 | table-3 |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: STD.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Array | SINT INT DINT REAL | array tag | Find the standard deviation of the values in this array specify the first element of the group of elements to use in calculating the standard deviation |
| Dimension to vary | DINT | immediate (0, 1, 2) | which dimension to use the order of the dimensions is: array[0,1,2] |
| Destination | REAL | tag | result of the operation |
| Control | CONTROL | tag | Control structure for the operation |
| Length | DINT | immediate | number of elements of the array to use in calculating the standard deviation |
| Position | DINT | immediate | Offset into the specified array which identifies the current element that the instruction is accessing. initial value is typically 0 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Array | unknown | unknown | unknown | not stated | — | — |
| Dimension to vary | unknown | unknown | unknown | not stated | — | — |
| Destination | output | write | derived | not stated | — | — |
| Control | unknown | unknown | unknown | not stated | — | — |
| Length | unknown | unknown | unknown | not stated | — | — |
| Position | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### CONTROL Structure — members (table-3)

Language: RLL; form: instruction; instruction: STD; structure: CONTROL.

| Mnemonic | Data Type | Description |
| --- | --- | --- |
| .EN | BOOL | The enable bit indicates the STD instruction is enabled. |
| .DN | BOOL | The done bit is set when the instruction has operated on the last element in the Array. |
| .ER | BOOL | The error bit is set when the instruction generates an overflow. The instruction stops executing until the program clears the .ER bit. The .POS value stores the position of the element that caused the overflow. |
| .LEN | DINT | The length word specifies the number of elements in the array on which the instruction operates. |
| .POS | DINT | The position word is an offset into the specified array which identifies the current element that the instruction is accessing. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN | unknown | unknown | unknown | not stated | — | — |
| .DN | unknown | unknown | unknown | not stated | — | — |
| .ER | unknown | unknown | unknown | not stated | — | — |
| .LEN | unknown | unknown | unknown | not stated | — | — |
| .POS | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction. See Data Conversion.
- RLL / instruction: Length and Position (corresponding to .LEN and .POS in the control tag) are pseudo-operands. For details, see Pseudo-operand initialization.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/arrayfilemisc/file-standard-deviation-std.html` — SHA-256 `d6a3d788dc980dced1d07550ca0814f9b1f9b8b52be858b4e2c582806fb64d45`
  - Instruction Set → arrayfilemisc → File Standard Deviation (STD)
