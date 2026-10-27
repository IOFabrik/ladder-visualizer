# Dual-channel Input Start (DCSRT)

Logix Designer v34 · instruction

The Dual-channel Input Start instruction is for safety devices whose main function is to start a machine safely, for example, an enable pendant.

This instruction applies to the Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-5, table-6, table-7 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-5"></a>

### Operands — operands (table-5)

Language: shared or unspecified; form: unspecified; instruction: DCSRT.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| DCSRT | DCI_START | Tag | DCSRT structure |
| Safety Function | DINT | list item | This operand provides a text name for how this instruction is being used. Choices include enable pendant (20), start button (21), and user-defined (100). This operand does not affect instruction behavior. It is for information/documentation purposes only. |
| Input Type | DINT | list item | This operand selects input channel behavior. Equivalent - Active High (0): Inputs are in the active state when Channel A and Channel B inputs are 1. Complementary (2): Inputs are in the active state when Channel A is 1 and Channel B is 0. |
| Discrepancy Time (ms) | DINT | immediate | The amount of time that the inputs can be in an inconsistent state before an instruction fault is generated. The inconsistent state depends on the Input Type. Equivalent: Inconsistent state is when either is true: Channel A = 0 and Channel B =1 Channel A =1 and Channel B =0 Complementary: Inconsistent state is when either is true: Channel A = 0 and Channel B =0r Channel A =1 and Channel B =1 The valid range is 5...3000 ms. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| DCSRT | unknown | unknown | unknown | not stated | — | — |
| Safety Function | unknown | unknown | unknown | not stated | — | — |
| Input Type | unknown | unknown | unknown | not stated | — | — |
| Discrepancy Time (ms) | unknown | unknown | unknown | not stated | — | — |

<a id="table-6"></a>

### Operands — operands (table-6)

Language: shared or unspecified; form: unspecified; instruction: DCSRT.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Enable | BOOL | tag | This input enables or disables the instruction. ON (1): The instruction is enabled. Output 1 is energized when Channel A and Channel B transition to the active state within the Discrepancy Time. OFF (0): The instruction is disabled. Output 1 is not energized. |
| Channel A1 | BOOL | tag | This input is one of the two safety inputs to the instruction. |
| Channel B1 | BOOL | tag | This input is one of the two safety inputs to the instruction. |
| Input Status | BOOL | immediate tag | If instruction inputs are from a safety I/O module, this is the status from the I/O module (Connection Status or Combined Status). If instruction inputs are derived from internal logic, it is the application programmer’s responsibility to determine the conditions. ON (1): The inputs to this instruction are valid. OFF (0): The inputs to this instruction are invalid. |
| Reset2 | BOOL | tag | This input clears the instruction faults provided the fault condition is not present. OFF (0) -&gt; ON (1): The FP (Fault Present) and Fault Code outputs are reset. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Enable | unknown | unknown | unknown | not stated | — | — |
| Channel A1 | unknown | unknown | unknown | not stated | — | — |
| Channel B1 | unknown | unknown | unknown | not stated | — | — |
| Input Status | unknown | unknown | unknown | not stated | — | — |
| Reset2 | unknown | unknown | unknown | not stated | — | — |

<a id="table-7"></a>

### Operands — operands (table-7)

Language: shared or unspecified; form: unspecified; instruction: DCSRT.

| Operand | Data Type | Description |
| --- | --- | --- |
| Output 1 (01) | BOOL | This output is energized when the input conditions have been satisfied. The output becomes de-energized when: Either Channel A or Channel B transitions to the safe state. The Input Status input is OFF(0). The Enable input turns OFF(0) |
| Fault Present (FP) | BOOL | ON (1): A fault is present in the instruction. OFF (0): This instruction is operating normally. |
| Fault Code | DINT | This output indicates the type of fault that occurred. See the Fault Codes section for a list of fault codes. This operand is not safety-related. |
| Diagnostic Code | DINT | This output indicates the diagnostic status of the instruction. See the Diagnostic Codes section below for a list of diagnostic codes. This operand is not safety-related. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Output 1 (01) | unknown | unknown | unknown | not stated | — | — |
| Fault Present (FP) | unknown | unknown | unknown | not stated | — | — |
| Fault Code | unknown | unknown | unknown | not stated | — | — |
| Diagnostic Code | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: The following table provides the operand used to configure the instruction. This operand cannot be changed at runtime.
- Shared / unspecified: The following table explains instruction inputs. The inputs may be field device signals from input devices or derived from user logic.
- Shared / unspecified: 1 If the input is from a Guard I/O input module, make sure that the input is configured as single, not Equivalent or Complementary.
- Shared / unspecified: 2 ISO 13849-1 stipulates instruction reset functions must occur on falling edge signals. To comply with ISO 13849-1 requirements, add this logic immediately before this instruction. Rename the Reset_Signal tag in this example to the reset signal tag name. Then use the OSF instruction Output Bit tag as the reset source of the instruction.
- Shared / unspecified: The following table explains instruction outputs. The outputs can be used to drive external tags (safety output modules) or internal tags for use in other logic routines.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14859.htm` — SHA-256 `f6d906660dcb8cc47f446aaf61e13c2c725f2e873232d74708136e0429b11aa9`
  - Instruction Set → Safety Instructions → Dual-channel Input Start (DCSRT)
