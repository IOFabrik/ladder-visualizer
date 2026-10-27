# Dual Channel Input Stop with Test (DCST)

Logix Designer v34 · instruction

The Dual-Channel Input Stop with Test instruction monitors dual-input safety devices whose main function is to stop a machine safely, for example, an E-stop, light curtain, or safety gate.

This instruction applies to the Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-4, table-5, table-6 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-4"></a>

### Operands — operands (table-4)

Language: shared or unspecified; form: unspecified; instruction: DCST.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| DCST | DCI_STOP_TEST | tag | DCST structure |
| Safety Function | DINT | list item | This operand provides a text name for how this instruction is being used. Choices include E-stop, safety gate, light curtain, area scanner, safety mat, cable (rope) pull switch, and user-defined. This operand does not affect instruction behavior. It is for information/documentation purposes only. |
| Input Type | DINT | list item | This operand selects input channel behavior. Equivalent - Active High (0): Inputs are in the active state when Channel A and Channel B inputs are 1. Complementary (2): Inputs are in the active state when Channel A is 1 and Channel B is 0. |
| Discrepancy Time (ms) | DINT | immediate | The amount of time that the inputs can be in an inconsistent state before an instruction fault is generated. The inconsistent state depends on the Input Type. Equivalent: Inconsistent state is when: Channel A = 0 and Channel B =1, or Channel A =1 and Channel B =0 Complementary: Inconsistent state is when: Channel A = 0 and Channel B =0, or Channel A =1 and Channel B =1 The range is 5...3000 ms. |
| Restart Type | BOOL | immediate | This input configures Output 1 for either manual or automatic restart. Manual (0): - A transition of the reset input from OFF (0) to ON (1), while all of the Output 1 enabling conditions are met, is required to energize Output 1 Automatic (1): - Output 1 is energized 50 ms after all of the enabling conditions are met. Important: Automatic restart may only be used in application situations where no unsafe conditions can occur as a result of its use, or the reset function is being performed elsewhere in the safety circuit (for example, output function). |
| Cold Start Type | BOOL | list item | This operand specifies the Output 1 behavior when applying controller power or mode change to Run. Manual (0): - Output 1 is not energized when the Input Status becomes valid or when the Input Status fault is cleared. (The device must be tested before Output 1 can be energized.) Automatic (1): - Output 1 is energized immediately when the Input Status becomes valid or when the Input Status fault is cleared and both inputs are in their active state. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| DCST | unknown | unknown | unknown | not stated | — | — |
| Safety Function | unknown | unknown | unknown | not stated | — | — |
| Input Type | unknown | unknown | unknown | not stated | — | — |
| Discrepancy Time (ms) | unknown | unknown | unknown | not stated | — | — |
| Restart Type | unknown | unknown | unknown | not stated | — | — |
| Cold Start Type | unknown | unknown | unknown | not stated | — | — |

<a id="table-5"></a>

### Operands — operands (table-5)

Language: shared or unspecified; form: unspecified; instruction: DCST.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Channel A1 | BOOL | tag | This input is one of the two safety inputs to the instruction. |
| Channel B1 | BOOL | tag | This input is one of the two safety inputs to the instruction. |
| Test Request | BOOL | tag | This signal forces a functional test to occur. ON (1) -&gt; OFF (0): Triggers a functional test. Output 1 is de-energized and the Test Command output is energized, which prompts for a functional test to be performed. The functional test is complete and the Test Command output is de-energized when Channel A and Channel B go to the safe state. |
| Input Status | BOOL | immediate tag | If instruction inputs are from a safety I/O module, this is the status from the I/O module (Connection Status or Combined Status). If instruction inputs are derived from internal logic, it is the application programmer’s responsibility to determine the conditions. ON (1): The inputs to this instruction are valid. OFF (0): The inputs to this instruction are invalid. |
| Reset2 | BOOL | tag | If Restart Type = Manual, this input is used to energize Output 1 once Channel A and Channel B are both in the active state. If Restart Type = Automatic, this input is used to energize Output 1. This input clears instruction and circuit faults provided the fault condition is not present. OFF (0) -&gt; ON (1): The FP (Fault Present) and Fault Code outputs are reset. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Channel A1 | unknown | unknown | unknown | not stated | — | — |
| Channel B1 | unknown | unknown | unknown | not stated | — | — |
| Test Request | unknown | unknown | unknown | not stated | — | — |
| Input Status | unknown | unknown | unknown | not stated | — | — |
| Reset2 | unknown | unknown | unknown | not stated | — | — |

<a id="table-6"></a>

### Operands — operands (table-6)

Language: shared or unspecified; form: unspecified; instruction: DCST.

| Operand | Data Type | Description |
| --- | --- | --- |
| Output 1 (01) | BOOL | This output is energized when the input conditions have been satisfied. The output becomes de-energized when: Either Channel A or Channel B transitions to the safe state. The Input Status is OFF (0). A functional test is requested (Test Request &gt; OFF (0). |
| Test Command (TC) | BOOL | This output is energized when a functional test must be carried out. The operand is not safety-related. |
| Fault Present (FP) | BOOL | ON (1): A fault is present in the instruction. OFF (0): This instruction is operating normally. |
| Fault Code | DINT | This output indicates the type of fault that occurred. See the Fault Codes section below for a list of fault codes. This operand is not safety-related. |
| Diagnostic Code | DINT | This output indicates the diagnostic status of the instruction. See the Diagnostic Codes section below for a list of diagnostic codes. This operand is not safety-related. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Output 1 (01) | unknown | unknown | unknown | not stated | — | — |
| Test Command (TC) | unknown | unknown | unknown | not stated | — | — |
| Fault Present (FP) | unknown | unknown | unknown | not stated | — | — |
| Fault Code | unknown | unknown | unknown | not stated | — | — |
| Diagnostic Code | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: The following table provides the operands that are used to configure the instruction. These operands cannot be changed at runtime.
- Shared / unspecified: The following table explains instruction inputs. The inputs may be field device signals from input devices or derived from user logic.
- Shared / unspecified: 1 If the input is from a Guard I/O input module, make sure that the input is configured as single, not Equivalent or Complementary.
- Shared / unspecified: 2 ISO 13849-1 stipulates instruction reset functions must occur on falling edge signals. To comply with ISO 13849-1 requirements, add this logic immediately before this instruction. Rename the Reset_Signal tag in this example to the reset signal tag name. Then use the OSF instruction Output Bit tag as the reset source of the instruction.
- Shared / unspecified: The following table explains the instruction outputs. The outputs can be external tags (safety output modules) or internal tags for use in other logic routines.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14858.htm` — SHA-256 `1e79e6dd5c897d1e703da30817936b4bd7a351c3bcabb6df2288c9bbc830a293`
  - Instruction Set → Safety Instructions → Dual Channel Input Stop with Test (DCST)
