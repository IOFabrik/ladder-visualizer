# Safe Stop 2 (SS2)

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
Safe Stop 2 is used with a CIP safety drive that supplies speed and position of a motor or axis and a Safe Feedback Interface (SFX) instruction to scale the feedback. During operation, the SS2 instruction signals when the axis speed is at or below the Standstill Speed. When standstill is reached, SS2 then initiates SOS (Safe Operational Stop) to continue standstill monitoring.
```

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: SS2.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Safety Control | SAFE_STOP_2 | tag | Data structure required for proper operation of instruction. |
| Restart Type |  | list item | This input selects the Restart Type for the instruction. MANUAL (0) A 0 to 1 transition of the Reset input is required after Request has been removed to enable the instruction to operate. AUTOMATIC (1) The instruction will reset when the Request has been removed and no fault is present [FP=0]. Once reset, the instruction will be able to operate. ATTENTION: Only use Automatic Restart in applications where it is determined that no unsafe conditions occur from its use. |
| Cold Start Type |  | list item | This input selects the behavior when applying controller power or a controller mode change to Run. MANUAL (0) A 0 to 1 transition of the Reset input is required with the Request removed to enable the instruction to operate. AUTOMATIC (1) The instruction resets when the Request has been removed. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Safety Control | unknown | unknown | unknown | not stated | — | — |
| Restart Type | unknown | unknown | unknown | not stated | — | — |
| Cold Start Type | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: SS2.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Stop Monitor Delay | INT | immediate tag | This operand defines the delay time between the SS2 function request and the start of deceleration monitoring Stop Delay. See timing diagrams in Normal Operation for illustration of Stop Monitor Delay And SS2 timing. Range: 0 to 32767 Units: milliseconds |
| Stop Delay | DINT | immediate tag | This operand defines the maximum time allowed for the axis to reach Standstill Speed after the Stop Monitor Delay time expires. This input is also used to compute a speed ramp or deceleration that the axis must remain below during instruction execution. See timing diagrams in Normal Operation for illustration of Stop Delay and SS2 timing. Range: 1 to 3000000 Units: milliseconds |
| SS2 Standstill Speed | REAL | immediate tag | This operand defines the speed limit that is used to declare motion as stopped. The drive is at standstill when the speed detected is less than or equal to the configured Standstill Speed. When SS2 Standstill Speed is reached then SOS Standstill monitoring begins. See timing diagrams in Normal Operation for illustration of Standstill Speed and SS2 timing. Range: 0 Units: Position Units / Time Unit |
| Decel Ref Speed | REAL | immediate tag | This operand is used to compute a speed ramp or deceleration that the axis must remain below during function execution. The deceleration is computed internally by the SS2 instruction as Decel Ref Speed / Stop Delay. See timing diagrams in Normal Operation for illustration of Decel Ref Speed and SS2 timing. Range: 0 Units: Position Units / Time Unit Tip: Enter the maximum axis speed for Decel Ref Speed and the maximum time to decelerate to standstill for the Stop Delay. |
| Decel Speed Tolerance | REAL | immediate tag | This operand sets a speed tolerance around the speed ramp that the axis must remain below during function execution. See timing diagrams in Normal Operation for illustration of Decel Speed Tolerance and SS2 timing. Range: 0 Units: Position Units / Time Unit |
| Mode | SINT | immediate tag | This operand selects speed or position checking during SOS monitoring. Range: 1 or 2 1: Position Check 2: Speed Check |
| Check Delay | INT | immediate tag | This operand defines the delay time between the SOS function start and the start of standstill monitoring. Range: 0 to 32767 Units: milliseconds |
| SOS Standstill Speed | REAL | immediate tag | This operand sets the maximum speed that is allowed before the instruction will fault during SOS standstill monitoring when Speed Checking Mode is selected. Range: 0 |
| Standstill Deadband | REAL | immediate tag | This operand sets the maximum incremental deviation from the position that is captured at the expiration of Check Delay. If the maximum deviation is exceeded then this instruction will fault. Range: 0 |
| Feedback SFX | SAFETY_FEEDBACK_INTERFACE | tag | The Feedback SFX operand provides position and speed data. Assign this operand is to the Safety Control tag of the SFX instruction that is used with the SS2 instruction instance. The following members of the SFX Safety Control tag are used: FeedbackSFX.FeedbackPosition Units: Feedback Counts FeedbackSFX.ActualSpeed Units: Postion Unit / Time Unit FeedbackSFX.PositionScalingOut Units: Feedback Counts / Position Unit |
| Request | BOOL | tag | The Request input enables the SS2 function to operate. ON(1): Start SS2 function to execution. OFF(0): Allows function reset according to Restart Type |
| Reset1 | BOOL | tag | This operand resets the SS2 function. An OFF(0) to ON(1) transition resets the SS2 function and Fault Present [FP] provided the Request is OFF(0) and any fault condition has been removed. The Reset Required [RR] output indicates when a reset is required to reset the function. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Stop Monitor Delay | unknown | unknown | unknown | not stated | — | Range: 0 to 32767 Units: milliseconds |
| Stop Delay | unknown | unknown | unknown | not stated | — | Range: 1 to 3000000 Units: milliseconds |
| SS2 Standstill Speed | unknown | unknown | unknown | not stated | — | Range: 0 Units: Position Units / Time Unit |
| Decel Ref Speed | unknown | unknown | unknown | not stated | — | Range: 0 Units: Position Units / Time Unit Tip: Enter the maximum axis speed for Decel Ref Speed and the maximum time to decelerate to standstill for the Stop Delay. |
| Decel Speed Tolerance | unknown | unknown | unknown | not stated | — | Range: 0 Units: Position Units / Time Unit |
| Mode | unknown | unknown | unknown | not stated | — | Range: 1 or 2 1: Position Check 2: Speed Check |
| Check Delay | unknown | unknown | unknown | not stated | — | Range: 0 to 32767 Units: milliseconds |
| SOS Standstill Speed | unknown | unknown | unknown | not stated | — | Range: 0 |
| Standstill Deadband | unknown | unknown | unknown | not stated | — | Range: 0 |
| Feedback SFX | unknown | unknown | unknown | not stated | — | — |
| Request | unknown | unknown | unknown | not stated | — | — |
| Reset1 | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Operands — operands (table-3)

Language: shared or unspecified; form: unspecified; instruction: SS2.

| Operand | Data Type | Description |
| --- | --- | --- |
| Output 1 [O1] | BOOL | ON(1) : Indicates the instruction is executing and the function is not faulted. OFF(0): Any of the conditions below: The rung in condition is no longer true An instruction fault has occurred |
| Reset Required [RR] | BOOL | ON(1) : Indicates that an Reset is required to restart the instruction and or to clear faults. See Reset Input for Reset sequence. OFF(0): Normal operation under Automatic Restart operation. |
| Fault Present [FP] | BOOL | ON(1): A fault is present in the instruction. OFF(0): The instruction is operating normally. |
| Diagnostic Code | SINT | This output indicates the diagnostic status of the instruction. See Diagnostic Codes and Corrective Actions for specific codes and actions. |
| SS2 Fault Type | SINT | This output indicates the type of SS2 fault that occurred. See the Fault Codes and Corrective Actions section for specific codes and actions. |
| SOS Fault Type | SINT | This output indicates the type of SOS fault that occurred. See the Fault Codes and Corrective Actions section for specific codes and actions. |
| Stop Monitor Delay Active | BOOL | ON(1): Indicates that Stop Monitor Delay timer is active. |
| Check Delay Active | BOOL | ON(1): Indicates that Check Delay timer is active. |
| Speed Limit | REAL | When Stop Delay is ON (1) this output indicates the real speed limit of the monitored axis. If this speed is exceeded then the instruction will fault. The speed limit will be a ramp function decreasing to zero during Stop Delay as shown in the figures in Normal Operation. Units: Position Unit/ Time Unit. |
| Deceleration Ramp | REAL | This output indicates the real time ramp function without the Deceleration Speed Tolerance term as shown in the figures in Normal Operation. Units: Position Unit/ Time Unit. |
| Standstill Set Point | REAL | This output is set to the Actual Position when SOS monitoring begins. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Output 1 [O1] | unknown | unknown | unknown | not stated | — | — |
| Reset Required [RR] | unknown | unknown | unknown | not stated | — | — |
| Fault Present [FP] | unknown | unknown | unknown | not stated | — | — |
| Diagnostic Code | unknown | unknown | unknown | not stated | — | — |
| SS2 Fault Type | unknown | unknown | unknown | not stated | — | — |
| SOS Fault Type | unknown | unknown | unknown | not stated | — | — |
| Stop Monitor Delay Active | unknown | unknown | unknown | not stated | — | — |
| Check Delay Active | unknown | unknown | unknown | not stated | — | — |
| Speed Limit | unknown | unknown | unknown | not stated | — | — |
| Deceleration Ramp | unknown | unknown | unknown | not stated | — | — |
| Standstill Set Point | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### Operands — operands (table-4)

Language: shared or unspecified; form: unspecified; instruction: SS2.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| SS2 Active | BOOL | tag | The SS2 instruction writes the SS2 Active status to this tag. OFF(0): SS2 not active ON(1): SS2 active SS2 Active is set to ON(1) when SS2 is requested after being reset. SS2 Active is reset to OFF(0) when the SS2 function resets. Tip: Assign the SS2 Active operand to the SS2 Active member of the safety output tag structure corresponding to the motion safety instance of the drive module. The corresponding Axis Safety Status updates automatically in the drive axis tag structure to enable coordination of the motion task with the safety task. |
| SS2 Fault | BOOL | tag | The SS2 instruction writes the SS2 Fault status to this tag. OFF(0): Not faulted ON(1): Faulted SS2 Fault is set to ON (1) for the following fault types and corresponding conditions: Configuration Fault An instruction input operand value is out of range. Deceleration Fault The axis speed exceeded the defined speed limit value. Maximum Time Fault Stop Delay time expires and axis speed is greater than Standstill Speed. SFX Instruction Not Ready Fault The feedback used for monitoring is not valid or the SFX instruction is not running when SS2 is requested. Tip: Assign the SS2 Fault operand to the SS2 Fault member of the safety output tag structure corresponding to the motion safety instance of the drive module. The corresponding Axis Safety Faults tag updates automatically in the drive axis tag structure to enable coordination of the motion task with the safety task. |
| SOS Active | BOOL | tag | The SS2 instruction writes the SOS Active status to this tag. OFF(0): SOS not active ON(1): SOS active Tip: Assign the SOS Active operand to the SOS Active member of the safety output tag structure corresponding to the motion safety instance of the drive module. The corresponding Axis Safety Status updates automatically in the drive axis tag structure to enable coordination of the motion task with the safety task. |
| SOS Standstill | BOOL | tag | The SS2 instruction writes the SOS Standstill status to this tag. OFF(0): Speed or position not at standstill. ON(1): Speed or position is within standstill limits. Tip: Assign the SOS Standstill operand to the SOS Standstill member of the safety output tag structure corresponding to the motion safety instance of the drive module. The corresponding Axis Safety Status updates automatically in the drive axis tag structure to enable coordination of the motion task with the safety task. |
| SOS Fault | BOOL | tag | The SS2 instruction writes the SOS Fault status to this tag. OFF(0): Not faulted ON(1): Faulted SOS Fault is set to ON (1) state for the following fault types and corresponding conditions: Configuration Fault An instruction input operand value is out of range. Standstill Position Fault Standstill deadband was exceeded while monitoring. Standstill Speed Fault Standstill speed limit was exceeded while monitoring. SFX Instruction Not Ready Fault The feedback used for monitoring is not valid or the SFX instruction is not running when SS2 is requested. Tip: Assign the SOS Fault operand to the SOS Fault member of the safety output tag structure corresponding to the motion safety instance of the drive module. The corresponding Axis Safety Faults tag updates automatically in the drive axis tag structure to enable coordination of the motion task with the safety task. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SS2 Active | unknown | unknown | unknown | not stated | — | — |
| SS2 Fault | unknown | unknown | unknown | not stated | — | — |
| SOS Active | unknown | unknown | unknown | not stated | — | — |
| SOS Standstill | unknown | unknown | unknown | not stated | — | — |
| SOS Fault | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Structure operands are shared by multiple instructions.
- Shared / unspecified: The following table provides the operands used for configuring the instruction.
- Shared / unspecified: The following table explains the instruction inputs.
- Shared / unspecified: 1Some safety standards require monitoring the transition of the reset input. When the reset is used to reset a safety function, additional logic may be required to verify a transition of the reset input from High-to-Low or Low-to-High.
- Shared / unspecified: This table explains the instruction outputs. The outputs are external tags (safety output modules) or internal tags used in other logic routines.
- Shared / unspecified: This table explains instruction outputs that are written to the user-specified tag.

## Source uncertainties and extraction notices

- **missing-source-type** (table-1, Restart Type): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-1, Cold Start Type): The source has no separate data-type value for this field; consult its description and format.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/drivesafety/ss2.html` — SHA-256 `ab6c7c7c891f7ad5c316dd809134b9e0f3d91c78b6884a697a2fe9461bcac977`
  - Instruction Set → drivesafety → Safe Stop 2 (SS2)
