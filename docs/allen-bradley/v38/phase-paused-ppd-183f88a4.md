# Phase Paused (PPD)

Logix Designer v38 · instruction

Pausing an equipment phase requires configuring break points by coding a PPD instruction in a phase's state routine logic.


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

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/equip-phase/phase-paused--ppd-.html` — SHA-256 `38a8855d53f10b95f9fe868bdc4511191eb87bd9c32c25d2d45274c77be45387`
  - Instruction Set → equip-phase → Phase Paused (PPD)
