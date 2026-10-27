# String Concatenate (CONCAT)

Logix Designer v38 · instruction

The CONCAT instruction adds ASCII characters to the end of a string.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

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
CONCAT(SourceA,SourceB,Dest);
```

| CONCAT argument | Position | Matching source fields |
| --- | --- | --- |
| SourceA | 1 | table-1 row 1 |
| SourceB | 2 | table-1 row 2 |
| Dest | 3 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram and Structured Text — operands (table-1)

Language: shared or unspecified; form: instruction; instruction: CONCAT.

| Operand | Type | Format | Description | Notes |
| --- | --- | --- | --- | --- |
| Source A | ANY_STRING | tag | Tag that contains the initial characters | String types are: Default STRING data type with maximum 82 length of characters for the string. Any new string type you created with configurable length of characters for the string. |
| Source B | ANY_STRING | tag | Tag that contains the end characters | String types are: Default STRING data type with maximum 82 length of characters for the string. Any new string type you created with configurable length of characters for the string. |
| Destination | ANY_STRING | tag | Tag to store the result | String types are: Default STRING data type with maximum 82 length of characters for the string. Any new string type you created with configurable length of characters for the string. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source A | unknown | unknown | unknown | not stated | — | — |
| Source B | unknown | unknown | unknown | not stated | — | — |
| Destination | output | write | derived | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction. See Data conversions for more information on Data Conversion.
- Shared / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/ascii-string/string-concatenate--concat-.html` — SHA-256 `1a691a817e93cb274157d6a0f8faaf61f790afa8a81fd7049b439812ff3f31be`
  - Instruction Set → ascii-string → String Concatenate (CONCAT)
