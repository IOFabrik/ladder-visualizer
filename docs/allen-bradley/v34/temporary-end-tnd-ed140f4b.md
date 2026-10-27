# Temporary End (TND)

Logix Designer v34 · instruction

The TND instruction conditionally ends a routine.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction |  |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Source syntax

**ST**

```text
TND();
```

| TND argument | Position | Matching source fields |
| --- | --- | --- |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

Source declares no operands for RLL: None

Source declares no operands for ST: None

## Interface notes

- RLL / instruction: None
- ST / instruction: None

## Related reference topics

- [Always False (AFI)](always-false-afi-050d285e.md)
- [Master Control Reset (MCR)](master-control-reset-mcr-d39f0ee3.md)
- [No Operation (NOP)](no-operation-nop-9a3e32d5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14678.htm` — SHA-256 `08887820a0233f248517a1b7e0dd9ac8f78b990fe38ac212035cda95afbd6c43`
  - Instruction Set → Program Control Instructions → Temporary End (TND)
- `19521.htm` — SHA-256 `66e6416b4d7ce206a53b64315363a841d7b2c7cac14d8c2c02f59c3cd39ca345`
  - Instruction Set → Program Control Instructions → Temporary End (TND)
