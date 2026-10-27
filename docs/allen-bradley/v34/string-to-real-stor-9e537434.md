# String to REAL (STOR)

Logix Designer v34 · instruction

The STOR instruction converts the ASCII representation of a floating-point value to a REAL value.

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
STOR(Source,Dest);
```

| STOR argument | Position | Matching source fields |
| --- | --- | --- |
| Source | 1 | table-1 row 1 |
| Dest | 2 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram and Structured Text — operands (table-1)

Language: shared or unspecified; form: instruction; instruction: STOR.

| Operand | Type | Format | Description | Notes |
| --- | --- | --- | --- | --- |
| Source | String type | tag | The tag that contains the value in ASCII | String types are: Default STRING data type Any new string type you create |
| Destination | REAL | tag | The tag to store the REAL value |  |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | unknown | unknown | unknown | not stated | — | — |
| Destination | output | write | derived | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instructions. See Data Conversion.
- Shared / instruction: Structured Text for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14548.htm` — SHA-256 `e3898ccaf1a82def0c1000f2eb40f2ee8d07bae9f6d148c8ca47d57aa7d7aa05`
  - Instruction Set → ASCII Conversion Instructions → String to REAL (STOR)
- `19548.htm` — SHA-256 `9e2e6d830040b35b564b96d2c2b6e982a67381177bfec2c96c2b1b68e5e74aef`
  - Instruction Set → ASCII Conversion Instructions → String to REAL (STOR)
