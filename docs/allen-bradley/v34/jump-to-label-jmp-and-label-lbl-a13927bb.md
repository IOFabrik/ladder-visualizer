# Jump to Label (JMP) and Label (LBL)

Logix Designer v34 · instruction

The JMP and LBL instructions skip portions of ladder logic.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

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

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| JMP instruction | JMP instruction | JMP instruction | JMP instruction |
| Label name |  | label name | Enter the name for associated LBL instruction |
| LBL instruction | LBL instruction | LBL instruction | LBL instruction |
| Label name |  | label name | Execution jumps to the references LBL instruction |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Label name | unknown | unknown | unknown | not stated | — | — |
| Label name | unknown | unknown | unknown | not stated | — | — |

## Source uncertainties and extraction notices

- **missing-source-type** (table-1, Label name): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-1, Label name): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Jump to Subroutine (JSR), Subroutine (SBR), and Return (RET)](jump-to-subroutine-jsr-subroutine-sbr-and-return-ret-3029575d.md)
- [For (FOR)](for-for-2f5a642a.md)
- [Break (BRK)](break-brk-9a466b35.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14697.htm` — SHA-256 `a5c045fae48d64fab5f58331bee9026e67cb8bea58df7e297448487744e53610`
  - Instruction Set → Program Control Instructions → Jump to Label (JMP) and Label (LBL)
- `78638.htm` — SHA-256 `6d74aa47858c34325a349cf0b40b84908e65ff0937bac5023a23377ed45ff103`
  - Instruction Set → Program Control Instructions → Jump to Label (JMP) and Label (LBL)
