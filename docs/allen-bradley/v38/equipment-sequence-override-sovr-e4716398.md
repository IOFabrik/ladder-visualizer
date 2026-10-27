# Equipment Sequence Override (SOVR)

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
| RLL | instruction | table-1 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Source syntax

**ST**

```text
SOVR(SequenceName, Sequence Command, Result)
```

| SOVR argument | Position | Matching source fields |
| --- | --- | --- |
| SequenceName | 1 | table-1 row 1 |
| Sequence Command | 2 | No documented matching type/role |
| Result | 3 | table-1 row 3 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: SOVR.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Sequence Name | SEQUENCE | Name of the Equipment Sequence | Equipment Sequence to perform the command. |
| Command | Command Enum | Name of the command | Command to send to the Equipment Sequence. Send one of these commands: HOLD, STOP, or ABORT |
| Result | DINT | Tag | For an instruction to return a success or failure code, enter a DINT tag where the result code is to be stored. Otherwise, enter 0. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Sequence Name | unknown | unknown | unknown | not stated | — | — |
| Command | unknown | unknown | unknown | not stated | — | — |
| Result | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: The operands are the same as the Ladder Diagram.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/equipment-sequence-instructions/equipment-sequence-override--sovr-.html` — SHA-256 `7dcaca3e8ca095f2f043fd8d05b214ef76d6690e1081524ebdaf5814f062565f`
  - Instruction Set → equipment-sequence-instructions → Equipment Sequence Override (SOVR)
