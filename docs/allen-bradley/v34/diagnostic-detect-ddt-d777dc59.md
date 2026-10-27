# Diagnostic Detect (DDT)

Logix Designer v34 · instruction

The DDT instruction compares bits in a Source array with bits in a Reference array to find mismatch bit.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 | table-3, table-4 |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: DDT.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Source | DINT | array tag | Array to compare to the reference do not use CONTROL.POS in the subscript |
| Reference | DINT | array tag | Array to compare to the source do not use CONTROL.POS in the subscript |
| Result | DINT | array tag | Array to store the results do not use CONTROL.POS in the subscript |
| Cmp. Control | CONTROL | structure | Control structure for the compare |
| Length | DINT | immediate | Number of bits to compare |
| Position | DINT | immediate | Current position in the source initial value typically 0 |
| Result control | CONTROL | structure | Control structure for the results |
| Length | DINT | immediate | Number of storage locations in the result |
| Position | DINT | immediate | Current position in the result initial value typically 0 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | unknown | unknown | unknown | not stated | — | — |
| Reference | unknown | unknown | unknown | not stated | — | — |
| Result | unknown | unknown | unknown | not stated | — | — |
| Cmp. Control | unknown | unknown | unknown | not stated | — | — |
| Length | unknown | unknown | unknown | not stated | — | — |
| Position | unknown | unknown | unknown | not stated | — | — |
| Result control | unknown | unknown | unknown | not stated | — | — |
| Length | unknown | unknown | unknown | not stated | — | — |
| Position | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### COMPARE Structure — members (table-3)

Language: RLL; form: instruction; instruction: DDT; structure: COMPARE.

| Mnemonic | Data Type | Description |
| --- | --- | --- |
| .EN | BOOL | The enable bit indicates the DDT instruction is enabled. |
| .DN | BOOL | The done bit is set when the DDT instruction compares the last bit in the Source and Reference arrays. |
| .FD | BOOL | The found bit is set each time the DDT instruction records a mismatch (one-at-a-time operation) or after recording all mismatches (all-per-scan operation). |
| .IN | BOOL | The inhibit bit indicates the DDT search mode. 0 = all mode 1 = one mismatch at a time mode |
| .ER | BOOL | The error bit is either POS or LEN are invalid. |
| .LEN | DINT | The length value identifies the number of bits to compare. |
| .POS | DINT | The position value identifies the current bit. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN | unknown | unknown | unknown | not stated | — | — |
| .DN | unknown | unknown | unknown | not stated | — | — |
| .FD | unknown | unknown | unknown | not stated | — | — |
| .IN | unknown | unknown | unknown | not stated | — | — |
| .ER | unknown | unknown | unknown | not stated | — | — |
| .LEN | unknown | unknown | unknown | not stated | — | — |
| .POS | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### RESULT Structure — members (table-4)

Language: RLL; form: instruction; instruction: DDT; structure: RESULT.

| Mnemonic | Data Type | Description |
| --- | --- | --- |
| .DN | BOOL | The done bit is set when the Result array is full. |
| .LEN | DINT | The length value identifies the number of storage locations in the Result array. |
| .POS | DINT | The position value identifies the current position in the Result array. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .DN | unknown | unknown | unknown | not stated | — | — |
| .LEN | unknown | unknown | unknown | not stated | — | — |
| .POS | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction. See Data Conversion.

## Related reference topics

- [Data Transition (DTR)](data-transition-dtr-0116cc81.md)
- [File Bit Comparison (FBC)](file-bit-comparison-fbc-a92b07fd.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14718.htm` — SHA-256 `9fe458b5664296cc3058f01aa95743b00f49897b6f2c8745da1eb3188fa41407`
  - Instruction Set → Special Instructions → Diagnostic Detect (DDT)
