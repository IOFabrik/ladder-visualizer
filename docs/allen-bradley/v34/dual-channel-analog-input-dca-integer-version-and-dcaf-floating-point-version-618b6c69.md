# Dual Channel Analog Input (DCA - integer version) and (DCAF - floating point version)

Logix Designer v34 · instruction

The Dual Channel Analog Input instruction monitors two analog input channels originating from an analog input module.

This instruction applies to the Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-5, table-6 | table-4 |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

This source topic documents `DCA`, `DCAF`. Instruction-specific tables retain their labels.

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-4"></a>

### Operands — members (table-4)

Language: shared or unspecified; form: unspecified; instruction: shared or unspecified.

| Parameter | Data Type | Format | Description |
| --- | --- | --- | --- |
| (Integer) DCA | DCA_INPUT | tag | This parameter is a backing tag that maintains important execution information for each usage of this instruction. ATTENTION: To avoid unexpected operation do not reuse this backing tag and its members. Do not write to any of the tag members anywhere else in the program. |
| (Real) DCAF | DCAF_INPUT | tag | This parameter is a backing tag that maintains important execution information for each usage of this instruction. ATTENTION: To avoid unexpected operation do not reuse this backing tag and its members. Do not write to any of the tag members anywhere else in the program. |
| Restart Type | BOOL | name | This parameter configures Output 1 for either Manual or Automatic Restart. Manual (0) - When both Channel A and Channel B are within the Tolerance setting and within the High and Low Limit settings, a transition of the Reset input from OFF (0) to ON (1) is required to energize Output 1. Automatic (1) - Output 1 is energized 50 ms after both Channel A and Channel B are within the Tolerance setting and within the High and Low Limit settings. ATTENTION: Automatic Restart may be used only in application situations where you can prove that no unsafe conditions can occur as a result of its use, or the reset function is being performed elsewhere in the safety circuit (for example, output function). |
| Cold Start Type | BOOL | name | This parameter specifies the Output 1 behavior when applying controller power or mode change to Run. Manual (0) - Output 1 is not energized when the Input Status becomes valid or when the Input Status fault is cleared. Automatic (1) - When both Channel A and Channel B are within the Tolerance setting and within the High and Low Limit settings, Output 1 is energized immediately when the Input Status becomes valid or when the Input Status fault is cleared. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| (Integer) DCA | unknown | unknown | unknown | not stated | — | — |
| (Real) DCAF | unknown | unknown | unknown | not stated | — | — |
| Restart Type | unknown | unknown | unknown | not stated | — | — |
| Cold Start Type | unknown | unknown | unknown | not stated | — | — |

<a id="table-5"></a>

### Operands — operands (table-5)

Language: shared or unspecified; form: unspecified; instruction: shared or unspecified.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Channel A | DINT (DCA) REAL (DCAF) | tag | This input is one of the two safety analog inputs to the instruction. |
| Channel B | DINT (DCA) REAL (DCAF) | tag | This input is one of the two safety analog inputs to the instruction. |
| Discrepancy Time (ms) | DINT | immediate tag | The amount of time that the Channel A and Channel B inputs are allowed to be out of tolerance before an instruction fault is generated. The valid range is 5...3000 ms. A setting of 0 disables the timer. The value of 0 can only be applied via the use of a tag. Important: Values from 1... 4 are reset to the minimum value (5). Values greater than 3000 are reset to the maximum value (3000). |
| High Limit | DINT (DCA) REAL (DCAF) | tag immediate | The HTP Output turns ON when the Channel A or Channel B input exceeds this value. |
| Low Limit | DINT (DCA) REAL (DCAF) | tag immediate | The LTP Output turns ON when the Channel A or Channel B input drops below this value. |
| Input Status | BOOL | tag immediate | If instruction inputs are from a safety I/O module, this is the status from the I/O module or modules (Connection Status or Combined Status). If instruction inputs are derived from internal logic, it is the application programmer’s responsibility to determine the conditions. ON (1): The inputs to this instruction are valid. OFF (0): The inputs to this instruction are invalid. |
| Reset1 | BOOL | tag | This input clears instruction and circuit faults provided the fault condition is not present. OFF (0) -&gt; ON (1): The FP (Fault Present) and Fault Code outputs are reset. |
| Tolerance | DINT (DCA) REAL (DCAF) | tag immediate | The number of counts that Channel A and Channel B can differ by without affecting Output 1. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Channel A | unknown | unknown | unknown | not stated | — | — |
| Channel B | unknown | unknown | unknown | not stated | — | — |
| Discrepancy Time (ms) | unknown | unknown | unknown | not stated | — | — |
| High Limit | unknown | unknown | unknown | not stated | — | — |
| Low Limit | unknown | unknown | unknown | not stated | — | — |
| Input Status | unknown | unknown | unknown | not stated | — | — |
| Reset1 | unknown | unknown | unknown | not stated | — | — |
| Tolerance | unknown | unknown | unknown | not stated | — | — |

