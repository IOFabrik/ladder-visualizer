# Emergency Stop (ESTOP)

Logix Designer v38 · instruction

The purpose of the Emergency Stop (ESTOP) instruction is to emulate the input functionality of a safety relay in a software programmable environment.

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

Language: shared or unspecified; form: unspecified; instruction: ESTOP.

| Operand | Data Type | Description | Safe, Active, and Initial Values |
| --- | --- | --- | --- |
| ESTOP | EMERGENCY_STOP | This operand is a backing tag. As such, it maintains important execution information for each usage of this instruction. Do not attempt to reuse this backing tag or write to any of its members anywhere else in your program. | - |
| Reset Type | BOOL | The reset type determines whether the instruction is using Manual or Automatic reset for Output 1. | Manual (1) or Automatic (0) |
| Channel A1 | BOOL | Channel A Input (Normally Open) | Safe = 0, Active = 1 |
| Channel B1 | BOOL | Channel B Input (Normally Open) | Safe = 0, Active = 1 |
| Circuit Reset | BOOL | Circuit Reset Input Manual Reset - Sets Output 1 after Channel A and Channel B transition from Safe state to the Active state, and the Circuit Reset input transitions from zero to one. Automatic Reset - Visible, but not used. | Initial = 0 Reset = 1 |
| Fault Reset | BOOL | After fault conditions are corrected for the instruction, the fault outputs for the instruction are cleared when this input transitions from off to on. | Initial = 0 Reset = 1 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| ESTOP | unknown | unknown | unknown | not stated | — | — |
| Reset Type | unknown | unknown | unknown | not stated | — | — |
| Channel A1 | unknown | unknown | unknown | not stated | — | — |
| Channel B1 | unknown | unknown | unknown | not stated | — | — |
| Circuit Reset | unknown | unknown | unknown | not stated | — | — |
| Fault Reset | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: ESTOP.

| Operand | Data Type | Description | Safe, Active, and Initial Values |
| --- | --- | --- | --- |
| Output 1 | BOOL | Output 1 is set to the Active state when input conditions are met. | Safe = 0 Active = 1 |
| Cycle Inputs | BOOL | Cycle Inputs prompts for action. Before Output 1 is turned on, Channel A and Channel B inputs must be cycled through their Safe States simultaneously before the circuit can be reset. This prompt is cleared when Channel A and Channel B transition to the Safe state. | Initial = 0 Prompt = 1 |
| Circuit Reset Held On | BOOL | Manual Reset - The Circuit Reset Held On prompt is set when both input channels transition to the Active states, and the Circuit Reset input is already on. The Circuit Reset Held On prompt is cleared when the Circuit Reset input is turned off. Automatic Reset - Visible, but not used. | Initial = 0 Prompt = 1 |
| Inputs Inconsistent | BOOL | This fault is set when Channel A and Channel B inputs are in inconsistent states (one Safe and one Active) for a period of time greater than the Inconsistent Time Period (listed below). This fault is cleared when Channel A and Channel B inputs return to consistent states (both Safe or both Active) and the Fault Reset input transitions from off to on. Inconsistent Time Period: 500 ms | Initial = 0 Fault = 1 |
| Fault Present | BOOL | The value is set whenever a fault is present in the instruction. Output 1 cannot enter the Active state when Fault Present is set. Fault Present is cleared when all faults are cleared and the Fault Reset input transitions from off to on. | Initial = 0 Fault = 1 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Output 1 | unknown | unknown | unknown | not stated | — | — |
| Cycle Inputs | unknown | unknown | unknown | not stated | — | — |
| Circuit Reset Held On | unknown | unknown | unknown | not stated | — | — |
| Inputs Inconsistent | unknown | unknown | unknown | not stated | — | — |
| Fault Present | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Backing tag members are written to.
- Shared / unspecified: Backing tags are shared by multiple instruction invocations.
- Shared / unspecified: Backing tag members are passed as parameters to an instruction controlled by the same backing tag.
- Shared / unspecified: The backing tag .EnableIn member is referenced anywhere in the program. .EnableIn is a parameter that represents rung state into an instruction and is only intended for internal use.
- Shared / unspecified: For examples of these incorrect backing tag usages, seeBacking tag usages that can cause unexpected operation.
- Shared / unspecified: This table explains the instruction inputs.
- Shared / unspecified: 1 If this input is from a Guard I/O input module, make sure that the input is configured as single, not Equivalent or Complementary.
- Shared / unspecified: This table explains the instruction outputs.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/safety/emergency-stop--estop-.html` — SHA-256 `f86603bf5ad4754f5def2ee64010373545a95405fdd03d23494a140c295bc96b`
  - Instruction Set → safety → Emergency Stop (ESTOP)
