# String Concatenate (CONCAT)

Logix Designer v34 · instruction

The CONCAT instruction adds ASCII characters to the end of a string.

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

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction. See Common Attributes for more information on Data Conversion.
- Shared / instruction: See Structured Text Attributes for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Attributes](structured-text-attributes-01025395.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14568.htm` — SHA-256 `5508f7c99cab14e14b09afc80406fdefc169489d0345aa505319e22cfb822970`
  - Instruction Set → ASCII String Instructions → String Concatenate (CONCAT)
- `19543.htm` — SHA-256 `8a6f1348cbc2938decccc007d661ae48bf0c84341bf94264fe5de79f5334670d`
  - Instruction Set → ASCII String Instructions → String Concatenate (CONCAT)
