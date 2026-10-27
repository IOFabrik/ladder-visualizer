# Equipment Phase Failure (PFL)

Logix Designer v34 · instruction

Use the PFL instruction as an optional method to signal a failure for an equipment phase.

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
PFL (Failure_Code);
```

| PFL argument | Position | Matching source fields |
| --- | --- | --- |
| Failure_Code | 1 | table-1 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: PFL.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Failure_Code | DINT | immediate tag | Value to set the failure code for the equipment phase. If a negative failure code given, it evaluates as 0. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Failure_Code | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: The operands are the same as those for the Ladder Diagram PFL instruction.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14486.htm` — SHA-256 `ae364af5aac86a60bedbf18203bc1d6e68556d853385cf5cab8982c6d5db5e8a`
  - Instruction Set → Equipment Phase Instructions → Equipment Phase Failure (PFL)
- `19287.htm` — SHA-256 `15c229e1a59c2fe9c019a163b42b6a160a6a020c68e4d940e4a315123f1ac8ac`
  - Instruction Set → Equipment Phase Instructions → Equipment Phase Failure (PFL)
