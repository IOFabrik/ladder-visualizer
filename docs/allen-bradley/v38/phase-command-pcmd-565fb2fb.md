# Phase Command (PCMD)

Logix Designer v38 · instruction

Use the PCMD instruction to change the state or sub-state of an equipment phase.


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
PCMD (PhaseName,Command,Result);
```

| PCMD argument | Position | Matching source fields |
| --- | --- | --- |
| PhaseName | 1 | table-2 row 1 |
| Command | 2 | table-2 row 2 |
| Result | 3 | table-2 row 3 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: PCMD.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Phase Name | PHASE | Name of the equipment phase | Equipment phase to change to a different state. |
| Command | command | Command enumeration value | Command to send to the equipment phase to change its state. For available commands, refer to the illustration above. |
| Result | DINT | immediate tag | To let the instruction return a code for its success or failure, enter a DINT tag in which to store the result code. Otherwise, enter 0. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Phase Name | unknown | unknown | unknown | not stated | — | — |
| Command | unknown | unknown | unknown | not stated | — | — |
| Result | output | write | derived | not stated | — | — |

## Interface notes

- ST / instruction: The operands are the same as those for the Ladder Diagram PCMD instruction.
- ST / instruction: If assigning a tag to store the result of a PCMD instruction, the instruction returns one of these codes when it executes:

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/equip-phase/phase-command--pcmd-.html` — SHA-256 `384333cf5b822fff439bc62168447183bd7fdc56bce6b185e9a6a49bff3a2aea`
  - Instruction Set → equip-phase → Phase Command (PCMD)
