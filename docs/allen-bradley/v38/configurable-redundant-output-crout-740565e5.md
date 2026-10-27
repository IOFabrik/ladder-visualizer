# Configurable Redundant Output (CROUT)

Logix Designer v38 · instruction

The Configurable Redundant Output instruction controls and monitors redundant outputs.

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

Language: shared or unspecified; form: unspecified; instruction: CROUT.

| Operand | Data type | Format | Description | Description |
| --- | --- | --- | --- | --- |
| CROUT | CONFIGURABLE_ROUT | tag | CROUT structure | CROUT structure |
| Feedback Type | BOOL | Drop-down | This operand defines the feedback ON and OFF states. | This operand defines the feedback ON and OFF states. |
|  |  |  | Positive (1) | ON (1): Feedback 1 ON, Output 1 ON. OFF (0): Feedback 1 OFF, Output 1 OFF. |
|  |  |  | Negative (0) | ON (1): Feedback 1 OFF, Output 1 ON. OFF (0): Feedback 1 ON, Output 1 OFF. |
| Feedback Reaction Time | DINT | immediate | This operand specifies the amount of time that the instruction waits for Feedback 1 and Feedback 2 to reflect the state of Output 1 and Output 2 as specified by the configured Feedback Type. The valid range is 5 to 1000 ms. | This operand specifies the amount of time that the instruction waits for Feedback 1 and Feedback 2 to reflect the state of Output 1 and Output 2 as specified by the configured Feedback Type. The valid range is 5 to 1000 ms. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| CROUT | unknown | unknown | unknown | not stated | — | — |
| Feedback Type | unknown | unknown | unknown | not stated | — | — |
| Feedback Reaction Time | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: CROUT.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Actuate | BOOL | tag | This input energizes or de-energizes Output 1 and Output 2. ON (1): Output 1 and Output 2 are energized if no faults exist. OFF (0): Output 1 and Output 2 are de-energized. |
| Feedback 1 | BOOL | tag | This input is constantly monitored to make sure that it reflects the state of Output 1. When Output 1 transitions, this input must detect the transition within the Feedback Reaction Time. |
| Feedback 2 | BOOL | tag | This input is constantly monitored to make sure that it reflects the state of Output 2. When Output 2 transitions, this input must detect the transition within the Feedback Reaction Time. |
| Input Status | BOOL | tag immediate | If instruction inputs are from a safety I/O module, this is the status from the I/O module or modules (Connection Status or Combined Status). If instruction inputs are derived from internal logic, it is the application programmer’s responsibility to determine the conditions. ON (1): The inputs to this instruction are valid. OFF (0): The inputs to this instruction are invalid. |
| Output Status | BOOL | tag immediate | This input indicates the output status of the I/O module or modules used by this instruction. ON (1): The I/O connection and the I/O module are operational. OFF (0): The module has a fault or the connection to the module has been lost. |
| Reset1 | BOOL | tag | This input clears the instruction faults provided the fault condition is not present. OFF (0) -&gt; ON (1): The FP and Fault Code outputs are reset. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Actuate | unknown | unknown | unknown | not stated | — | — |
| Feedback 1 | unknown | unknown | unknown | not stated | — | — |
| Feedback 2 | unknown | unknown | unknown | not stated | — | — |
| Input Status | unknown | unknown | unknown | not stated | — | — |
| Output Status | unknown | unknown | unknown | not stated | — | — |
| Reset1 | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Operands — operands (table-3)

Language: shared or unspecified; form: unspecified; instruction: CROUT.

| Operand | Data Type | Description |
| --- | --- | --- |
| Output 1 (01) | BOOL | This output is used to control one channel of a two channel output device. Output 1 is de-energized when 1 or more of the following occurs: A feedback fault occurs. Input Status or Output Status inputs become invalid (OFF = 0). The Actuate input turns OFF (0). |
| Output 2 (02) | BOOL | This output is used to control one channel of a two channel output device. Output 2 is de-energized when 1 or more of the following occurs: A feedback fault occurs. Input Status or Output Status inputs become invalid (OFF = 0). The Actuate input turns OFF (0). |
| Fault Present (FP) | BOOL | ON (1): A fault is present in the instruction. OFF (0): The instruction is operating normally. |
| Fault Code | DINT | This output indicates the type of fault that occurred. See the Fault Codes section below for the list of fault codes. This parameter is not safety-related. |
| Diagnostic Code | DINT | This output indicates the diagnostic status of the instruction. See the Diagnostic Codes section below for a list of diagnostic codes. This parameter is not safety-related. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Output 1 (01) | unknown | unknown | unknown | not stated | — | — |
| Output 2 (02) | unknown | unknown | unknown | not stated | — | — |
| Fault Present (FP) | unknown | unknown | unknown | not stated | — | — |
| Fault Code | unknown | unknown | unknown | not stated | — | — |
| Diagnostic Code | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Backing tag members are written to.
- Shared / unspecified: Backing tags are shared by multiple instruction invocations.
- Shared / unspecified: Backing tag members are passed as parameters to an instruction controlled by the same backing tag.
- Shared / unspecified: The backing tag .EnableIn member is referenced anywhere in the program. .EnableIn is a parameter that represents rung state into an instruction and is only intended for internal use.
- Shared / unspecified: For examples of these incorrect backing tag usages, seeBacking tag usages that can cause unexpected operation.
- Shared / unspecified: This table provides the operands used to configure the instruction. These operands cannot be changed at runtime.
- Shared / unspecified: The following table explains the instruction inputs.
- Shared / unspecified: 1Some safety standards require monitoring the transition of the reset input. When the reset is used to reset a safety function, additional logic may be required to verify a transition of the reset input from High-to-Low or Low-to-High.
- Shared / unspecified: The following table explains the instruction outputs.
- Shared / unspecified: This timing diagram shows normal operation of this instruction to control dual channel outputs when the Feedback Type is Positive. Outputs 1 and 2 are energized at (A) when the Actuate input turns ON (1). Both feedback inputs react before the Feedback Reaction timer has expired, so Output 1 and Output 2 remain energized in steady state at (B). Outputs 1 and 2 are de-energized at (C) when the Actuate input turns OFF (0). At (D), both feedback inputs react before the Feedback Reaction timer has expired, so Output 1 and Output 2 remain de-energized in steady state.
- Shared / unspecified: A feedback fault can occur when either Feedback 1 or Feedback 2 fails to correctly reflect the state of Output 1 and Output 2. The Feedback Type is configured as Positive in this diagram example. Output 1 and Output 2 are energized at (A), but at (B), Feedback 2 has not turned ON (1) before the Feedback Reaction timer expires, generating a feedback fault. The fault cannot be cleared at (C), because Feedback 1 and Feedback 2 do not yet reflect the state of Output 1 and Output 2. The fault is cleared at (D) when the Reset input turns ON (1) and both Feedback 1 and Feedback 2 are OFF (0), correctly reflecting the state of Output and Output 2.
- Shared / unspecified: When the instruction is executed on a false rung, all instruction outputs are de-energized.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/safety/configurable-redundant-output--crout-.html` — SHA-256 `372e9c03c8ccd7949c13400fcc262e7f17cbfcd9c56c13fbe592ec7a11942f8a`
  - Instruction Set → safety → Configurable Redundant Output (CROUT)
