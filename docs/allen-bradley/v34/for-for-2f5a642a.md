# For (FOR)

Logix Designer v34 · instruction

The FOR instruction executes a routine repeatedly.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers. Controller differences are noted where applicable.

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

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: FOR.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Routine name | ROUTINE | tag | Subroutine that is invoked each time the FOR loop executes. |
| Index | DINT | tag | Counts how many times the routine has been executed |
| Initial value | SINT INT DINT | immediate tag | Value at which to start the index |
| Terminal value | SINT INT DINT | immediate tag | Value at which to stop executing the routine |
| Step size | SINT INT DINT | immediate tag | Amount to add to the index each time the FOR instruction executes the routine |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Routine name | unknown | unknown | unknown | not stated | — | — |
| Index | unknown | unknown | unknown | not stated | — | — |
| Initial value | unknown | unknown | unknown | not stated | — | — |
| Terminal value | unknown | unknown | unknown | not stated | — | — |
| Step size | unknown | unknown | unknown | not stated | — | — |

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14613.htm` — SHA-256 `ed0e6e399cab9676c667207268bf710a7eb2d22e800a831969ba0a1fb040aca9`
  - Instruction Set → For/Break Instructions → For (FOR)