<a id="table-6"></a>

### Operands — operands (table-6)

Language: shared or unspecified; form: unspecified; instruction: shared or unspecified.

| Operand | Data Type | Description |
| --- | --- | --- |
| Output 1 (O1) | BOOL | This output is energized when the input conditions have been satisfied. The output becomes de-energized when: The difference between the Channel A and Channel B input values exceeds the Tolerance setting for longer than the Discrepancy Time. Channel A and or Channel B exceed the High or Low Limit settings. The Input Status input is OFF (0). |
| High Trip Point (HTP) | BOOL | ON (1): The Channel A or Channel B input exceeds the High Limit input value. OFF (0): The Channel A or Channel B input is less than or equal to the High Limit input value. |
| Low Trip Point (LTP) | BOOL | ON (1): The Channel A or Channel B input drops below the Low Limit input value. OFF (0): The Channel A or Channel B input is greater than or equal to the Low Limit input value. |
| 01 On Time | DINT | This output represents the length of time in hours that Output 1 has been ON. |
| Fault Present (FP) | BOOL | ON (1): A fault is present in the instruction. OFF (0): The instruction is operating normally. |
| Fault Code | DINT | This output indicates the type of fault that occurred. For a list of fault codes, see Fault Codes. This parameter is not safety-related. |
| Diagnostic Code | DINT | This output indicates the diagnostic status of the instruction. For a list of diagnostic codes, see Diagnostic Codes. This parameter is not safety-related. |
| Revision | Constant | This output contains the firmware revision level of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Output 1 (O1) | unknown | unknown | unknown | not stated | — | — |
| High Trip Point (HTP) | unknown | unknown | unknown | not stated | — | — |
| Low Trip Point (LTP) | unknown | unknown | unknown | not stated | — | — |
| 01 On Time | unknown | unknown | unknown | not stated | — | — |
| Fault Present (FP) | unknown | unknown | unknown | not stated | — | — |
| Fault Code | unknown | unknown | unknown | not stated | — | — |
| Diagnostic Code | unknown | unknown | unknown | not stated | — | — |
| Revision | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: The following table provides the parameters that are used to configure the instruction. These parameters cannot be changed at runtime.
- Shared / unspecified: The following table explains instruction inputs. The inputs may be field device signals from input devices or derived from user logic.
- Shared / unspecified: 1 ISO 13849-1 stipulates instruction reset functions must occur on falling edge signals. To comply with ISO 13849-1 requirements, add this logic immediately before this instruction. Rename the Reset_Signal tag in this example to reset your signal tag name. Then use the OSF Instruction Bit tag as the reset source for the instruction.
- Shared / unspecified: The following table explains instruction outputs. The outputs may be used to drive external tags (safety output modules) or internal tags for use in other logic routines.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `21165.htm` — SHA-256 `6ce6bacdd7c750f4755cc0675df602b2c0dba5badcf8188d84f3ab4e4f949ffa`
  - Instruction Set → Safety Instructions → Dual Channel Analog Input (DCA - integer version) and (DCAF - floating point version)
