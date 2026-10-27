# Find String (FIND)

Logix Designer v34 · instruction

The FIND instruction locates the starting position of a specified string within another string.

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
FIND(Source,Search,Start,Result);
```

| FIND argument | Position | Matching source fields |
| --- | --- | --- |
| Source | 1 | table-1 row 1 |
| Search | 2 | table-1 row 2 |
| Start | 3 | table-1 row 3 |
| Result | 4 | table-1 row 4 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram and Structured Text — operands (table-1)

Language: shared or unspecified; form: instruction; instruction: FIND.

| Operand | Type | Format | Description | Notes |
| --- | --- | --- | --- | --- |
| Source | ANY_STRING | Tag | The string to search in | String types are: default STRING data type with max 82 length of characters for the string. any new string type you created with configurable length of characters for the string. |
| Search | ANY_STRING | Tag | The string to find | String types are: default STRING data type with max 82 length of characters for the string. any new string type you created with configurable length of characters for the string. |
| Start | SINT INT DINT | Immediate tag | The position in Source to start the search | Enter a number between 1 and the DATA size of the Source. |
| Result | DINT SINT INT | Tag | The position in Source where search string was found |  |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | unknown | unknown | unknown | not stated | — | — |
| Search | unknown | unknown | unknown | not stated | — | — |
| Start | unknown | unknown | unknown | not stated | — | — |
| Result | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction. See Data Conversion.
- Shared / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14570.htm` — SHA-256 `00368d204c7e6da5680282769de6b7096c9f89e6d89df55ea32df09884ad2163`
  - Instruction Set → ASCII String Instructions → Find String (FIND)
- `19291.htm` — SHA-256 `554a46a649840deb3b558be75cbe5e1ffcd98eb61e4dd1c02fdbea7ce8c2b6be`
  - Instruction Set → ASCII String Instructions → Find String (FIND)
