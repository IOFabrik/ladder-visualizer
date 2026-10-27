# User Interrupt Disable (UID)/User Interrupt Enable (UIE)

Logix Designer v38 · instruction

The UID instruction and the UIE instruction work together to prevent a small number of critical rungs from being interrupted by other tasks.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagrams; Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction |  |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

This source topic documents `UID`, `UIE`. Instruction-specific tables retain their labels.

## Source syntax

**ST**

```text
UID();
```

**ST**

```text
UIE();
```

| UID argument | Position | Matching source fields |
| --- | --- | --- |

| UIE argument | Position | Matching source fields |
| --- | --- | --- |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

Source declares no operands for ST: This instruction is not available in structured text. You must enter the parentheses () after the instruction mnemonic, even though there are no operands.

## Interface notes

- RLL / instruction: This instruction is not available in ladder diagram.
- ST / instruction: This instruction is not available in structured text. You must enter the parentheses () after the instruction mnemonic, even though there are no operands.

## Source uncertainties and extraction notices

- **source-availability-inconsistency**: The source documents RLL availability but its operand section states: This instruction is not available in ladder diagram.
- **source-availability-inconsistency**: The source documents ST availability but its operand section states: This instruction is not available in structured text. You must enter the parentheses () after the instruction mnemonic, even though there are no operands.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/prog-control/user-interrupt-disable--uid--user-interrupt-enable--uie-.html` — SHA-256 `ab0d846d37c93cf2f99ca5c989841ce80340c24106ed3ea68268a6e1a248455b`
  - Instruction Set → prog-control → User Interrupt Disable (UID)/User Interrupt Enable (UIE)
