# File Sort (SRT)

Logix Designer v34 · instruction

The SRT instruction sorts a set of values in one dimension (Dim to vary) of the array into ascending order.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers. Controller differences are noted where applicable.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 | table-3 |
| FBD | unspecified |  |  |
| ST | instruction | table-2 | table-3 |

## Source syntax

**ST**

```text
SRT(Array,Dimtovary,Control);
```

| SRT argument | Position | Matching source fields |
| --- | --- | --- |
| Array | 1 | table-1 row 1; table-2 row 1 |
| Dimtovary | 2 | No documented matching type/role |
| Control | 3 | table-1 row 3; table-2 row 3 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: SRT.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Array | SINT INT DINT REAL | Array tag | array to sort specify the first element of the group of elements to sort |
| Dimension to vary | DINT | Immediate (0, 1, 2) | which dimension to use the order of the dimensions is: array[0,1,2] |
| Control | CONTROL | Tag | control structure for the operation |
| Length | DINT | Immediate | number of elements of the array to sort |
| Position | DINT | Immediate | current element in the array initial value is typically 0 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Array | unknown | unknown | unknown | not stated | — | — |
| Dimension to vary | unknown | unknown | unknown | not stated | — | — |
| Control | unknown | unknown | unknown | not stated | — | — |
| Length | unknown | unknown | unknown | not stated | — | — |
| Position | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Structured Text — operands (table-2)

Language: ST; form: instruction; instruction: SRT.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Array | SINT INT DINT REAL | Array tag | array to sort specify the first element of the group of elements to sort |
| Dimension to vary | DINT | Immediate (0, 1, 2) | which dimension to use the order of the dimensions is: array[0,1,2] |
| Control | CONTROL | Tag | control structure for the operation |
| Length | DINT | Immediate | Number of elements of the array to sort. The specified Length and Position values are accessed from the .LEN and .POS members of the CONTROL structure. |
| Position | DINT | Immediate | current element in the array initial value is typically 0 The specified Length and Position values are accessed from the .LEN and .POS members of the CONTROL structure. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Array | unknown | unknown | unknown | not stated | — | — |
| Dimension to vary | unknown | unknown | unknown | not stated | — | — |
| Control | unknown | unknown | unknown | not stated | — | — |
| Length | unknown | unknown | unknown | not stated | — | — |
| Position | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### CONTROL Structure — members (table-3)

Language: ST; form: instruction; instruction: SRT; structure: CONTROL.

| Mnemonic | Data Type | Description |
| --- | --- | --- |
| .EN | BOOL | The enable bit indicates the SRT instruction is enabled. |
| .DN | BOOL | The done bit is set when the instruction has operated on the last element in the Array. |
| .ER | BOOL | The error bit is set when either .LEN &lt; 0 or .POS &lt; 0. Either of these conditions also generates a major fault. When .ER bit is set, the instruction does not execute. |
| .LEN | DINT | The length word specifies the number of elements in the array on which the instruction operates. |
| .POS | DINT | The position word identifies the current element that the instruction is accessing. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN | unknown | unknown | unknown | not stated | — | — |
| .DN | unknown | unknown | unknown | not stated | — | — |
| .ER | unknown | unknown | unknown | not stated | — | — |
| .LEN | unknown | unknown | unknown | not stated | — | — |
| .POS | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [File Average (AVE)](file-average-ave-d6711274.md)
- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14502.htm` — SHA-256 `ff8ab16c2fdc33ec676932cdfb6b1cfdb3460c0d11f6c8ae4ede5bcdb562b140`
  - Instruction Set → Array (File)/Misc Instructions → File Sort (SRT)
- `78637.htm` — SHA-256 `4225b0bd27d42378310016323d1d82b8edbde39a4018e914a4c85fd2e88f8487`
  - Instruction Set → Array (File)/Misc Instructions → File Sort (SRT)
