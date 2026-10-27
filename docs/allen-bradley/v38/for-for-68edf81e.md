# For (FOR)

Logix Designer v38 · instruction

The FOR instruction executes a routine repeatedly.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |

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

- `help/clinset/forbreak/For--for-.html` — SHA-256 `39da8f9a8d8f0a49185911c5676b373f535bb13a310267eada0182ad1344c633`
  - Instruction Set → forbreak → For (FOR)
