# Dual Channel Input Stop with Test and Lock (DCSTL)

Logix Designer v38 · instruction

The Dual Channel Input Stop with Test and Lock (DCSTL) instruction monitors dual-input safety devices whose main function is to stop safely, for example, an E-stop, light curtain, or safety gate.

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

Language: shared or unspecified; form: unspecified; instruction: DCSTL.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| DCSTL | DCI_STOP_TEST_LOCK | tag | DCSTL structure |
| Safety Function | DINT | list item | This operand provides a text name for how this instruction is being used. Choices include slide lock (6) , safety gate (1) and user-defined (100). This operand does not affect instruction behavior. It is for information/documentation purposes only. |
| Input Type | DINT | list item | This operand selects input channel behavior. Equivalent - Active High (0): Inputs are in the active state when Channel A and Channel B inputs are 1. Complementary(2): Inputs are in the active state when Channel A is 1 and Channel B is 0. |
| Discrepancy Time (ms) | DINT | immediate | The amount of time that the inputs can be in an inconsistent state before an instruction fault is generated. The inconsistent state depends on the Input Type. Equivalent: Inconsistent state is when either is true: Channel A = 0 and Channel B =1 Channel A =1 and Channel B =0 Complementary: Inconsistent state is when either is true: Channel A = 0 and Channel B =0 Channel A =1 and Channel B =1 The range is 5...3000 ms. |
| Restart Type | BOOL | list item | This input configures Output 1 for either manual or automatic restart. Manual (0): - A transition of the reset input from OFF (0) to ON (1), while all of the Output 1 enabling conditions are met, is required to energize Output 1 Automatic (1): - Output 1 is energized 50 ms when all of the enabling conditions are met. ATTENTION: Automatic restart may only be used in application situations where no unsafe conditions can occur as a result of its use, or the reset function is being performed elsewhere in the safety circuit (for example, output function). |
| Cold Start Type | BOOL | list item | This operand specifies the Output 1 behavior when applying controller power or mode change to Run. Manual (0): - Output 1 is not energized when the Input Status becomes valid or when the Input Status fault is cleared. The device must be tested before Output 1 can be energized. Automatic (1): - Output 1 is energized immediately when the Input Status becomes valid or when the Input Status fault is cleared and both inputs are in their active state. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| DCSTL | unknown | unknown | unknown | not stated | — | — |
| Safety Function | unknown | unknown | unknown | not stated | — | — |
| Input Type | unknown | unknown | unknown | not stated | — | — |
| Discrepancy Time (ms) | unknown | unknown | unknown | not stated | — | — |
| Restart Type | unknown | unknown | unknown | not stated | — | — |
| Cold Start Type | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: DCSTL.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Channel A1 | BOOL | tag | This input is one of the two safety inputs to the instruction. |
| Channel B1 | BOOL | tag | This input is one of the two safety inputs to the instruction. |
| Test Request | BOOL | tag | This signal forces a functional test to occur. See the Test Type operand for more information. ON (1) -&gt; OFF (0): Triggers a functional test. Output 1 is de-energized and the Test Command output is energized, which prompts for a functional test to be performed. Important: Do not request a test when a hazard is present (Hazard Stopped = 0) because the machine stops and causes a fault in this instruction. |
| Unlock Request | BOOL | tag | This input is used to request a lock and unlock of electromechanical locking devices. OFF (0): Lock is requested (the Unlock command is de-energized). ON (1): Unlock is requested if the machine hazard is stopped. The Unlock command is energized if the Hazard Stopped equals 1. This signal must also be used before locking and unlocking manual locks. Otherwise, a fault can occur because of invalid sequencing. |
| Lock Feedback | BOOL | tag | This input is the current state of the locking device. This input must be ON (1) in order to energize Output 1. OFF (0): The safety monitoring device currently is not locked. ON (1): The safety monitoring device is currently locked. |
| Hazard Stopped | BOOL | tag | This input is the hazard condition feedback signal. This input must be ON (1) in order for the instruction to issue an unlock command (energize the Unlock Command output). OFF (0): The Unlock Command output cannot be energized. ON (1): The Unlock Command output can be energized. |
| Input Status | BOOL | immediate tag | If instruction inputs are from a safety I/O module, this is the status from the I/O module or modules (Connection Status or Combined Status). If instruction inputs are derived from internal logic, it is the application programmer’s responsibility to determine the conditions. ON (1): The inputs to this instruction are valid. OFF (0): The inputs to this instruction are invalid. |
| Reset2 | BOOL | tag | If Restart Type = Manual, this input is used to energize Output 1 once Channel A and Channel B are both in the active state. If Restart Type = Automatic, this input is not used to energize Output 1. This input clears instruction and circuit faults provided the fault condition is not present. OFF (0) -&gt; ON (1): The FP (Fault Present) and Fault Code outputs are reset. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Channel A1 | unknown | unknown | unknown | not stated | — | — |
| Channel B1 | unknown | unknown | unknown | not stated | — | — |
| Test Request | unknown | unknown | unknown | not stated | — | — |
| Unlock Request | unknown | unknown | unknown | not stated | — | — |
| Lock Feedback | unknown | unknown | unknown | not stated | — | — |
| Hazard Stopped | unknown | unknown | unknown | not stated | — | — |
| Input Status | unknown | unknown | unknown | not stated | — | — |
| Reset2 | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Operands — operands (table-3)

