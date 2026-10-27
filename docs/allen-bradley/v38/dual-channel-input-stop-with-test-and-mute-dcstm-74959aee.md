# Dual Channel Input Stop with Test and Mute (DCSTM)

Logix Designer v38 · instruction

The Dual Channel Input Stop with Test and Mute (DCSTM) instruction monitors dual-input safety devices whose main function is to stop safely, for example, an E-stop, light curtain, or safety gate.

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

Language: shared or unspecified; form: unspecified; instruction: DCSTM.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| DCSTM | DCI_STOP_TEST_MUTE | tag | DCSTM structure |
| Safety Function | DINT | list item | This operand provides a text name for how this instruction is being used. Choices include area scanner (3), safety mat (4), light curtain (2), and user-defined (100). This operand does not affect instruction behavior. It is for information/documentation purposes only. |
| Input Type | DINT | list item | This operand selects input channel behavior. Equivalent - Active High (0): Inputs are in the active state when Channel A and Channel B inputs are 1. Complementary (2): Inputs are in the active state when Channel A is 1 and Channel B is 0. |
| Discrepancy Time (ms) | DINT | immediate | The amount of time that the inputs can be in an inconsistent state before an instruction fault is generated. The inconsistent state depends on the Input Type. Equivalent: Inconsistent state is when: Channel A = 0 and Channel B =1, or Channel A =1 and Channel B =0 Complementary: Inconsistent state is when: Channel A = 0 and Channel B =0, or Channel A =1 and Channel B =1 The range is 5...3000 ms. |
| Restart Type | BOOL | list item | This input configures Output 1 for either manual or automatic restart. Manual (0): - A transition of the reset input from OFF (0) to ON (1), while all of the Output 1 enabling conditions are met, is required to energize Output 1 Automatic (1): - Output 1 is energized 50 ms after all of the enabling conditions are met. Important: Automatic restart may only be used in application situations where no unsafe conditions can occur as a result of its use, or the reset function is being performed elsewhere in the safety circuit (for example, output function). |
| Cold Start Type | BOOL | list item | This operand specifies the Output 1 behavior when applying controller power or mode change to Run. Manual (0): - Output 1 is not energized when the Input Status becomes valid or when the Input Status fault is cleared. (The device must be tested before Output 1 can be energized.) Automatic (1): - Output 1 is energized immediately when the Input Status becomes valid or when the Input Status fault is cleared and both inputs are in their active state. |
| Test Type | DINT | list item | The operand defines which type of test occurs when Test Request transitions from ON (1) to OFF (0). None (0): - Turns the testing feature OFF (0). Manual (1): - Output 1 is de-energized immediately when Test Request input transitions from ON (1) to OFF (0). The Test Command output is energized until a functional test is carried out, such as an open and close safety gate, break and clear light curtain, and reset actions are carried out depending on the setting of the Restart Type operand. Active (2): - Output 1 remains energized when the Test Request input transitions from ON (1) to OFF (0) and the Test Command output is energized, which should force an automatic test of the safety device. For example, a light curtain that has test capability. If the Channel A and Channel B outputs correctly transition to the safe state and back to the active state before Test Time expires, the Test Command output is de-energized and the safety device continues normal operation. If the safety inputs do not correctly transition before Test Time expires, Output 1 is de-energized immediately and a fault is generated. |
| Test Time | DINT | immediate | The maximum time for an active test to complete. If the test does not complete within this time, a fault is generated. Refer to the Test Type operand for more information. Important: This time cannot exceed 150 ms for type-2 light curtains as specified by EN-61496-1. The valid range is 5...1000 ms. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| DCSTM | unknown | unknown | unknown | not stated | — | — |
| Safety Function | unknown | unknown | unknown | not stated | — | — |
| Input Type | unknown | unknown | unknown | not stated | — | — |
| Discrepancy Time (ms) | unknown | unknown | unknown | not stated | — | — |
| Restart Type | unknown | unknown | unknown | not stated | — | — |
| Cold Start Type | unknown | unknown | unknown | not stated | — | — |
| Test Type | unknown | unknown | unknown | not stated | — | — |
| Test Time | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: DCSTM.

