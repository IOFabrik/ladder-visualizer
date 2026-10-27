# Phase State Complete (PSC)

Logix Designer v34 · instruction

Use the PSC instruction to signal an equipment phase that the state routine is complete to indicate that it should go to the next state.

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
PSC( );
```

| PSC argument | Position | Matching source fields |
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

- [Equipment Phase Override Command (POVR)](equipment-phase-override-command-povr-7e4890b0.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14482.htm` — SHA-256 `89dd1c2533876eb46fc4e66613194ffed347949d207a7963caa5a4dfbc3ec463`
  - Instruction Set → Equipment Phase Instructions → Phase State Complete (PSC)
- `19487.htm` — SHA-256 `978c4b127314d9a9e106de2810c9435c540c3492283d31691ea8e0dd8dc6cb23`
  - Instruction Set → Equipment Phase Instructions → Phase State Complete (PSC)
