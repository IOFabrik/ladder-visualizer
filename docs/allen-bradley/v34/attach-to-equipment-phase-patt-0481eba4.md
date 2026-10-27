# Attach to Equipment Phase (PATT)

Logix Designer v34 · instruction

Use the PATT instruction to take ownership of an equipment phase to either:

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
PATT(Phase_Name,Result);
```

| PATT argument | Position | Matching source fields |
| --- | --- | --- |
| Phase_Name | 1 | table-1 row 1 |
| Result | 2 | table-1 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: PATT.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Phase Name | PHASE | Name of the equipment phase | Equipment phase to own. |
| Result | DINT | immediate tag | To let the instruction return a code for its success or failure, enter a DINT tag in which to store the result code. Otherwise, enter 0. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Phase Name | unknown | unknown | unknown | not stated | — | — |
| Result | output | write | derived | not stated | — | — |

## Interface notes

- ST / instruction: The operands are the same as those for the Ladder Diagram PATT instruction.
- ST / instruction: If assigning a tag to store the result of a PATT instruction, the instruction returns one of these codes when it executes:

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14476.htm` — SHA-256 `840cb42dd7e95c473378929159c07b015b7612e0fadc4e7bc9373527dd02df84`
  - Instruction Set → Equipment Phase Instructions → Attach to Equipment Phase (PATT)
- `78642.htm` — SHA-256 `12edbfc0905924652a5871a79c9ddc5627209bc29b75c1ebe6aac2f0eef6914b`
  - Instruction Set → Equipment Phase Instructions → Attach to Equipment Phase (PATT)
