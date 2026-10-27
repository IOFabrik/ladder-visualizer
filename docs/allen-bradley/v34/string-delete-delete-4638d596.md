# String Delete (DELETE)

Logix Designer v34 · instruction

The DELETE instruction removes ASCII characters from a string.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram; Ladder Diagram and Structured Text |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text; Ladder Diagram and Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified |  |  |
| ST | instruction | table-1 |  |

## Source syntax

**ST**

```text
DELETE(Source,Qty,Start,Dest);
```

| DELETE argument | Position | Matching source fields |
| --- | --- | --- |
| Source | 1 | table-1 row 1 |
| Qty | 2 | No documented matching type/role |
| Start | 3 | table-1 row 3 |
| Dest | 4 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram and Structured Text — operands (table-1)

Language: shared or unspecified; form: instruction; instruction: DELETE.

| Operand | Type | Format | Description | Notes |
| --- | --- | --- | --- | --- |
| Source | ANY_STRING | tag | The tag that contains the string from which you want to delete characters | String types are: default STRING data type with max 82 length of characters for the string. any new string type you created with configurable length of characters for the string. |
| Quantity | SINT INT DINT | immediate tag | The number of characters to delete | The Start plus the Quantity must be less than or equal to the length of the Source plus 1. |
| Start | SINT INT DINT | immediate tag | The position of the first character to delete | Enter a number between 1 and the DATA size of the Source. |
| Destination | String type | tag | The tag to store the result |  |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | unknown | unknown | unknown | not stated | — | — |
| Quantity | unknown | unknown | unknown | not stated | — | — |
| Start | unknown | unknown | unknown | not stated | — | — |
| Destination | output | write | derived | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction. See Data Conversion.
- Shared / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14566.htm` — SHA-256 `6147a4e390cd8be3e9a805da4b3e7c013a6c9963904672b2b264da70e6a20ef9`
  - Instruction Set → ASCII String Instructions → String Delete (DELETE)
- `19545.htm` — SHA-256 `a4ecfb6b39f2954420ee5d73700f1699890da7a987617cfe489801662980f2a5`
  - Instruction Set → ASCII String Instructions → String Delete (DELETE)
