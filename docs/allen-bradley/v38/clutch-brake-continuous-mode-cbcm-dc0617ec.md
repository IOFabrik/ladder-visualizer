# Clutch Brake Continuous Mode (CBCM)

Logix Designer v38 · instruction

The Clutch Brake Continuous Mode (CBCM) instruction is used in press applications where continuous operation is desired.

This instruction applies to the Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1, table-2, table-4 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Source syntax

**ST**

```text
This instruction is specified with the intent that the Enable input is sourced only by an Ox output1 of the Eight Position Mode Selector (EPMS) instruction that is not already sourcing the Enable input of another Clutch Brake Inch Mode (CBIM), Clutch Brake Single Stroke Mode (CBSSM), or Clutch Brake Continuous Mode(CBCM) instruction.
```

**ST**

```text
The Mode parameter specifies how continuous operation is attained. An arming sequence is required for these modes: Immediate with Arming, Half Stroke with Arming, or Stroke-and-a-Half with Arming. The arming sequence requires that the Start input transitions from OFF (0) to ON (1) within five seconds of the Arm Continuous input transitioning from OFF (0) to ON (1). When the arming sequence requirements have been satisfied and the Start input has remained ON (1) as specified by the configured Mode, the press begins to operate continuously.
```

**ST**

```text
An arming sequence is not required with Immediate mode configurations. In Immediate mode, the press begins to operate continuously when the Start input transitions from OFF (0) to ON (1).
```

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: CBCM.

