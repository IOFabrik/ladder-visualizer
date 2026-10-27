# Equipment Sequence command (SCMD)

Logix Designer v34 · instruction

Use the Equipment Sequence command (SCMD) instruction to change the state of an Equipment Sequence.

This instruction applies to the Compact GuardLogix 5370 and Compact GuardLogix 5380, CompactLogix 5370, CompactLogix 5380, and CompactLogix 5480, ControlLogix 5570 and ControlLogix 5580, and GuardLogix 5570 and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-3 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Source syntax

**ST**

```text
SCMD(Sequence Name, Sequence Command, Result)
```

| SCMD argument | Position | Matching source fields |
| --- | --- | --- |
| Sequence Name | 1 | table-3 row 1 |
| Sequence Command | 2 | No documented matching type/role |
| Result | 3 | table-3 row 3 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-3"></a>

### Ladder Diagram — operands (table-3)

Language: RLL; form: instruction; instruction: SCMD.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Sequence Name | SEQUENCE | Name of the Equipment Sequence | Equipment Sequence to perform the command. |
| Command | Command Enum | Enumeration of the command | Command to send to the Equipment Sequence. Send one of these commands: START, RESTART, HOLD, STOP, ABORT, RESET, PAUSE, RESUME, or AUTOPAUSE. |
| Result | DINT | Tag | For an instruction to return a success or failure code, enter a DINT tag where the result code is stored. Otherwise, enter 0. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Sequence Name | unknown | unknown | unknown | not stated | — | — |
| Command | unknown | unknown | unknown | not stated | — | — |
| Result | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: The operands are the same as for the Ladder Diagram.
- ST / instruction: No

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `187732.htm` — SHA-256 `5538e42bd0fb9fd331a13d1a41fcb4d35c98cb55d40c8d18c0c11d0835afd438`
  - Instruction Set → Equipment Sequence instructions → Equipment Sequence command (SCMD)
- `202114.htm` — SHA-256 `7ed31ec460d49480fbd235b7a5f47cb101498f05ab0596e69a4da5d7962aff67`
  - Instruction Set → Equipment Sequence instructions → Equipment Sequence command (SCMD)