| Operand | DataType | Format | Description |
| --- | --- | --- | --- |
| Channel A1 | BOOL | tag | This input is one of the two safety inputs to the instruction. |
| Channel B1 | BOOL | tag | This input is one of the two safety inputs to the instruction. |
| Test Request | BOOL | tag | This signal forces a functional test to occur. See the Test Type operand for more information. ON (1) -&gt; OFF (0): Triggers a functional test. |
| Mute | BOOL | tag | This input is used to mute the safety device. OFF (0): Mute is not activated. ON (1): Mute is activated. The Muting Lamp output is energized and Output 1 is not de-energized when the safety device is tripped (Channel A or Channel B enters the safe state). |
| Muting Lamp Status | BOOL | tag immediate | This is the status of the muting lamp. If this status is not valid, Output 1 is de-energized immediately and a fault is generated. OFF (0): The Muting Lamp Status is invalid. A fault is generated. ON (1): The Muting Lamp Status is valid. |
| Input Status | BOOL | tag immediate | If instruction inputs are from a safety I/O module, this is the status from the I/O module (Connection Status or Combined Status). If instruction inputs are derived from internal logic, it is the application programmer’s responsibility to determine the conditions. ON (1): The inputs to this instruction are valid. OFF (0): The inputs to this instruction are invalid. |
| Reset2 | BOOL | tag | If Restart Type = Manual, this input is used to energize Output 1 once Channel A and Channel B are both in the active state. If Restart Type = Automatic, this input is not used to energize Output 1. This input clears instruction and circuit faults provided the fault condition is not present. OFF (0) -&gt; ON (1): The FP (Fault Present) and Fault Code outputs are reset. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Channel A1 | unknown | unknown | unknown | not stated | — | — |
| Channel B1 | unknown | unknown | unknown | not stated | — | — |
| Test Request | unknown | unknown | unknown | not stated | — | — |
| Mute | unknown | unknown | unknown | not stated | — | — |
| Muting Lamp Status | unknown | unknown | unknown | not stated | — | — |
| Input Status | unknown | unknown | unknown | not stated | — | — |
| Reset2 | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Operands — operands (table-3)

Language: shared or unspecified; form: unspecified; instruction: DCSTM.

| Operand | Data Type | Description |
| --- | --- | --- |
| Output 1 (O1) | BOOL | This output is energized when the input conditions have been satisfied. The output becomes de-energized when: Either Channel A or Channel B transitions to the safe state. The Input Status input is OFF (0). A manual test is requested (Test Request turns OFF (0) when Test Type = Manual). An Active Test fault occurs (the Active Test does not complete within the Active Test Time). The Mute input transitions from ON (1) to OFF (0) when Channel A or Channel B is in the safe state. The Muting Lamp Status input is OFF (0). |
| Test Command (TC) | BOOL | If Test Type = Manual, this output is energized when a manual functional test must be carried out. If Test Type = Active, this output is energized to notify a safety device, such as light curtain, that an automatic test should be carried out. |
| Muting Lamp (ML) | BOOL | This output is intended to drive a muting lamp1. The status of the muting lamp should be fed into the Muting Lamp Status input. ON (1): Muting is currently active. The Muting Lamp is turned ON (1). OFF (0): Muting is not currently active. |
| Safe state (SS) | BOOL | This output turns ON (1) when the inputs are in a safe state regardless of whether the instruction is muted or not. ON (1): The inputs are currently in the safe state OFF (0): The inputs are not currently in the safe state. |
| Fault Present (FP) | BOOL | ON (1): A fault is present in the instruction. OFF (0): This instruction is operating normally. |
| Fault Code | DINT | This output indicates the type of fault that occurred. See the Fault Codes section for a list of fault codes. This operand is not safety-related. |
| Diagnostic Code | DINT | This output indicates the diagnostic status of the instruction. See the Diagnostic Codes section for a list of diagnostic codes. This operand is not safety-related. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Output 1 (O1) | unknown | unknown | unknown | not stated | — | — |
| Test Command (TC) | unknown | unknown | unknown | not stated | — | — |
| Muting Lamp (ML) | unknown | unknown | unknown | not stated | — | — |
| Safe state (SS) | unknown | unknown | unknown | not stated | — | — |
| Fault Present (FP) | unknown | unknown | unknown | not stated | — | — |
| Fault Code | unknown | unknown | unknown | not stated | — | — |
| Diagnostic Code | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: The DCSTM instruction requires its first operand be an instance of the DCI_STOP_TEST_MUTE data type.
- Shared / unspecified: Backing tag members are written to.
- Shared / unspecified: Backing tags are shared by multiple instruction invocations.
- Shared / unspecified: Backing tag members are passed as parameters to an instruction controlled by the same backing tag.
- Shared / unspecified: The backing tag .EnableIn member is referenced anywhere in the program. .EnableIn is a parameter that represents rung state into an instruction and is only intended for internal use.
- Shared / unspecified: For examples of these incorrect backing tag usages, seeBacking tag usages that can cause unexpected operation.
- Shared / unspecified: The following table provides the operands that are used to configure the instruction. These operands cannot be changed at runtime.
- Shared / unspecified: The following table explains instruction inputs. The inputs may be field device signals from input devices or derived from user logic.
- Shared / unspecified: 1 If this input is from a Guard I/O input module, make sure that the input is configured as single, not Equivalent or Complementary.
- Shared / unspecified: 2Some safety standards require monitoring the transition of the reset input. When the reset is used to reset a safety function, additional logic may be required to verify a transition of the reset input from High-to-Low or Low-to-High.
- Shared / unspecified: This table explains instruction outputs. The outputs may be external tags (safety output modules) or internal tags for use in other logic routines.
- Shared / unspecified: 1 Guard I/O module test outputs that are configured for muting can be used for this purpose.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/safety/dcstm.html` — SHA-256 `63b9b4b3cef4d8e50799b7137319d65556c6a9374eea0f6075822784505f3c27`
  - Instruction Set → safety → Dual Channel Input Stop with Test and Mute (DCSTM)
