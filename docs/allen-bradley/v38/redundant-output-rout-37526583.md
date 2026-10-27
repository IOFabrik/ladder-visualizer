# Redundant Output (ROUT)

Logix Designer v38 · instruction

Use the Redundant Output with Continuous Feedback Monitoring (ROUT) instruction to emulate the output functionality of a safety relay in a software programmable environment.

This instruction applies to the Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers.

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
| ROUT | REDUNDANT_OUTPUT | This parameter is a backing tag that maintains important execution information for each usage of this instruction. For examples of incorrect backing tag usages, see Backing tag usages that can cause unexpected operation. | - |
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

- Shared / unspecified: Backing tag members are written to.
- Shared / unspecified: Backing tags are shared by multiple instruction invocations.
- Shared / unspecified: Backing tag members are passed as parameters to an instruction controlled by the same backing tag.
- Shared / unspecified: The backing tag .EnableIn member is referenced anywhere in the program. .EnableIn is a parameter that represents rung state into an instruction and is only intended for internal use.
- Shared / unspecified: For examples of these incorrect backing tag usages, seeBacking tag usages that can cause unexpected operation.
- Shared / unspecified: This table explains the instruction inputs.
- Shared / unspecified: This table explains the instruction outputs.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/safety/redundant-output--rout-.html` — SHA-256 `d9bffd2194895a1c6a71de926e8ecf7fd0d1f747a0a3e6674ebe5e3dbe33d2e1`
  - Instruction Set → safety → Redundant Output (ROUT)
