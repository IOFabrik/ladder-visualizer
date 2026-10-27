# Phase Clear Failure (PCLF)

Logix Designer v38 · instruction

Use the PCLF instruction to clear the failure code of an equipment phase.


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
PCLF(Phase_Name);
```

| PCLF argument | Position | Matching source fields |
| --- | --- | --- |
| Phase_Name | 1 | table-1 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: PCLF.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Phase Name | PHASE | Name of the equipment phase | Equipment phase whose failure code to clear. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Phase Name | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: The operands are the same as those for the Ladder Diagram PCLF instruction.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/equip-phase/phase-clear-failure--pclf-.html` — SHA-256 `e52d5dd2626ab134f216ea82f25571577ed4f0fd6c437ab2d020fa14201adfc4`
  - Instruction Set → equip-phase → Phase Clear Failure (PCLF)
