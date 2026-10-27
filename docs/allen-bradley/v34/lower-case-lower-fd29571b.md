# Lower Case (LOWER)

Logix Designer v34 · instruction

The LOWER instruction converts the alphabetical characters in a string to lower case characters.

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
LOWER(Source,Dest);
```

| LOWER argument | Position | Matching source fields |
| --- | --- | --- |
| Source | 1 | table-1 row 1 |
| Dest | 2 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram and Structured Text — operands (table-1)

Language: shared or unspecified; form: instruction; instruction: LOWER.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Source | String | Tag | The tag that contains the characters you want to convert to lower case |
| Destination | String | Tag | The tag to store the characters in lower case |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | unknown | unknown | unknown | not stated | — | — |
| Destination | output | write | derived | not stated | — | — |

## Interface notes

- Shared / instruction: See Structured Text for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14563.htm` — SHA-256 `5a68fc40fa0852ab2ad64ce3d1b814328b9c7f08fc5c867601e266a239350f86`
  - Instruction Set → ASCII Conversion Instructions → Lower Case (LOWER)
- `19411.htm` — SHA-256 `27057f3912eecad15801a020e45a86b84bc515c96c7c8f6b0064ee81a046cb9f`
  - Instruction Set → ASCII Conversion Instructions → Lower Case (LOWER)
