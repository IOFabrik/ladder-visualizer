# Equipment Phase Paused (PPD)

Logix Designer v34 · instruction

Use the PPD instruction to set up breakpoints within the logic of an equipment phase.

This instruction applies to the Compact GuardLogix 5370 and Compact GuardLogix 5380, CompactLogix 5370, CompactLogix 5380, and CompactLogix 5480, ControlLogix 5570 and ControlLogix 5580, and GuardLogix 5570 and GuardLogix 5580 controllers.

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
PPD( );
```

| PPD argument | Position | Matching source fields |
| --- | --- | --- |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

Source declares no operands for RLL: None

Source declares no operands for ST: None

Source declares no operands for ST: Enter the parentheses ( ) after the instruction mnemonic, even though there are no operands.

## Interface notes

- RLL / instruction: None
- ST / instruction: None
- ST / instruction: Enter the parentheses ( ) after the instruction mnemonic, even though there are no operands.

## Related reference topics

- [Equipment Phase Command (PCMD)](equipment-phase-command-pcmd-664f6e36.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14483.htm` — SHA-256 `296b49d7cae38c8279f0a75068bf68a54fc4d8d974ab40f0142c7069bb2f9ca0`
  - Instruction Set → Equipment Phase Instructions → Equipment Phase Paused (PPD)
- `19290.htm` — SHA-256 `0ca1bbf447d08b8ca554e897b498486202a100786f35fc0ab324d5a33c1afb17`
  - Instruction Set → Equipment Phase Instructions → Equipment Phase Paused (PPD)
