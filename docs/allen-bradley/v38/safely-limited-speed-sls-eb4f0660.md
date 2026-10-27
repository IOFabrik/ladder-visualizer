# Safely-Limited Speed (SLS)

Logix Designer v38 · instruction

This instruction only applies to the Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers.


## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1, table-2, table-3, table-4 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Source syntax

**ST**

```text
Safely-Limited Speed is used with a CIP safety drive that supplies motor or axis speed and a Safe Feedback Interface (SFX) instruction to scale the feedback. During operation, the SLS instruction signals when the motor speed exceeds a specified limit. During operation of the SLS function, the limit may be changed. The output is used to initiate an application specific action such as STO, SS1, SS2 or STO.
```

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: SLS.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Safety Control | SAFELY_LIMITED_SPEED | tag | Data structure required for proper operation of instruction. |
| Restart Type |  | list item | This input selects the Restart Type for the instruction. MANUAL (0) A 0 to 1 transition of the Reset input is required after Request has been removed to enable the instruction to operate. AUTOMATIC (1) The instruction will reset when the Request has been removed and no fault is present [FP] = OFF(0). Once reset, the instruction will be able to operate. ATTENTION: Only use Automatic Restart in applications where it is determined that no unsafe conditions occur from its use. |
| Cold Start Type |  | list item | Selects the Behavior when applying controller power or a controller mode change to Run. MANUAL (0) A 0 to 1 transition of the Reset input is required with the Request removed to enable the instruction to operate. AUTOMATIC (1) The instruction resets when the Request has been removed. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Safety Control | unknown | unknown | unknown | not stated | — | — |
| Restart Type | unknown | unknown | unknown | not stated | — | — |
| Cold Start Type | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Inputs — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: SLS.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Request | BOOL | tag | When set to ON(1) this operand initiates operation of SLS monitoring. |
| Active Limit | REAL | immediate tag | This operand defines the speed limit trip point. Range: zero Units: Position Unit / Time Unit |
| Check Delay | INT | immediate tag | This operand sets the delay time between the instruction Request input and the start of the speed monitoring. Range: 0 to 32,767 Units: ms |
| Feedback SFX | SAFETY_FEEDBACK_INTERFACE | tag | This operand provides velocity data. Assign this operand is to the Safety Control tag of the SFX instruction that is used with this SLS instruction. The following members of the SFX Safety Control tag are used: FeedbackSFX.ActualVelocity units: Position Unit / Time Unit |
| Reset1 | BOOL | tag | This operand resets the SLS function. An OFF(0) to ON(1) transition resets the SLS function and Fault Present [FP] provided the Request is OFF(0) and any fault condition has been removed. The Reset Required [RR] output indicates when a reset is required to reset the function. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Request | unknown | unknown | unknown | not stated | — | — |
| Active Limit | unknown | unknown | unknown | not stated | — | Range: zero Units: Position Unit / Time Unit |
| Check Delay | unknown | unknown | unknown | not stated | — | Range: 0 to 32,767 Units: ms |
| Feedback SFX | unknown | unknown | unknown | not stated | — | — |
| Reset1 | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Outputs — operands (table-3)

Language: shared or unspecified; form: unspecified; instruction: SLS.

| Operand | Data Type | Description |
| --- | --- | --- |
| Output 1 [O1] | BOOL | ON(1): Indicates the instruction is executing and the function is not faulted. OFF(0): Any of the conditions below: |
| Reset Required [RR] | BOOL | ON(1): Indicates that a reset is required to restart the instruction and or to clear faults. See Reset Input for Reset sequence. OFF(0): Normal operation under Automatic Restart operation. |
| Fault Present [FP] | BOOL | ON(1): A fault is present in the instruction. OFF(0): The instruction is operating normally. |
| Diagnostic Code | SINT | This output indicates the diagnostic status of the instruction. See Diagnostic Codes and Corrective Actions for specific codes and actions. |
| Fault Type | SINT | This output indicates the type of fault that occurred. See the Fault Codes and Corrective Actions section for specific codes and actions. |
| Check Delay Active | BOOL | ON(1): Indicates that Check Delay timer is active. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Output 1 [O1] | unknown | unknown | unknown | not stated | — | — |
| Reset Required [RR] | unknown | unknown | unknown | not stated | — | — |
| Fault Present [FP] | unknown | unknown | unknown | not stated | — | — |
| Diagnostic Code | unknown | unknown | unknown | not stated | — | — |
| Fault Type | unknown | unknown | unknown | not stated | — | — |
| Check Delay Active | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### Outputs — operands (table-4)

Language: shared or unspecified; form: unspecified; instruction: SLS.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| SLS Active | BOOL | tag | The SLS instruction writes the SLS Active status to this tag. OFF(0): SLS not active ON(1): SLS active Tip: Assign the SLS Active operand to the SLS Active member of the safety output tag structure corresponding to the motion safety instance of the drive module. The corresponding Axis Safety Status updates automatically in the drive axis tag structure to enable coordination of the motion task with the safety task. |
| SLS Limit | BOOL | tag | The SLS instruction writes the SLS Limit status to this tag. OFF(0): Speed has not reached the limit. ON(1): The speed limit was reached or exceeded. Tip: Assign the SLS Limit operand to the SLS Limit member of the safety output tag structure corresponding to the motion safety instance of the drive module. The corresponding Axis Safety Status updates automatically in the drive axis tag structure so that any necessary actions by the motion controller can be taken. |
| SLS Fault | BOOL | tag | The SLS instruction writes the SLS Fault status to this tag. OFF(0): Not faulted ON(1): Faulted SLS Fault is set to ON (1) state for the following fault type and corresponding condition: Configuration Fault An instruction input operand value is out of range. SFX Instruction Not Ready Fault The feedback used for monitoring is not valid or the SFX instruction is not running when SLS is requested. Tip: Assign the SLS Fault operand to the SLS Fault member of the safety output tag structure corresponding to the motion safety instance of the drive module. The corresponding Axis Safety Faults tag updates automatically in the drive axis tag structure so that any necessary actions by the motion controller can be taken. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SLS Active | unknown | unknown | unknown | not stated | — | — |
| SLS Limit | unknown | unknown | unknown | not stated | — | — |
| SLS Fault | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Structure operands are shared by multiple instructions.
- Shared / unspecified: The rung in condition is no longer true.
- Shared / unspecified: An instruction fault has occurred.
- Shared / unspecified: The following table provides operands used for configuring the instructions.
- Shared / unspecified: The following table explains the instruction inputs.
- Shared / unspecified: 1Some safety standards require monitoring the transition of the reset input. When the reset is used to reset a safety function, additional logic may be required to verify a transition of the reset input from High-to-Low or Low-to-High.
- Shared / unspecified: This table explains the instruction outputs. The outputs are external tags (safety output modules) or internal tags used in other logic routines.
- Shared / unspecified: This table explains the instruction outputs that are written to the user-specified tag.

## Source uncertainties and extraction notices

- **missing-source-type** (table-1, Restart Type): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-1, Cold Start Type): The source has no separate data-type value for this field; consult its description and format.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/drivesafety/sls.html` — SHA-256 `2bb5b3e41f666a45d2004810c69d3692a59b3460e762c17ccce6e85dac5ba05c`
  - Instruction Set → drivesafety → Safely-Limited Speed (SLS)
