# Equipment Phase Clear Failure (PCLF)

Logix Designer v34 · instruction

Use the PCLF instruction to clear the failure code of an equipment phase.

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

- `14470.htm` — SHA-256 `fc03168d9fdf832332cd8b65c13e8c97e07b09a5a8c3e14b945156a1ded25c25`
  - Instruction Set → Equipment Phase Instructions → Equipment Phase Clear Failure (PCLF)
- `19284.htm` — SHA-256 `b56c34f1f675e6f2f8dbe7d2ea691f443c41aec7e0ff4d77b165b36068aa1512`
  - Instruction Set → Equipment Phase Instructions → Equipment Phase Clear Failure (PCLF)
