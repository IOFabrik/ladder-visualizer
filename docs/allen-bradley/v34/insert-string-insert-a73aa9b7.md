# Insert String (INSERT)

Logix Designer v34 · instruction

Use the INSERT instruction to add ASCII characters to a specified location within a string.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram; Ladder Diagram and Structured Text |
| FBD | documented | Function Block |
| ST | documented | Structured Text; Ladder Diagram and Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified |  |  |
| ST | instruction | table-1 |  |

## Source syntax

**ST**

```text
INSERT (SourceA,SourceB,Start,Dest);
```

| INSERT argument | Position | Matching source fields |
| --- | --- | --- |
| SourceA | 1 | table-1 row 1 |
| SourceB | 2 | table-1 row 2 |
| Start | 3 | table-1 row 3 |
| Dest | 4 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram and Structured Text — operands (table-1)

Language: shared or unspecified; form: instruction; instruction: INSERT.

| Operand | Type | Format | Description | Notes |
| --- | --- | --- | --- | --- |
| Source A | String type | Tag | String to add the characters to | String types are default STRING data types or any new string types you create |
| Source B | String type | Tag | String containing the characters to add | String types are default STRING data types or any new string types you create |
| Start | SINT DINT | Immediate tag | Position in Source A to add the characters | Enter a number between 1 and the DATA size of the Source. |
| Destination | String type | Tag | String to store the result |  |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source A | unknown | unknown | unknown | not stated | — | — |
| Source B | unknown | unknown | unknown | not stated | — | — |
| Start | unknown | unknown | unknown | not stated | — | — |
| Destination | output | write | derived | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction. See Data Conversion. The INSERT instruction uses the following operands.
- Shared / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14567.htm` — SHA-256 `0a92248d4014f56ba46be795051883669405e64c3dfa91e57308b725b390d36d`
  - Instruction Set → ASCII String Instructions → Insert String (INSERT)
- `19332.htm` — SHA-256 `60de71f7ab789ede012ec9c3a94839c3278af18e82d52364660c8a8ebac2ff4f`
  - Instruction Set → ASCII String Instructions → Insert String (INSERT)
