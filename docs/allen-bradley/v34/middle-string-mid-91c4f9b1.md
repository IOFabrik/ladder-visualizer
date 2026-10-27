# Middle String (MID)

Logix Designer v34 · instruction

The MID instruction copies a specified number of ASCII characters from a string and stores them in another string.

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
MID(Source,Qty,Start,Dest);
```

| MID argument | Position | Matching source fields |
| --- | --- | --- |
| Source | 1 | table-1 row 1 |
| Qty | 2 | No documented matching type/role |
| Start | 3 | table-1 row 3 |
| Dest | 4 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram and Structured Text — operands (table-1)

Language: shared or unspecified; form: instruction; instruction: MID.

| Operand | Type | Format | Description | Notes |
| --- | --- | --- | --- | --- |
| Source | ANY_STRING | Tag | The string to copy characters from | String types are: default STRING data type with max 82 length of characters for the string. any new string type you created with configurable length of characters for the string. |
| Quantity | SINT INT DINT | Immediate tag | The number of characters to copy | The Start plus the Quantity must be less than or equal to the length size of the Source plus 1. |
| Start | SINT INT DINT | Immediate tag | The position of the first character to copy | Enter a number between 1 and the DATA size of the Source. |
| Destination | ANY_STRING | Tag | The string to copy the characters to |  |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | unknown | unknown | unknown | not stated | — | — |
| Quantity | unknown | unknown | unknown | not stated | — | — |
| Start | unknown | unknown | unknown | not stated | — | — |
| Destination | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction. See Data Conversion.
- Shared / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14579.htm` — SHA-256 `6b861a4aef73a91881fdfbf789c19551bb1b9dd52788d3258849a1ba4f0e0dec`
  - Instruction Set → ASCII String Instructions → Middle String (MID)
- `19561.htm` — SHA-256 `3b47d0f9a49612310a6858ca3932b856e231dddf4ed24f614c7ca3e428852522`
  - Instruction Set → ASCII String Instructions → Middle String (MID)