| Operand | Data Type | Format | Description | Description |
| --- | --- | --- | --- | --- |
| CBCM | CB_CONTINUOUS_MODE | tag | This parameter is a backing tag that maintains important execution information for each usage of this instruction. ATTENTION: To avoid unexpected operation do not reuse this backing tag and its members. Do not write to any of the tag members anywhere else in the program. | This parameter is a backing tag that maintains important execution information for each usage of this instruction. ATTENTION: To avoid unexpected operation do not reuse this backing tag and its members. Do not write to any of the tag members anywhere else in the program. |
| Ack Type | BOOL | name | Defines how instruction acknowledgment operates. | Defines how instruction acknowledgment operates. |
| Ack Type | BOOL | name | Automatic (1) | The acknowledgment is made automatically when the Safety Enable input transitions from OFF (0) to ON (1). |
| Ack Type | BOOL | name | Manual (0) | Acknowledgment is made when Safety Enable Ack transitions from OFF (0) to ON (1) and the Safety Enable input is ON (1). |
| Mode | DINT | name | This parameter configures the different continuous modes of operation. | This parameter configures the different continuous modes of operation. |
| Mode | DINT | name | Immediate (0) | The press begins to operate continuously when the Start input transitions from OFF (0) to ON (1). |
| Mode | DINT | name | Immediate with Arming (3) | After completion of the arming sequence the continuous mode is entered immediately. |
| Mode | DINT | name | Half Stroke with Arming (1) | After completion of the arming sequence the Start input signal must remain ON (1) until the first upstroke zone is reached. |
| Mode | DINT | name | Stroke and a Half with Arming (2) | After completion of the arming sequence, the Start input signal must remain ON (1) until the slide completes a full rotation and the second upstroke zone is reached. |
| Takeover Mode | BOOL | name | This parameter determines when the stop occurs if the Safety Enable input transitions from ON (1) to OFF (0) while the slide is in the Up zone. | This parameter determines when the stop occurs if the Safety Enable input transitions from ON (1) to OFF (0) while the slide is in the Up zone. |
| Takeover Mode | BOOL | name | Enabled (1) | The press is stopped when the slide enters the Top zone. |
| Takeover Mode | BOOL | name | Disabled (0) | The press is stopped immediately. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| CBCM | unknown | unknown | unknown | not stated | — | — |
| Ack Type | unknown | unknown | unknown | not stated | — | — |
| Mode | unknown | unknown | unknown | not stated | — | — |
| Takeover Mode | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: CBCM.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Enable | BOOL | tag | This input is the signal to activate this instruction; for example, by an Eight Position Mode Selector (EPMS) Ox output, where x = 1 through 8. ON (1): The instruction is selected and operational. OFF (0): The instruction is not operating. All instruction outputs are de-energized. |
| Safety Enable | BOOL | tag | This input represents the status of safety-related permissive devices such as E-stops, light curtains, or safety gates. ON (1): Permissive devices are actively guarding the danger zone. Permits the energizing of O1 (Output 1). OFF (0): Permissive devices are in a state that doesn’t allow Output 1 to be energized. |
| Standard Enable | BOOL | tag | Indicates the state of non safety-related permissive devices. ON (1): Permits the energizing of Output 1. OFF (0): Prevents the energizing of Output 1. This parameter is not safety-related. |
| Arm Continuous | BOOL | tag | Enables arming for the Immediate with Arming, Half Stroke with Arming, and Stroke-and-a-half with Arming modes only. ON (1): Enables arming. The arming sequence ends when the Start input transitions from OFF (0) to ON (1) within 5 seconds. |
| Start | BOOL | tag | Input to start press movement. ON (1): Energize Output 1 if all input conditions have been met. OFF (0): Output 1 remains energized based on the configured continuous mode. Output 1 is de-energized if the continuous mode requirements are not met. See Mode parameter in the Clutch Brake Single Stroke Mode Instruction: Configuration Parameters table above for more information. |
| Stop At Top | BOOL | tag | This input is the request to stop press movement when the Top zone is reached. OFF (0): Prevents the energizing of Output 1. De-energize Output 1 the next time the slide enters the Top zone. |
| Press In Motion | BOOL | tag | This input is typically sourced by Output 1 of the Camshaft Monitor (CSM) instruction or by user application logic. Feedback from the press safety valve needs to be included in the building of this signal. ON (1): Indicates that the press is moving. OFF (0): Indicates that the press is stopped. |
| Slide Zone | DINT | tag | This input represents the position of the slide and the position information status. It is sourced by the Crankshaft Position Monitor (CPM) instruction's Slide Zone output or user application logic that provides the following bit-mapped information. Bit 0: Status OFF (0) - The Slide Zone information is invalid. Prevents the energizing of Output 1 on an initial start or immediately stops the press. ON (1) - Slide Zone information is valid. Bits 1 and 2: Slide Zone The following table lists how Bits 0 to 2 are used to represent the valid slide zones. Bits 3 to 31: Unused; Set to 0. |
| Motion Monitor Fault | BOOL | tag | Stops the press immediately when a press motion problem has been detected. This input is sourced by inverting the Fault Present output coming from the Camshaft Monitor (CSM) instruction or application logic that performs motion diagnostics. ON (1): Indicates that press motion is valid. Permits Output 1 to be energized. OFF (0): Indicates that a press motion problem exists. Prevents Output 1 from being energized or immediately de-energizes Output 1. |
| Safety Enable Ack | BOOL | tag | This input is required when the configured Ack Type is Manual. OFF (0)-&gt;ON (1): Acknowledges that the Safety Enable input has transitioned from OFF (0) to ON (1). |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Enable | unknown | unknown | unknown | not stated | — | — |
| Safety Enable | unknown | unknown | unknown | not stated | — | — |
| Standard Enable | unknown | unknown | unknown | not stated | — | — |
| Arm Continuous | unknown | unknown | unknown | not stated | — | — |
| Start | unknown | unknown | unknown | not stated | — | — |
| Stop At Top | unknown | unknown | unknown | not stated | — | — |
| Press In Motion | unknown | unknown | unknown | not stated | — | — |
| Slide Zone | unknown | unknown | unknown | not stated | — | — |
| Motion Monitor Fault | unknown | unknown | unknown | not stated | — | — |
| Safety Enable Ack | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### Operands — operands (table-4)

Language: shared or unspecified; form: unspecified; instruction: CBCM.

| Operand | Data Type | Description |
| --- | --- | --- |
| Output 1 (O1) | BOOL | Output used to source the Actuate input of the Main Valve Control (MVC) instruction. ON (1): The output is energized. OFF (0): The output is de-energized. See CBCM – Energizing Output 1 and CBCM – De-energizing Output 1 below for details. |
| Continuous Armed (CA) | BOOL | This output is used when the instruction is configured for Immediate with Arming, Half Stroke with Arming and Stroke-and-a-half with Arming modes. ON (1): The arming sequence is in progress. OFF (0): Waiting to be armed. This parameter is not safety-related. |
| Diagnostic Code | DINT | See the CBCM – Diagnostic Codes below. This parameter is not safety-related. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Output 1 (O1) | unknown | unknown | unknown | not stated | — | — |
| Continuous Armed (CA) | unknown | unknown | unknown | not stated | — | — |
| Diagnostic Code | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: The following table provides the parameters used to configure the instruction. These parameters cannot be changed at runtime.
- Shared / unspecified: The following table explains the instruction inputs.
- Shared / unspecified: The following table explains the instruction outputs.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/metalforms/cbcm.html` — SHA-256 `d7d6c3428261984a6044c5d602956036de2dae50f2bb6f1e0343fa45b38407ee`
  - Instruction Set → metalforms → Clutch Brake Continuous Mode (CBCM)
