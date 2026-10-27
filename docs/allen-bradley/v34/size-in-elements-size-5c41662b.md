# Size In Elements (SIZE)

Logix Designer v34 · instruction

The SIZE instruction finds the number of elements (size) in the designated dimension of the Source array or string operand and places the result in the Size operand.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Source syntax

**ST**

```text
SIZE(Source,Dimtovary,Size);
```

| SIZE argument | Position | Matching source fields |
| --- | --- | --- |
| Source | 1 | table-2 row 1 |
| Dimtovary | 2 | No documented matching type/role |
| Size | 3 | table-2 row 7 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: SIZE.

| Operand | Data Type | Format | Description | Description |
| --- | --- | --- | --- | --- |
| Source | SINT INT DINT REAL structure String type | Array tag | First element of the array on which the instruction is to operate Tags that are not array are not accepted during verification | First element of the array on which the instruction is to operate Tags that are not array are not accepted during verification |
| Dimension to Vary | DINT | immediate (0, 1, 2) | Dimension to use: | Dimension to use: |
| Dimension to Vary | DINT | immediate (0, 1, 2) | For the size of: | Enter: |
| Dimension to Vary | DINT | immediate (0, 1, 2) | first dimension | 0 |
| Dimension to Vary | DINT | immediate (0, 1, 2) | second dimension | 1 |
| Dimension to Vary | DINT | immediate (0, 1, 2) | third dimension | 2 |
| Size | SINT INT DINT REAL | tag | Tag to store the number of elements in the specified dimension of the array | Tag to store the number of elements in the specified dimension of the array |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | unknown | unknown | unknown | not stated | — | — |
| Dimension to Vary | unknown | unknown | unknown | not stated | — | — |
| Size | output | write | derived | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- RLL / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14517.htm` — SHA-256 `51aad86aec331b368fd1ffdda4ab73528cca8ee8f5cd09029b595df7581dff5a`
  - Instruction Set → Array (File)/Misc Instructions → Size In Elements (SIZE)
- `19848.htm` — SHA-256 `155a97562294e080bcf497f48ba93a3cb3b090136bfb59166b4aa7cfd4215461`
  - Instruction Set → Array (File)/Misc Instructions → Size In Elements (SIZE)
