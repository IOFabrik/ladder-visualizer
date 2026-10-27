# Phase Override Command (POVR)

Logix Designer v38 · instruction

Use the POVR instruction to give a Hold, Stop, or Abort command to an equipment phase, regardless of ownership.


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
POVR (PhaseName, Command, Result);
```

| POVR argument | Position | Matching source fields |
| --- | --- | --- |
| PhaseName | 1 | table-1 row 1 |
| Command | 2 | table-1 row 2 |
| Result | 3 | table-1 row 3 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: POVR.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Phase Name | phase | Name of the equipment phase | Equipment phase to change to a different state |
| Command | command | Name of the command | One of these commands for the equipment phase: Hold Stop Abort |
| Result | DINT | immediate tag | To let the instruction return a code for its success or failure, enter a DINT tag in which to store the result code. Otherwise, enter 0. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Phase Name | unknown | unknown | unknown | not stated | — | — |
| Command | unknown | unknown | unknown | not stated | — | — |
| Result | output | write | derived | not stated | — | — |

## Interface notes

- ST / instruction: The operands are the same as those for the Ladder Diagram POVR instruction.
- ST / instruction: If assigning a tag to store the result of a POVR instruction, the instruction returns one of these codes when it executes:

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/equip-phase/phase-override-command--povr-.html` — SHA-256 `a9ed1ef1a025c164c9a3f8ce25aa7189ad457ca09a4c46b7048f406ca230b370`
  - Instruction Set → equip-phase → Phase Override Command (POVR)
