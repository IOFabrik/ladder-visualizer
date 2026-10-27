# Clutch Brake Inch Mode (CBIM)

Logix Designer v34 · instruction

The Clutch Brake Inch Mode (CBIM) instruction is used in press applications where minor slide adjustments are required, for example, during press set up.

This instruction applies to the Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction |  | table-6, table-7, table-9 |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-6"></a>

### Operands — members (table-6)

Language: shared or unspecified; form: unspecified; instruction: CBIM.

| Parameter | Data Type | Format | Description | Description |
| --- | --- | --- | --- | --- |
| CBIM | CB_INCH_MODE | tag | This parameter is a backing tag that maintains important execution information for each usage of this instruction. ATTENTION: To avoid unexpected operation do not reuse this backing tag and its members. Do not write to any of the tag members anywhere else in the program. | This parameter is a backing tag that maintains important execution information for each usage of this instruction. ATTENTION: To avoid unexpected operation do not reuse this backing tag and its members. Do not write to any of the tag members anywhere else in the program. |
| Ack Type | BOOL | name | This parameter specifies how to acknowledge a Safety Enable OFF (0) to ON (1) transition. This acknowledgment must be made before Output 1 can be energized. | This parameter specifies how to acknowledge a Safety Enable OFF (0) to ON (1) transition. This acknowledgment must be made before Output 1 can be energized. |
| Ack Type | BOOL | name | Automatic | The acknowledgment is made automatically when the Safety Enable input transitions from OFF (0) to ON (1). |
| Ack Type | BOOL | name | Manual | The acknowledgment is made when Safety Enable Ack transitions from OFF (0) to ON (1) after the Safety Enable input transitions from OFF (0) to ON (1). |
| Inch Time | DINT | immediate | This parameter selects the amount of time Output 1 is allowed to remain energized while the Start input is ON (1). Output 1 is de-energized when the Start input transitions from ON (1) to OFF (0) while the timer is timing. The valid range is 0 to 5000 ms. A value of 0 disables the timer. | This parameter selects the amount of time Output 1 is allowed to remain energized while the Start input is ON (1). Output 1 is de-energized when the Start input transitions from ON (1) to OFF (0) while the timer is timing. The valid range is 0 to 5000 ms. A value of 0 disables the timer. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| CBIM | unknown | unknown | unknown | not stated | — | — |
| Ack Type | unknown | unknown | unknown | not stated | — | — |
| Inch Time | unknown | unknown | unknown | not stated | — | — |

<a id="table-7"></a>

### Operands — members (table-7)

Language: shared or unspecified; form: unspecified; instruction: CBIM.

| Parameter | Data Type | Format | Description |
| --- | --- | --- | --- |
| Enable | BOOL | tag | This input is the signal to activate this instruction. For example, by an Eight Position Mode Selector (EPMS) Ox output, where x=1 to 8. ON (1): The instruction is selected and operational. OFF (0): The instruction is not operating. All instruction outputs are de-energized. |
| EnableSafety Enable | BOOL | tag | This input represents the status of safety-related permissive devices such as E-stops, light curtains, or safety gates. ON (1): Permissive devices are actively guarding the danger zone. Permits the energizing of Output 1. OFF (0): Permissive devices are in a state that doesn’t allow Output 1 to be energized. |
| Standard Enable | BOOL | tag | Indicates the state of non safety-related permissive devices. ON (1): Permits the energizing of Output 1. OFF (0): Prevents the energizing of Output 1. This parameter is not safety-related. |
| Start | BOOL | tag | Input to start press movement. ON (1): Energize Output 1 if all input conditions have been met. OFF (0): Output 1 is de-energized. |
| Press In Motion | BOOL | tag | This input is typically sourced by Output 1 of the Camshaft Monitor (CSM) instruction or by user application logic. Feedback from the press safety valve needs to be included in the building of this signal. ON (1): Indicates that the press is moving. OFF (0): Indicates that the press is stopped. |
| Slide Zone | DINT | tag | This input represents the position of the slide and the position information status. It is sourced by the Crankshaft Position Monitor (CPM) instruction's Slide Zone output or user application logic that provides the following bit-mapped information. Bit 0: Status OFF (0) - The Slide Zone information is invalid. Prevents the energizing of Output 1 on an initial start or immediately stops the press. ON (1) - Slide Zone information is valid. Bits 1 and 2: Slide Zone The following table lists how Bits 0 to 2 are used to represent the valid slide zones. Bits 3 to 31: Unused; Set to 0. |
| Motion Monitor Fault | BOOL | tag | Stops the press immediately when a press motion problem has been detected. This input is sourced by inverting the state of the Fault Present output of the Camshaft Monitor (CSM) instruction or application logic that performs motion diagnostics. ON (1): Indicates that press motion is valid. Permits Output 1 to be energized. OFF (0): Indicates that a press motion problem exists. Prevents Output 1 from being energized or immediately de-energizes Output 1. |
| Safety Enable Ack | BOOL | tag | This input is required when the configured Ack Type is Manual. OFF (0) - Input is Off OFF (0)-&gt;ON (1): This transition acknowledges that the Safety Enable input has transitioned from OFF (0) to ON (1). ON (1) - Input is On |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Enable | unknown | unknown | unknown | not stated | — | — |
| EnableSafety Enable | unknown | unknown | unknown | not stated | — | — |
| Standard Enable | unknown | unknown | unknown | not stated | — | — |
| Start | unknown | unknown | unknown | not stated | — | — |
| Press In Motion | unknown | unknown | unknown | not stated | — | — |
| Slide Zone | unknown | unknown | unknown | not stated | — | — |
| Motion Monitor Fault | unknown | unknown | unknown | not stated | — | — |
| Safety Enable Ack | unknown | unknown | unknown | not stated | — | — |

<a id="table-9"></a>

### Operands — members (table-9)

Language: shared or unspecified; form: unspecified; instruction: CBIM.

| Parameter | Data Type | Description |
| --- | --- | --- |
| Output 1 (O1) | BOOL | Instruction Output Tip: Use this output to source the Actuate input of the Main Valve Control instruction. ON (1): The output is energized. OFF (0): The output is de-energized. See CBIM – Energizing Output 1 and CBIM – De-energizing Output 1 below for details. |
| Diagnostic Code | DINT | This output indicates the diagnostic status of the instruction. See the CBIM – Diagnostic Codes below for a list of diagnostic codes. This parameter is not safety-related. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Output 1 (O1) | unknown | unknown | unknown | not stated | — | — |
| Diagnostic Code | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: The following table provides the parameters that are used to configure the instruction. These parameters cannot be changed at runtime.
- Shared / unspecified: The following table explains the instruction inputs.
- Shared / unspecified: The following table explains the instruction outputs.

## Related reference topics

- [Clutch Brake Continuous Mode (CBCM)](clutch-brake-continuous-mode-cbcm-383d08f4.md)
- [Clutch Brake Single Stroke Mode (CBSSM)](clutch-brake-single-stroke-mode-cbssm-b1b7a286.md)
- [Crankshaft Position Monitor (CPM)](crankshaft-position-monitor-cpm-0849992f.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14844.htm` — SHA-256 `3b5ef2acf25b9d4b64cbb07970e2679112d03a967f6d33d2ff535a74ea5c4888`
  - Instruction Set → Metal Form Instructions → Clutch Brake Inch Mode (CBIM)
