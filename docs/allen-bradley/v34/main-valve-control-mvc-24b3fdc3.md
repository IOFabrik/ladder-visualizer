# Main Valve Control (MVC)

Logix Designer v34 · instruction

The Main Valve Control (MVC) instruction is used to control and monitor the main clutch or brake valve.

This instruction applies to the Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-3, table-4, table-5 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-3"></a>

### Operands — operands (table-3)

Language: shared or unspecified; form: unspecified; instruction: MVC.

| Operand | Data Type | Format | Description | Description |
| --- | --- | --- | --- | --- |
| MVC | MAIN_VALVE_CONTROL | tag | MVC structure | MVC structure |
| Feedback Type | BOOL | list item | This operand defines the feedback OFF and ON states for positive and negative feedback signals. | This operand defines the feedback OFF and ON states for positive and negative feedback signals. |
| Feedback Type | BOOL | list item | Positive (1) | OFF (0): Feedbacks OFF / Outputs OFF ON (1): Feedbacks ON / Outputs ON |
| Feedback Type | BOOL | list item | Negative (0) | OFF (0): Feedbacks ON / Outputs OFF ON (1): Feedbacks OFF / Outputs ON |
| Feedback Reaction Time | DINT | immediate | This operand specifies the amount of time that the instruction waits for Feedback 1 and Feedback 2 inputs to reflect the state of Output 1 and Output 2 as defined by the Feedback Type operand. The valid range is 5 to 1000 ms. | This operand specifies the amount of time that the instruction waits for Feedback 1 and Feedback 2 inputs to reflect the state of Output 1 and Output 2 as defined by the Feedback Type operand. The valid range is 5 to 1000 ms. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| MVC | unknown | unknown | unknown | not stated | — | — |
| Feedback Type | unknown | unknown | unknown | not stated | — | — |
| Feedback Reaction Time | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### Operands — operands (table-4)

Language: shared or unspecified; form: unspecified; instruction: MVC.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Actuate | BOOL | tag | This input energizes or de-energizes Output 1 and Output 2. OFF (0) - &gt; ON (1): Output 1 and Output 2 are energized if no faults exist. ON (1) - &gt; OFF (0) Output 1 and Output 2 are de-energized. |
| Feedback 1 | BOOL | tag | These inputs are constantly monitored to make sure that they reflect the state of Output 1 and Output 2. When Output 1 and Output 2 transition, these inputs must react within the Feedback Reaction Time. |
| Feedback 2 | BOOL | tag | These inputs are constantly monitored to make sure that they reflect the state of Output 1 and Output 2. When Output 1 and Output 2 transition, these inputs must react within the Feedback Reaction Time. |
| Input Status | BOOL | tag immediate | If instruction inputs are from a safety I/O module, this value is the status from the I/O module or modules (Connection Status or Combined Status). If instruction inputs are derived from internal logic, it is the application programmer’s responsibility to determine the conditions. ON (1): The inputs to this instruction are valid. OFF (0): The inputs to this instruction are invalid. |
| Output Status | BOOL | tag immediate | This input indicates the output status of the I/O module or modules used by this instruction. ON (1): The output module is operating properly. OFF (0): The output module is faulted. Instruction outputs are set their de-energized (safe) state. |
| Reset1 | BOOL | tag | This input clears the instruction faults provided the fault condition is not present. ON (1): The Fault Present and Fault Code outputs are reset. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Actuate | unknown | unknown | unknown | not stated | — | — |
| Feedback 1 | unknown | unknown | unknown | not stated | — | — |
| Feedback 2 | unknown | unknown | unknown | not stated | — | — |
| Input Status | unknown | unknown | unknown | not stated | — | — |
| Output Status | unknown | unknown | unknown | not stated | — | — |
| Reset1 | unknown | unknown | unknown | not stated | — | — |

<a id="table-5"></a>

### Operands — operands (table-5)

Language: shared or unspecified; form: unspecified; instruction: MVC.

| Operand | Data Type | Description |
| --- | --- | --- |
| Output 1 (01) | BOOL | A redundant pair, these outputs are used to control a press clutch or brake valve. The outputs are de-energized when the following occurs: A feedback fault occurs. Input Status or Output Status inputs turn OFf The normal operation of the instruction causes Output 1 and Output 2 to be de-energized as described in the timing diagram. |
| Output 2 (02) | BOOL | A redundant pair, these outputs are used to control a press clutch or brake valve. The outputs are de-energized when the following occurs: A feedback fault occurs. Input Status or Output Status inputs turn OFf The normal operation of the instruction causes Output 1 and Output 2 to be de-energized as described in the timing diagram. |
| Fault Present (FP) | BOOL | ON (1): A fault is present in the instruction. OFF (0): The instruction is operating normally. |
| Fault Code | DINT | This output indicates the type of fault that occurred. See the Fault Codes section below for the list of fault codes. This operand is not safety-related |
| Diagnostic Code | DINT | This output indicates the diagnostic status of the instruction. See the Diagnostic Codes section below for a list of diagnostic codes. This operand is not safety-related. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Output 1 (01) | unknown | unknown | unknown | not stated | — | — |
| Output 2 (02) | unknown | unknown | unknown | not stated | — | — |
| Fault Present (FP) | unknown | unknown | unknown | not stated | — | — |
| Fault Code | unknown | unknown | unknown | not stated | — | — |
| Diagnostic Code | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: The following table provides the operand used to configure the instruction. These operands cannot be changed at runtime.
- Shared / unspecified: The following table explains the instruction inputs. The inputs can be field device signals from input devices or be derived from the user logic.
- Shared / unspecified: 1 ISO 13849-1 stipulates instruction reset functions must occur on falling edge signals. To comply with ISO 13849-1 requirements, add this logic immediately before this instruction. Rename the ‘Reset_Signal’ tag in the example shown below to the reset signal tag name. Then use the OSF instruction Output Bit tag as the instruction’s reset source.
- Shared / unspecified: The following table explains the instruction outputs. The outputs can be field device signals or be derived from user logic.

## Related reference topics

- [Auxiliary Valve Control (AVC)](auxiliary-valve-control-avc-d220f743.md)
- [Maintenance Manual Valve Control (MMVC)](maintenance-manual-valve-control-mmvc-6129fa19.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14854.htm` — SHA-256 `8fdac04dd3346ea6d5b2cd81ace7a03c5b8007a7eb6dad297e9775ea590d2a32`
  - Instruction Set → Metal Form Instructions → Main Valve Control (MVC)
