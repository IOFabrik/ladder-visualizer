# String to DINT (STOD)

Logix Designer v34 · instruction

The STOD instruction converts the ASCII representation of an integer to an integer or REAL value.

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
STOD(Source,Dest);
```

| STOD argument | Position | Matching source fields |
| --- | --- | --- |
| Source | 1 | table-1 row 1 |
| Dest | 2 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram and Structured Text — operands (table-1)

Language: shared or unspecified; form: instruction; instruction: STOD.

| Operand | Type | Format | Description | Notes |
| --- | --- | --- | --- | --- |
| Source | String type | Tag | The tag that contains the value in ASCII | String types are: Default STRING data type Any new string type you create |
| Destination | SINT INT DINT | Tag | The tag to store the integer value | If the Source value is a floating-point number, the instruction converts only the non-fractional part of the number (regardless of the destination data type). |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | unknown | unknown | unknown | not stated | — | — |
| Destination | output | write | derived | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instructions. See Data Conversion.
- Shared / instruction: See Structured Text Syntax for more information on the syntax of expressions.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14549.htm` — SHA-256 `cce41c341c419882b6b8fe3f72608fe66275be8383c7b5bc65fc2e6afc0f73f9`
  - Instruction Set → ASCII Conversion Instructions → String to DINT (STOD)
- `19546.htm` — SHA-256 `402e4dfd0040f63f30372eaef277356454f3ba57ea4c89299c4856648207efdc`
  - Instruction Set → ASCII Conversion Instructions → String to DINT (STOD)
