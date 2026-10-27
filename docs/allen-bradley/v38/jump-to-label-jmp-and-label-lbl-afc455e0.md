# Jump to Label (JMP) and Label (LBL)

Logix Designer v38 · instruction

The JMP and LBL instructions skip portions of ladder logic.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

This source topic documents `JMP`, `LBL`. Instruction-specific tables retain their labels.

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: shared or unspecified.

| Operand | Format | Description |
| --- | --- | --- |
| JMP instruction | JMP instruction | JMP instruction |
| Label name | label name | Enter the name for associated LBL instruction |
| LBL instruction | LBL instruction | LBL instruction |
| Label name | label name | Execution jumps to the references LBL instruction |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Label name | unknown | unknown | unknown | not stated | — | — |
| Label name | unknown | unknown | unknown | not stated | — | — |

## Source uncertainties and extraction notices

- **missing-source-type** (table-1, Label name): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-1, Label name): The source has no separate data-type value for this field; consult its description and format.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/prog-control/jump-to-label--jmp--and-label--lbl-.html` — SHA-256 `8d35a31bdbdaa39f23205639556a1789d2b9622786f15bfc845ff1920b5584ca`
  - Instruction Set → prog-control → Jump to Label (JMP) and Label (LBL)
