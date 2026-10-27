# Two Hand Run Station Enhanced (THRSe)

Logix Designer v38 · instruction

Use this instruction to monitor the inputs of a Two-hand Run Station.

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

Language: shared or unspecified; form: unspecified; instruction: THRSe.

| Operand | Data Type | Description |
| --- | --- | --- |
| THRSe | THRS_ENHANCED | This parameter is a backing tag that maintains important execution information for each usage of this instruction. For examples of incorrect backing tag usages, see Backing tag usages that can cause unexpected operation. |
| Discrepancy Time | DINT | The amount of time that the instruction lets the normally-open and normally-closed button contacts be inconsistent before generating a fault. The inconsistent state occurs when the normally-open contact and the normally-closed contact have the same logical value; that is, both are ON (1) or both are OFF (0). The valid range is 100 to 3000 ms. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| THRSe | unknown | unknown | unknown | not stated | — | — |
| Discrepancy Time | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: THRSe.

| Operand | Data Type | Description |
| --- | --- | --- |
| Enable | BOOL | ON (1): The device is enabled. Output 1 is energized when both buttons are pressed within 500 ms of one another. OFF (0): The device is disabled. Output 1 stays de-energized. |
| Disconnected | BOOL | This input indicates whether the run station is disconnected. When this input is ON (1) and all of the button inputs (Right Button Normally Open, Right Button Normally Closed, Left Button Normally Open, Left Button Normally Closed) are OFF (0), the Station Bypassed output turns ON (1). ON (1): The run station is disconnected. Output 1 cannot be energized. OFF (0): The run station is not disconnected. Output 1 may be energized. |
| Right Button Normally Open1 | BOOL | This is the normally-open contact for the right button. |
| Right Button Normally Closed1 | BOOL | This is the normally-closed contact for the right button. |
| Left Button Normally Open1 | BOOL | This is the normally-open contact for the left button. |
| Left Button Normally Closed1 | BOOL | This is the normally-closed contact for the left button. |
| Input Status | BOOL | If the instruction inputs are from a safety I/O module, this value is the status from the I/O module or modules (Connection Status or Combined Status). If instruction inputs are derived from internal logic, it is the application programmer's responsibility to determine the conditions. ON (1): The inputs to this instruction are valid. OFF (0): The inputs to this instruction are invalid. |
| Reset2 | BOOL | This input clears instruction and circuit faults provided the fault condition is not present. OFF (0) -&gt; ON (1): The Fault Present and Fault Code outputs are reset. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Enable | unknown | unknown | unknown | not stated | — | — |
| Disconnected | unknown | unknown | unknown | not stated | — | — |
| Right Button Normally Open1 | unknown | unknown | unknown | not stated | — | — |
| Right Button Normally Closed1 | unknown | unknown | unknown | not stated | — | — |
| Left Button Normally Open1 | unknown | unknown | unknown | not stated | — | — |
| Left Button Normally Closed1 | unknown | unknown | unknown | not stated | — | — |
| Input Status | unknown | unknown | unknown | not stated | — | — |
| Reset2 | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Operands — operands (table-3)

Language: shared or unspecified; form: unspecified; instruction: THRSe.

| Operand | Data Type | Description |
| --- | --- | --- |
| Output 1 (O1) | BOOL | This output is energized when the run station is enabled and connected, and both buttons are pressed within 500 ms of one another. Output 1 is de-energized when one or more of the following occurs: The right or the left button is released, or any one of the four contacts transitions to the safe state. The Input Status input turns OFF (0), which indicates the inputs have become invalid. The Enable input turns OFF (0). The Disconnected input turns ON (1). |
| Buttons Released (BR) | BOOL | This output is ON (1) when both buttons are released, the run station is connected and enabled, and no faults are present. |
| Station Bypassed (SB) | BOOL | This output is ON (1) when the run station has been properly disconnected and no faults are present. See the Disconnecting the Two-hand Run Station section. |
| Fault Present (FP) | BOOL | ON (1): A fault is present in the instruction. OFF (0): The instruction is operating normally. |
| Fault Code | DINT | This output indicates the type of fault that occurred. See the Fault Codes section below for the list of fault codes. This parameter is not safety-related. |
| Diagnostic Code | DINT | This output indicates the diagnostic status of the instruction. See the Diagnostic Codes section below for a list of diagnostic codes. This parameter is not safety-related. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Output 1 (O1) | unknown | unknown | unknown | not stated | — | — |
| Buttons Released (BR) | unknown | unknown | unknown | not stated | — | — |
| Station Bypassed (SB) | unknown | unknown | unknown | not stated | — | — |
| Fault Present (FP) | unknown | unknown | unknown | not stated | — | — |
| Fault Code | unknown | unknown | unknown | not stated | — | — |
| Diagnostic Code | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Backing tag members are written to.
- Shared / unspecified: Backing tags are shared by multiple instruction invocations.
- Shared / unspecified: Backing tag members are passed as parameters to an instruction controlled by the same backing tag.
- Shared / unspecified: The backing tag .EnableIn member is referenced anywhere in the program. .EnableIn is a parameter that represents rung state into an instruction and is only intended for internal use.
- Shared / unspecified: For examples of these incorrect backing tag usages, seeBacking tag usages that can cause unexpected operation.
- Shared / unspecified: The following table provides the parameter used to configure the instruction. This parameter cannot be changed at runtime.
- Shared / unspecified: The following table provides the input parameters for the instruction.
- Shared / unspecified: 1 If this input is from a Guard I/O input module, make sure that the input is configured as single, not Equivalent or Complementary.
- Shared / unspecified: 2Some safety standards require monitoring the transition of the reset input. When the reset is used to reset a safety function, additional logic may be required to verify a transition of the reset input from High-to-Low or Low-to-High.
- Shared / unspecified: The following table provides the output parameters for the instruction.
- Shared / unspecified: To energize the Station Bypassed output (disconnect the Two-hand Run Station), the Disconnected input must be ON (1), and all the button inputs must be OFF (0).
- Shared / unspecified: If a fault occurs while disconnecting the Two-hand Run Station, trigger a reset after the inputs are in the correct state.
- Shared / unspecified: To de-energize the Station Bypassed output (connect the Two-hand Run Station), the Disconnected input must be OFF (0), and the button inputs must be in the release safe state.
- Shared / unspecified: If a fault occurs while connecting the Two-hand Run Station, trigger a reset after the inputs are in the correct state.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/safety/two-hand-run-station-enhanced--thrse-.html` — SHA-256 `0432b56b5f41e115344e2f8b13c84ea0d2e3c0d406571b303109f9ed3dfa03ee`
  - Instruction Set → safety → Two Hand Run Station Enhanced (THRSe)
