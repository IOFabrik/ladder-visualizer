# Phase Failure (PFL)

Logix Designer v38 · instruction

The PFL instruction sets the value of the failure code for an equipment phase.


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

- `help/clinset/equip-phase/phase-failure--pfl-.html` — SHA-256 `0876f51665e34ddf1d95810bb4efe8a6320c98746bf53b1b19793738a33815ec`
  - Instruction Set → equip-phase → Phase Failure (PFL)
