# Maintenance Manual Valve Control (MMVC)

Logix Designer v38 · instruction

The Maintenance Manual Valve Control (MMVC) instruction is intended to drive a press valve manually during a maintenance operation.

This instruction applies to the Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1, table-2, table-3 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: MMVC.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| MMVC | MANUAL_VALVE_CONTROL | tag | MMVC structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| MMVC | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: MMVC.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Enable | BOOL | tag | This input is the instruction enable from mode switch. This instruction should be enabled in maintenance mode only. ON (1): The instruction is enabled. Output 1 can be energized after the Actuate input transitions from OFF (0) to ON (1) when the instruction is in the permissive state. OFF (0): The instruction is not enabled. Output 1 cannot be energized. |
| Keyswitch | BOOL | tag | This is the supervised keyswitch input for the instruction. ON: The instruction is activated. OFF: The instruction is not activated. Output 1 cannot be energized. |
| Bottom | BOOL | tag | This input indicates slide position. ON (1): The slide is at bottom-dead-center (BDC). OFF (0): The slide is not at BDC. Output 1 cannot be energized. |
| Flywheel Stopped | BOOL | tag | This input indicates whether or not the flywheel is stopped. This input must be ON (1) to allow manual valve control. ON (1): The flywheel is stopped. OFF (0): The flywheel is not stopped. |
| Safety Enable | BOOL | tag | This input represents the status of safety-related permissive devices such as E-stops, light curtains or safety gates. This input is optional on this instruction for extra protection if required for a particular application. ON (1): Indicates that permissive devices are actively guarding the danger zone and permits the energizing of Output 1. OFF (0): Indicates that permissive devices are no longer protecting the danger zone and prevents the energizing of Output 1. |
| Actuate | BOOL | tag | This input is the signal to manually actuate the valve, energizing or de-energizing Output 1. OFF (0) -&gt; ON (1): Output 1 is energized if the instruction is enabled, the Keyswitch input is activated, and no faults exist. ON (1) -&gt; OFF (0): Output 1 is de-energized. |
| Input Status | BOOL | immediate tag | If instruction inputs are from a safety I/O module, this is the status from the I/O module or modules (Connection Status or Combined Status). If instruction inputs are derived from internal logic, it is the application programmer’s responsibility to determine the conditions. ON (1): The inputs to this instruction are valid. OFF (0): The inputs to this instruction are invalid. |
| Output Status | BOOL | immediate tag | This input indicates the output status of the I/O module connected to this instruction. ON (1): The output module is operating properly. OFF (0): The output module is faulted or offline. Instruction outputs are set their safe state. |
| Reset1 | BOOL | tag | This input clears the instruction faults provided the fault condition is not present. ON (1): The Fault Present and Fault Code outputs are reset. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Enable | unknown | unknown | unknown | not stated | — | — |
| Keyswitch | unknown | unknown | unknown | not stated | — | — |
| Bottom | unknown | unknown | unknown | not stated | — | — |
| Flywheel Stopped | unknown | unknown | unknown | not stated | — | — |
| Safety Enable | unknown | unknown | unknown | not stated | — | — |
| Actuate | unknown | unknown | unknown | not stated | — | — |
| Input Status | unknown | unknown | unknown | not stated | — | — |
| Output Status | unknown | unknown | unknown | not stated | — | — |
| Reset1 | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Operands — operands (table-3)

Language: shared or unspecified; form: unspecified; instruction: MMVC.

| Operand | Data Type | Description |
| --- | --- | --- |
| Output 1 (01) | BOOL | This output manually controls a valve. The output is de-energized when: The Enable input transitions from ON (1) to OFF (0). The Keyswitch input transitions from ON (1) to OFF (0). The Bottom input transitions from ON (1) to OFF (0), indicating the slide has left bottom-dead-center. The Flywheel Stopped input transitions from ON (1) to OFF (0), indicating flywheel motion. The Safety Enable input transitions from ON (1) to OFF (0). The Input Status or Output Status inputs have turned OFF (0). The Actuate input transitions from ON (1) to OFF (0). |
| Fault Present (FP) | BOOL | ON (1): A fault is present in the instruction. OFF (0): The instruction is operating normally. |
| Fault Code | DINT | This output indicates the type of fault that occurred. See the MMVC Fault Codes section for a list of fault codes. This operand is not safety-related. |
| Diagnostic Code | DINT | This output indicates the diagnostic status of the instruction. See the MMVC Diagnostic Codes section below for a list of diagnostic codes. This operand is not safety-related. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Output 1 (01) | unknown | unknown | unknown | not stated | — | — |
| Fault Present (FP) | unknown | unknown | unknown | not stated | — | — |
| Fault Code | unknown | unknown | unknown | not stated | — | — |
| Diagnostic Code | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Structure operands are shared by multiple instructions.
- Shared / unspecified: The following table provides the operands used to configure the instruction. These operands cannot be changed at runtime.
- Shared / unspecified: The following table explains the instruction inputs. The inputs may be field device signals from input devices or derived from user logic.
- Shared / unspecified: 1 ISO 13849-1 stipulates instruction reset functions must occur on falling edge signals. To comply with ISO 13849-1 requirements, add this logic immediately before this instruction. Rename the ‘Reset_Signal’ tag in the example shown below to the reset signal tag name. Then use the OSF instruction Output Bit tag as the instruction’s reset source.
- Shared / unspecified: The following table explains the instruction outputs. The outputs may be field device signals or derived from user logic.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/metalforms/mmvc.html` — SHA-256 `65f879ceb3ad441b8124d08df29f083502da0b96703bbefdf440d523514edbd3`
  - Instruction Set → metalforms → Maintenance Manual Valve Control (MMVC)
