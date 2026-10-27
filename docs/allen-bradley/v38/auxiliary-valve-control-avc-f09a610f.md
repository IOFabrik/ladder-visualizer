# Auxiliary Valve Control (AVC)

Logix Designer v38 · instruction

The Auxiliary Valve Control (AVC) instruction controls an auxiliary valve that is used with the main clutch or brake valves of a press.

This instruction applies to the Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in Structured Text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1, table-2, table-3 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: AVC.

| Operand | Data Type | Format | Description | Description |
| --- | --- | --- | --- | --- |
| AVC | AUX_VALVE_CONTROL | tag | AVC structure | AVC structure |
| Feedback Type | BOOL | Drop Down | This operand defines feedback OFF and ON states for positive and negative feedback. | This operand defines feedback OFF and ON states for positive and negative feedback. |
| Feedback Type | BOOL | Drop Down | Positive (1) | OFF (0): Output 1 OFF, Feedback 1 OFF. ON (1): Output 1 ON, Feedback 1 ON. |
| Feedback Type | BOOL | Drop Down | Negative (0) | OFF (0): Output 1 OFF, Feedback 1 ON. ON (1): Output 1 ON, Feedback 1 OFF. |
| Feedback Reaction Time | DINT | immediate | This operand specifies the amount of time that the instruction waits for the Feedback 1 input to reflect the state of Output 1 as defined by the Feedback Type operand. The valid range is 5 to 1000 ms | This operand specifies the amount of time that the instruction waits for the Feedback 1 input to reflect the state of Output 1 as defined by the Feedback Type operand. The valid range is 5 to 1000 ms |
| Delay Type | BOOL | name | This operand specifies where the auxiliary valve delay is to occur. See the timing diagrams below for details. ON (1): The delay occurs when the Actuate input transitions from OFF (0) to ON (1). OFF (0): The delay occurs when the Actuate input transitions from ON (1) to OFF (0). | This operand specifies where the auxiliary valve delay is to occur. See the timing diagrams below for details. ON (1): The delay occurs when the Actuate input transitions from OFF (0) to ON (1). OFF (0): The delay occurs when the Actuate input transitions from ON (1) to OFF (0). |
| Delay Time | DINT | immediate | This operand defines the time delay. The valid range is 5 to 2000 ms. | This operand defines the time delay. The valid range is 5 to 2000 ms. |
| Output Follows Actuate | BOOL | name | This operand specifies how the auxiliary valve reacts to the Actuate input. See the timing diagrams below for details. True: Output 1 changes state following the Actuate input. False: Output 1 changes state opposite to the Actuate input. | This operand specifies how the auxiliary valve reacts to the Actuate input. See the timing diagrams below for details. True: Output 1 changes state following the Actuate input. False: Output 1 changes state opposite to the Actuate input. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| AVC | unknown | unknown | unknown | not stated | — | — |
| Feedback Type | unknown | unknown | unknown | not stated | — | — |
| Feedback Reaction Time | unknown | unknown | unknown | not stated | — | — |
| Delay Type | unknown | unknown | unknown | not stated | — | — |
| Delay Time | unknown | unknown | unknown | not stated | — | — |
| Output Follows Actuate | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: AVC.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Actuate | BOOL | tag | This input is the signal to actuate the valve. A change in state on this input causes Output 1 (the auxiliary valve) to react depending on the how the instruction is configured. See the timing diagrams below for more information. ON (1): Output 1 energizes as specified by the Delay Type and Output Follows Actuate inputs. OFF (0): Output 1 de-energizes as specified by the Delay Type and Output Follows Actuate inputs. |
| Delay Enable | BOOL | tag | This input indicates whether auxiliary valve delays are currently enabled. It can be used to temporarily disable auxiliary valve delays. If a delay of the auxiliary valve is not desired during any part of press operation, this input can be set to OFF (0). ON (1): Delays are currently allowed. OFF (0): Delays are not currently allowed and the auxiliary valve reacts immediately. |
| Feedback 1 | BOOL | tag | This input is constantly monitored to make sure that it reflects Output 1. When Output 1 transitions, this input must react within the configured Feedback Reaction Time. |
| Input Status | BOOL | tag immediate | If instruction inputs are from a safety I/O module, this value is the status from the I/O module or modules (Connection Status or Combined Status). If instruction inputs are derived from internal logic, it is the application programmer’s responsibility to determine the conditions. ON (1): The inputs to this instruction are valid. OFF (0): The inputs to this instruction are invalid. |
| Output Status | BOOL | tag immediate | This input indicates the output status of the I/O module connected to this instruction. ON (1): The output module is operating properly. OFF (0): The output module is faulted or offline. Instruction outputs are set their safe state. |
| Reset(1) | BOOL | tag immediate | This input clears instruction faults provided the fault condition is not present. ON (1): The Fault Present and Fault Code outputs are reset. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Actuate | unknown | unknown | unknown | not stated | — | — |
| Delay Enable | unknown | unknown | unknown | not stated | — | — |
| Feedback 1 | unknown | unknown | unknown | not stated | — | — |
| Input Status | unknown | unknown | unknown | not stated | — | — |
| Output Status | unknown | unknown | unknown | not stated | — | — |
| Reset(1) | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Operands — operands (table-3)

Language: shared or unspecified; form: unspecified; instruction: AVC.

| Name | Data Type | Description |
| --- | --- | --- |
| Output 1 (01) | BOOL | This output is used to control an auxiliary valve. Output 1 is de-energized when: A valve feedback fault occurs as described in the Auxiliary Valve Feedback Fault section below. Input Status or Output Status inputs turn OFF (0). The normal operation of the instruction causes Output 1 to be de-energized as described in the timing diagrams starting in the Normal Auxiliary Valve Reaction (Delay Type = On) section below. |
| Fault Present (FP) | BOOL | ON (1): A fault is present in the instruction. OFF (0): The instruction is operating normally. |
| Fault Code | DINT | This output indicates the type of fault that occurred. See the AVC Fault Codes section below for a list of fault codes. This operand is not safety-related. |
| Diagnostic Code | Integer | This output indicates the diagnostic status of the instruction. See the AVC – Diagnostic Codes below for a list of diagnostic codes. This operand is not safety-related. |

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
- Shared / unspecified: (1) ISO 13849-1 stipulates instruction reset functions must occur on falling edge signals. To comply with ISO 13849-1 requirements, add this logic immediately before this instruction.
- Shared / unspecified: Rename the “Reset_Signal” tag in this example to the reset signal tagname. Then use the OSF instruction Output Bit tag as the instruction’s reset source.
- Shared / unspecified: The following table explains the instruction outputs. The outputs may be field device signals, or may be derived from user logic.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/metalforms/auxiliary-valve-control--avc-.html` — SHA-256 `820eabf856bfc8b30f9e820b8050d3e6f73be0740c9a197190e95c00d0f5965b`
  - Instruction Set → metalforms → Auxiliary Valve Control (AVC)
