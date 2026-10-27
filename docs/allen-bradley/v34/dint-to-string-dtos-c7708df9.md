# DINT to String (DTOS)

Logix Designer v34 · instruction

The DTOS instruction produces the ASCII representation of a value.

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
DTOS(Source,Dest);
```

| DTOS argument | Position | Matching source fields |
| --- | --- | --- |
| Source | 1 | table-1 row 1 |
| Dest | 2 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram and Structured Text — operands (table-1)

Language: shared or unspecified; form: instruction; instruction: DTOS.

| Operand | Type | Format | Description | Notes |
| --- | --- | --- | --- | --- |
| Source | SINT INT DINT REAL | Tag | The tag that contains the value | If the Source is a REAL, the instruction converts it to a DINT value. |
| Destination | String type | Tag | The tag to store the integer value | String types are: default STRING data type any new string type you create |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | unknown | unknown | unknown | not stated | — | — |
| Destination | output | write | derived | not stated | — | — |

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14564.htm` — SHA-256 `3e9a554f8103dd20ce3df778c697d4bb12c0c951b1efb73e678a2679df97a2bc`
  - Instruction Set → ASCII Conversion Instructions → DINT to String (DTOS)
- `19265.htm` — SHA-256 `0b4eca6c085e50416219081065056a7d74c812e719ed1d6871e7c7edd583bd85`
  - Instruction Set → ASCII Conversion Instructions → DINT to String (DTOS)
