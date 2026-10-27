# REAL to String (RTOS)

Logix Designer v38 · instruction

The REAL to String (RTOS) instruction produces the ASCII representation of a REAL value.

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
RTOS(Source,Dest);
```

| RTOS argument | Position | Matching source fields |
| --- | --- | --- |
| Source | 1 | table-1 row 1 |
| Dest | 2 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram and Structured Text — operands (table-1)

Language: shared or unspecified; form: instruction; instruction: RTOS.

| Operand | Type | Format | Description | Notes |
| --- | --- | --- | --- | --- |
| Source | REAL | Tag | The tag that contains the REAL value |  |
| Destination | String type | Tag | The tag to store the ASCII value | String types are: Default STRING data type Any new string type you create |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | unknown | unknown | unknown | not stated | — | — |
| Destination | output | write | derived | not stated | — | — |

## Interface notes

- Shared / instruction: See Structured Text Syntax for more information on the syntax of expressions.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/ascii-convert/real-to-string-rtos.html` — SHA-256 `26a21558d8f37149d76a351660e67257ea6e821f59b904ba8b57f58a2030b050`
  - Instruction Set → ascii-convert → REAL to String (RTOS)
