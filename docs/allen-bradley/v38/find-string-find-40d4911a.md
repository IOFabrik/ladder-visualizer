# Find String (FIND)

Logix Designer v38 · instruction

The FIND instruction locates the starting position of a specified string within another string.


## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified |  |  |
| ST | instruction | table-1 |  |

## Source syntax

**ST**

```text
FIND (Source,Search,Start,Result);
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

### Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: FIND.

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

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction. See Data conversions.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/ascii-string/find-string--find-.html` — SHA-256 `e86ebde87ea674ee184a97e0e2b485dd806965b006aef9d652a3b757377bf457`
  - Instruction Set → ascii-string → Find String (FIND)
