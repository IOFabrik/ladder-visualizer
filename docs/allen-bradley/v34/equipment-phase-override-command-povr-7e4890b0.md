# Equipment Phase Override Command (POVR)

Logix Designer v34 · instruction

Use the POVR instruction to give a Hold, Stop, or Abort command to an equipment phase, regardless of ownership.

This instruction applies to the Compact GuardLogix 5370 and Compact GuardLogix 5380, CompactLogix 5370, CompactLogix 5380, and CompactLogix 5480, ControlLogix 5570 and ControlLogix 5580, and GuardLogix 5570 and GuardLogix 5580 controllers.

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

- `14484.htm` — SHA-256 `f9e292c2d3aa800e3cb927fd85ff590bf456535cdaa78b04fc1804cfa69b5e38`
  - Instruction Set → Equipment Phase Instructions → Equipment Phase Override Command (POVR)
- `19289.htm` — SHA-256 `26d46d9bcf3843722267f0c0bdeb2edfec81c4c41834375b3fc92a4516ada58d`
  - Instruction Set → Equipment Phase Instructions → Equipment Phase Override Command (POVR)
