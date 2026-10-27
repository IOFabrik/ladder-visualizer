# Equipment Phase Command (PCMD)

Logix Designer v34 · instruction

The PCMD instruction transitions an equipment phase to the next state or sub-state.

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
PCMD (PhaseName,Command,Result);
```

| PCMD argument | Position | Matching source fields |
| --- | --- | --- |
| PhaseName | 1 | table-3 row 1 |
| Command | 2 | table-3 row 2 |
| Result | 3 | table-3 row 3 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-3"></a>

### Ladder Diagram — operands (table-3)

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

## Related reference topics

- [Equipment Phase Paused (PPD)](equipment-phase-paused-ppd-e8ff0369.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14475.htm` — SHA-256 `3e95fd054c51c52f64c80a99aaa67c9313d591b6e9d1f07440a23a291c58140b`
  - Instruction Set → Equipment Phase Instructions → Equipment Phase Command (PCMD)
- `19285.htm` — SHA-256 `8b7d036e445832a603df2e782063690c0a5f0e091a22a1442a6de1c9076421af`
  - Instruction Set → Equipment Phase Instructions → Equipment Phase Command (PCMD)
