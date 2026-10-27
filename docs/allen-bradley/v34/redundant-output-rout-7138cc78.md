# Redundant Output (ROUT)

Logix Designer v34 · instruction

Use the Redundant Output with Continuous Feedback Monitoring (ROUT) instruction to emulate the output functionality of a safety relay in a software programmable environment.

This instruction applies to the Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1, table-2 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: ROUT.

| Operand | Data Type | Description | Values |
| --- | --- | --- | --- |
| ROUT | REDUNDANT_OUTPUT | This parameter is a backing tag that maintains important execution information for each usage of this instruction. ATTENTION: To avoid unexpected operation do not reuse this backing tag and its members. Do not write to any of the tag members anywhere else in the program. | - |
| Feedback Type | BOOL | The feedback type determines whether the instruction is using negative or positive feedback | Negative = 0 (RONF) or Positive = 1 (ROPF) |
| Enable | BOOL | Input to Enable the Redundant Outputs | Safe = 0 Active = 1 |
| Feedback 1 | BOOL | Feedback from a device either directly or indirectly controlled by Output 1. | RONF: Off = 1 On = 0 ROPF: Off = 0 On = 1 |
| Feedback 2 | BOOL | Feedback from a device either directly or indirectly controlled by Output 2. | RONF: Off = 1 On = 0 ROPF: Off = 0 On = 1 |
| Fault Reset | BOOL | After fault conditions are corrected for the instruction, the Fault Present output for the instruction is cleared when this input transitions from off to on. | Initial = 0 Reset = 1 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| ROUT | unknown | unknown | unknown | not stated | — | — |
| Feedback Type | unknown | unknown | unknown | not stated | — | — |
| Enable | unknown | unknown | unknown | not stated | — | — |
| Feedback 1 | unknown | unknown | unknown | not stated | — | — |
| Feedback 2 | unknown | unknown | unknown | not stated | — | — |
| Fault Reset | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: ROUT.

| Operand | Data Type | Description | Safe, Active, and Initial Values |
| --- | --- | --- | --- |
| Output 1 | BOOL | Output 1 of the redundant outputs | Safe = 0 Active = 1 |
| Output 2 | BOOL | Output 2 of the redundant outputs | Safe = 0 Active = 1 |
| Output 1 Feedback Failure | BOOL | Output 1 Feedback is not indicating the correct state of Output 1 within 250 ms. | Initial = 0 Fault = 1 |
| Output 2 Feedback Failure | BOOL | Output 2 Feedback is not indicating the correct state of Output 2 within 250 ms. | Initial = 0 Fault = 1 |
| Fault Present | BOOL | This is set whenever a fault is present in the instruction. Outputs cannot enter the Active state when Fault Present is set. Fault Present is cleared when all faults are cleared and the Fault Reset input transitions from off to on. | Initial = 0 Fault = 1 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Output 1 | unknown | unknown | unknown | not stated | — | — |
| Output 2 | unknown | unknown | unknown | not stated | — | — |
| Output 1 Feedback Failure | unknown | unknown | unknown | not stated | — | — |
| Output 2 Feedback Failure | unknown | unknown | unknown | not stated | — | — |
| Fault Present | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: This table explains the instruction inputs.
- Shared / unspecified: This table explains the instruction outputs.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14879.htm` — SHA-256 `4601554c8f0a988845b995f14a38133cc0afeab02ed550c4b7d17e6cac12ad5f`
  - Instruction Set → Safety Instructions → Redundant Output (ROUT)
