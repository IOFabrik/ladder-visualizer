# Equipment Sequence command (SCMD)

Logix Designer v38 · instruction

When using redundancy with an Equipment Sequence, sequence execution may not be as expected after switchover if the phase and sequence are not scheduled on the same task.

This instruction applies to the Logix Designer 5580P controllers and to ControlLogix 5590P controllers. Logix Designer 5580P controllers and ControlLogix 5590P controllers also support controller redundancy.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Source syntax

**ST**

```text
SCMD(Sequence Name, Sequence Command, Result)
```

| SCMD argument | Position | Matching source fields |
| --- | --- | --- |
| Sequence Name | 1 | table-2 row 1 |
| Sequence Command | 2 | No documented matching type/role |
| Result | 3 | table-2 row 3 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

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

- `help/clinset/equipment-sequence-instructions/equipment-sequence-command--scmd-.html` — SHA-256 `e319e1f65ab1c3759bc699001c0be903302e0c965a7d20bd9e666362473a0e41`
  - Instruction Set → equipment-sequence-instructions → Equipment Sequence command (SCMD)
