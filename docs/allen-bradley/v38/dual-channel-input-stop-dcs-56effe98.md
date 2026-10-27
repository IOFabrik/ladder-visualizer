# Dual Channel Input Stop (DCS)

Logix Designer v38 · instruction

The Dual Channel Input Stop instruction monitors dual-input safety devices whose main function is to stop a machine safely, for example, an E-stop, light curtain, or safety gate.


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

Language: shared or unspecified; form: unspecified; instruction: DCS.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| DCS | DCI_STOP | tag | This parameter is a backing tag that maintains important execution information for each usage of this instruction. For examples of incorrect backing tag usages, see Backing tag usages that can cause unexpected operation. |
| Safety Function | DINT | name | This parameter provides a text name for how this instruction is being used. Choices include E-stop, safety gate, light curtain, area scanner, safety mat, cable (rope) pull switch, and user-defined. This parameter does not affect instruction behavior. It is for information/documentation purposes only. |
| Input Type | DINT | name | This parameter selects input channel behavior. Equivalent (0): Active High: Inputs are in the active state when Channel A and Channel B inputs are 1. Complementary (2): Inputs are in the active state when Channel A is 1 and Channel B is 0. |
| Discrepancy Time (ms) | DINT | immediate | The amount of time that the inputs can be in an inconsistent state before an instruction fault is generated. The inconsistent state depends on the Input Type. Equivalent: Inconsistent state is when: Channel A = 0 and Channel B =1, or Channel A =1 and Channel B =0 Complementary: Inconsistent state is when: Channel A = 0 and Channel B =0, or Channel A =1 and Channel B =1 The range is 5...3000 ms. |
| Restart Type | List | name | This input configures Output 1 for either Manual or Automatic Restart. Manual (0): A transition of the Reset input from OFF (0) to ON (1), while all of the Output 1 enabling conditions are met, is required to energize Output 1 Automatic (1): Output 1 is energized 50 ms after all enabling conditions are met. ATTENTION: Automatic restart may only be used in application situations where you can prove that no unsafe conditions can occur as a result of its use, or the reset function is being performed elsewhere in the safety circuit (for example, output function). |
| Cold Start Type | BOOL | name | This parameter specifies the Output 1 behavior when applying controller power or mode change to Run. Manual (0): Output 1 is not energized when the Input status becomes valid or when the Input Status fault is cleared. The device must be tested before Output 1 can be energized. Automatic (1): Output 1 is energized immediately when the Input status becomes valid or when the Input Status fault is cleared and both inputs are in their active state. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| DCS | unknown | unknown | unknown | not stated | — | — |
| Safety Function | unknown | unknown | unknown | not stated | — | — |
| Input Type | unknown | unknown | unknown | not stated | — | — |
| Discrepancy Time (ms) | unknown | unknown | unknown | not stated | — | — |
| Restart Type | unknown | unknown | unknown | not stated | — | — |
| Cold Start Type | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: DCS.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Channel A1 | BOOL | tag | This input is one of the two safety inputs to the instruction. |
| Channel B1 | BOOL | tag | This input is one of the two safety inputs to the instruction. |
| Input Status | BOOL | immediate tag | If instruction inputs are from a safety I/O module, this is the status from the I/O module (Connection Status or Combined Status). If instruction inputs are derived from internal logic, it is the application programmer’s responsibility to determine the conditions. ON (1): The inputs to this instruction are valid. OFF (0): The inputs to this instruction are invalid. |
| Reset2 | BOOL | tag | If Restart Type = Manual, this input is used to energize Output 1 once Channel A and Channel B are both in the active state. If Restart Type = Automatic, this input is not used to energize Output 1. OFF (0) -&gt; ON (1): The FP (Fault Present) and Fault Code outputs are reset. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Channel A1 | unknown | unknown | unknown | not stated | — | — |
| Channel B1 | unknown | unknown | unknown | not stated | — | — |
| Input Status | unknown | unknown | unknown | not stated | — | — |
| Reset2 | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Operands — operands (table-3)

Language: shared or unspecified; form: unspecified; instruction: DCS.

| Operand | Data Type | Description |
| --- | --- | --- |
| Output 1 (O1) | BOOL | This output is energized when the input conditions have been satisfied. The output becomes de-energized when: Either Channel A or Channel B transitions to the safe state. The Input Status is in the safe state. |
| Fault Present (FP) | BOOL | ON (1): A fault is present in the instruction. OFF (0): This instruction is operating normally. |
| Fault Code | DINT | This output indicates the type of fault that occurred. See the Fault Codes section for a list of fault codes. This parameter is not safety-related. |
| Diagnostic Code | DINT | This output indicates the diagnostic status of the instruction. See the Diagnostic Codes section for a list of diagnostic codes. This parameter is not safety-related. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Output 1 (O1) | unknown | unknown | unknown | not stated | — | — |
| Fault Present (FP) | unknown | unknown | unknown | not stated | — | — |
| Fault Code | unknown | unknown | unknown | not stated | — | — |
| Diagnostic Code | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Backing tag members are written to.
- Shared / unspecified: Backing tags are shared by multiple instruction invocations.
- Shared / unspecified: Backing tag members are passed as parameters to an instruction controlled by the same backing tag.
- Shared / unspecified: The backing tag .EnableIn member is referenced anywhere in the program. .EnableIn is a parameter that represents rung state into an instruction and is only intended for internal use.
- Shared / unspecified: For examples of these incorrect backing tag usages, seeBacking tag usages that can cause unexpected operation.
- Shared / unspecified: The following table provides the parameters that are used to configure the instruction. These parameters cannot be changed at runtime.
- Shared / unspecified: This table explains instruction inputs. The inputs may be field device signals from input devices or derived from user logic.
- Shared / unspecified: 1 If the input is from a Guard I/O input module, make sure that the input is configured as single, not Equivalent or Complementary.
- Shared / unspecified: 2Some safety standards require monitoring the transition of the reset input. When the reset is used to reset a safety function, additional logic may be required to verify a transition of the reset input from High-to-Low or Low-to-High.
- Shared / unspecified: The following table explains instruction outputs. The outputs may be external tags (safety output modules) or internal tags for use in other logic routines.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/safety/dual-channel-input-stop--dcs-.html` — SHA-256 `6cfb5af0cc4e663694627049da920eca31bb718764812df07d258ea036a1f4c3`
  - Instruction Set → safety → Dual Channel Input Stop (DCS)
