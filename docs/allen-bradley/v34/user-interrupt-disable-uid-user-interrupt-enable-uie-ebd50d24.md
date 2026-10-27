# User Interrupt Disable (UID)/User Interrupt Enable (UIE)

Logix Designer v34 · instruction

The UID instruction and the UIE instruction work together to prevent a small number of critical rungs from being interrupted by other tasks.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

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

- `14693.htm` — SHA-256 `33bc96c13a4a9fc5c71db08160df627743d8afca3d0000d0cd2a08b7a518a87c`
  - Instruction Set → Program Control Instructions → User Interrupt Disable (UID)/User Interrupt Enable (UIE)
- `19554.htm` — SHA-256 `5ea8354d37b95b4ddc842a7b5165c321fad62ad3a6d24f041fb7610fa356781f`
  - Instruction Set → Program Control Instructions → User Interrupt Disable (UID)/User Interrupt Enable (UIE)
- `19555.htm` — SHA-256 `5ea8354d37b95b4ddc842a7b5165c321fad62ad3a6d24f041fb7610fa356781f`
  - Instruction Set → Program Control Instructions → User Interrupt Disable (UID)/User Interrupt Enable (UIE)
- `19556.htm` — SHA-256 `5ea8354d37b95b4ddc842a7b5165c321fad62ad3a6d24f041fb7610fa356781f`
  - Instruction Set → Program Control Instructions → User Interrupt Disable (UID)/User Interrupt Enable (UIE)
