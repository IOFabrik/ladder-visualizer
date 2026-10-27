# Five Position Mode Selector (FPMS)

Logix Designer v34 · instruction

The basic purpose of the Five Position Mode Selector (FPMS) instruction is to provide an interface from a programmable controller to a three-to-five position selector switch.

This instruction applies to the Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction |  | table-1, table-2 |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Operands — members (table-1)

Language: shared or unspecified; form: unspecified; instruction: FPMS.

| Parameter | Data Type | Description | Safe, Active, and Initial Values |
| --- | --- | --- | --- |
| FPMS | FIVE_POS_MODE_SELECTOR | This parameter is a backing tag. As such, it maintains important execution information for each usage of this instruction. Do not attempt to reuse this backing tag or write to any of its members anywhere else in your program. | - |
| Input 1 | BOOL | Mode 1 Selected Input | Safe = 0 Active = 1 |
| Input 2 | BOOL | Mode 2 Selected Input | Safe = 0 Active = 1 |
| Input 3 | BOOL | Mode 3 Selected Input | Safe = 0 Active = 1 |
| Input 4 | BOOL | Mode 4 Selected Input | Safe = 0 Active = 1 |
| Input 5 | BOOL | Mode 5 Selected Input | Safe = 0 Active = 1 |
| Fault Reset | BOOL | After fault conditions are corrected for the instruction, the Fault Present output for the instruction is cleared when this input transitions from OFF to ON. | Initial = 0 Reset = 1 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| FPMS | unknown | unknown | unknown | not stated | — | — |
| Input 1 | unknown | unknown | unknown | not stated | — | — |
| Input 2 | unknown | unknown | unknown | not stated | — | — |
| Input 3 | unknown | unknown | unknown | not stated | — | — |
| Input 4 | unknown | unknown | unknown | not stated | — | — |
| Input 5 | unknown | unknown | unknown | not stated | — | — |
| Fault Reset | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Operands — members (table-2)

Language: shared or unspecified; form: unspecified; instruction: FPMS.

| Parameter | Data Type | Description | Safe, Active, and Initial Values |
| --- | --- | --- | --- |
| Output 1 | BOOL | Output associated with Input 1 | Safe = 0 Active = 1 |
| Output 2 | BOOL | Output associated with Input 2 | Safe = 0 Active = 1 |
| Output 3 | BOOL | Output associated with Input 3 | Safe = 0, Active = 1 |
| Output 4 | BOOL | Output associated with Input 4 | Safe = 0 Active = 1 |
| Output 5 | BOOL | Output associated with Input 5 | Safe = 0 Active = 1 |
| No Mode | BOOL | No Mode Selected Fault | Initial = 0 Fault = 1 |
| Multiple Modes Selected | BOOL | More than One Mode Selected Fault | Initial = 0 Fault = 1 |
| Fault Present | BOOL | This value is set whenever a fault is present in the instruction. An output cannot enter the Active state when Fault Present is set. Fault Present is cleared when all faults are cleared and the Fault Reset input transitions from OFF to ON. | Initial = 0 Fault = 1 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Output 1 | unknown | unknown | unknown | not stated | — | — |
| Output 2 | unknown | unknown | unknown | not stated | — | — |
| Output 3 | unknown | unknown | unknown | not stated | — | — |
| Output 4 | unknown | unknown | unknown | not stated | — | — |
| Output 5 | unknown | unknown | unknown | not stated | — | — |
| No Mode | unknown | unknown | unknown | not stated | — | — |
| Multiple Modes Selected | unknown | unknown | unknown | not stated | — | — |
| Fault Present | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: This table explains the instruction inputs.
- Shared / unspecified: This table explains the instruction outputs.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14838.htm` — SHA-256 `dff24dc82dfef2d8c9a658d5cfba01df4c99092d93e78a64a5e75802fcef4414`
  - Instruction Set → Safety Instructions → Five Position Mode Selector (FPMS)