Language: shared or unspecified; form: unspecified; instruction: DCSTL.

| Operand | Data Type | Description |
| --- | --- | --- |
| Output 1 (O1) | BOOL | This output is energized when the input conditions have been satisfied. The output becomes de-energized when: Either Channel A or Channel B transitions to the safe state. The Input Status is OFF (0). A functional test is requested (Test Request &gt; OFF (0). The Lock Feedback signal turns OFF (0). An unlock is requested and the hazard stops, that is Unlock Request -&gt; ON (1) and Hazard Stopped -&gt; ON (1). |
| Test Command (TC) | BOOL | This output is energized when a functional test must be carried out. This operand is not safety-related. |
| Unlock Command (ULC) | BOOL | This output is an unlock signal for an electromechanical locking device or to prompt for manual unlock. |
| Fault Present (FP) | BOOL | ON (1): A fault is present in the instruction. OFF (0): This instruction is operating normally. |
| Fault Code | DINT | This output indicates the type of fault that occurred. See the Fault Codes section below for a list of fault codes. This operand is not safety-related. |
| Diagnostic Code | DINT | This output indicates the diagnostic status of the instruction. See the Diagnostic Codes section below for a list of diagnostic codes. This operand is not safety-related. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Output 1 (O1) | unknown | unknown | unknown | not stated | — | — |
| Test Command (TC) | unknown | unknown | unknown | not stated | — | — |
| Unlock Command (ULC) | unknown | unknown | unknown | not stated | — | — |
| Fault Present (FP) | unknown | unknown | unknown | not stated | — | — |
| Fault Code | unknown | unknown | unknown | not stated | — | — |
| Diagnostic Code | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Backing tag members are written to.
- Shared / unspecified: Backing tags are shared by multiple instruction invocations.
- Shared / unspecified: Backing tag members are passed as parameters to an instruction controlled by the same backing tag.
- Shared / unspecified: The backing tag .EnableIn member is referenced anywhere in the program. .EnableIn is a parameter that represents rung state into an instruction and is only intended for internal use.
- Shared / unspecified: For examples of these incorrect backing tag usages, seeBacking tag usages that can cause unexpected operation.
- Shared / unspecified: This table provides the operands that are used to configure the instruction. These operands cannot be changed at runtime.
- Shared / unspecified: The following table explains instruction inputs. The inputs may be field device signals from input devices or derived from user logic.
- Shared / unspecified: 1 If the input is from a Guard I/O input module, make sure that the input is configured as single, not Equivalent or Complementary.
- Shared / unspecified: 2Some safety standards require monitoring the transition of the reset input. When the reset is used to reset a safety function, additional logic may be required to verify a transition of the reset input from High-to-Low or Low-to-High.
- Shared / unspecified: This table explains instruction outputs. The outputs may be external tags (safety output modules) or internal tags for use in other logic routines
- Shared / unspecified: Do not write to any instruction output tag under any circumstances.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/safety/dcstl.html` — SHA-256 `d56734764e58628093ee1e7a9f59faabbd48d545bcf2b226e7db243012f801a1`
  - Instruction Set → safety → Dual Channel Input Stop with Test and Lock (DCSTL)
