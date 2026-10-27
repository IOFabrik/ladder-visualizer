# Safe Stop 1 (SS1)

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
Safe Stop 1 is used with a CIP safety drive that supplies speed and position of an axis or motor, and a Safety Feedback Interface (SFX) instruction to scale the feedback. During operation the SS1 instruction signals when the motor speed is at or below the Standstill Speed. The output is then used to initiate Safe Torque Off (STO) in the drive.
```

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: SS1.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Safety Control | SAFE_STOP_1 | tag | Data structure required for proper operation of instruction. |
| Restart Type |  | list item | This input selects the Restart Type for the instruction. MANUAL (0) A 0 to 1 transition of the Reset input is required after Request has been removed to enable the instruction to operate. AUTOMATIC (1) The instruction will reset when he Request has been removed and no fault is present [FP] = OFF(0). Once reset, the instruction will be able to operate. ATTENTION: Only use Automatic Restart in application situations where it is determined that no unsafe conditions will occur from its use. |
| Cold Start Type |  | list item | This input selects the behavior when applying controller power or a controller mode change to Run. MANUAL (0) A 0 to 1 transition of the Reset input is required with the Request removed to enable the instruction to operate. AUTOMATIC (1) The instruction resets when the Request has been removed. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Safety Control | unknown | unknown | unknown | not stated | — | — |
| Restart Type | unknown | unknown | unknown | not stated | — | — |
| Cold Start Type | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: SS1.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Stop Monitor Delay | INT | immediate tag | This operand defines the delay time between the SS1 function Request input and the start of the deceleration monitoring Stop Delay. See timing diagrams in Normal Operation for illustration of Stop Monitor Delay and SS1 timing. Range: 0 to 32767 Units: milliseconds |
| Stop Delay | DINT | immediate tag | This operand that defines the maximum time allowed for the motor to reach Standstill Speed after the Stop Monitor Delay time expires. This input is also used to compute a velocity ramp or deceleration that the axis must remain below during function execution. See timing diagrams in Normal Operation for illustration of Stop Delay and SS1 timing. Range: 1 to 3000000 Units: milliseconds |
| Standstill Speed | REAL | immediate tag | This operand defines the speed limit that is used to declare motion as stopped. The drive is at standstill when the speed detected is less than or equal to the configured Standstill Speed. See timing diagrams in Normal Operation for illustration of Standstill Speed and SS1 timing. Range: 0 Units: Position Units / Time Unit |
| Decel Ref Speed | REAL | immediate tag | This operand is used to compute a velocity ramp or deceleration that the axis must remain below during function execution. See timing diagrams in Normal Operation for illustration of Decel Ref Speed and SS1 timing. Range: 0 Units: Position Units / Time Unit |
| Decel Speed Tolerance | REAL | immediate tag | This operand is used to compute a velocity tolerance around the velocity ramp that the axis must remain below during function execution. See timing diagrams in Normal Operation for illustration of Decel Speed Tolerance and SS1 timing. Range: 0 Units: Position Units / Time Unit |
| Feedback SFX | SAFETY_FEEDBACK_INTERFACE | tag | This operand provides velocity data. Assign this operand to the Safety Controller tag of the SFX instruction that is used with this SS1 instruction. The following members of the SFX Safety Controller tag are used: FeedbackSFX.ActualVelocity is provided in Position Unit / Time Unit |
| Request | BOOL | tag | When set to ON(1) this operand initiates the SS1 function. Start Monitor Delay timer is started when SS1 begins. See diagrams in Normal Operation for illustrations of timing. |
| Reset1 | BOOL | tag | This operand resets the SS1 function. An OFF(0) to ON(1) transition resets the SS1 function and Fault Present [FP] provided the Request is OFF(0) and any fault condition has been removed. The Reset Required [RR] output indicates when a reset is required to reset the function. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Stop Monitor Delay | unknown | unknown | unknown | not stated | — | Range: 0 to 32767 Units: milliseconds |
| Stop Delay | unknown | unknown | unknown | not stated | — | Range: 1 to 3000000 Units: milliseconds |
| Standstill Speed | unknown | unknown | unknown | not stated | — | Range: 0 Units: Position Units / Time Unit |
| Decel Ref Speed | unknown | unknown | unknown | not stated | — | Range: 0 Units: Position Units / Time Unit |
| Decel Speed Tolerance | unknown | unknown | unknown | not stated | — | Range: 0 Units: Position Units / Time Unit |
| Feedback SFX | unknown | unknown | unknown | not stated | — | — |
| Request | unknown | unknown | unknown | not stated | — | — |
| Reset1 | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Operands — operands (table-3)

Language: shared or unspecified; form: unspecified; instruction: SS1.

| Operand | Data Type | Description |
| --- | --- | --- |
| Output 1 [O1] | BOOL | ON(1): Indicates the instruction is executing and the instruction is not faulted. OFF(0): Any of the conditions below: The rung condition is no longer true An instruction fault has occurred Monitoring sequence has completed successfully. The axis speed is less than or equal to the standstill speed before the end of Stop Delay time. This output is normally used to initiate Safe Torque Off in the drive that controls the axis being monitored the SS1 instruction. |
| Reset Required [RR] | BOOL | ON(1): Indicates that an Reset is required to restart the instruction and or to clear faults. See Reset Input for Reset sequence. OFF(0): Normal operation under Automatic Restart operation. |
| Fault Present [FP] | BOOL | ON(1): A fault is present in the instruction. OFF(0): The instruction is operating normally. |
| Diagnostic Code | SINT | This output indicates the diagnostic status of the instruction. See Diagnostic Codes and Corrective Actions for specific codes and actions. |
| Fault Type | SINT | This output indicates the type of fault that occurred. See the Fault Codes and Corrective Actions section for specific codes and actions. |
| Stop Monitor Delay Active | BOOL | ON(1): Indicates that Stop Monitor Delay timer is active. |
| Speed Limit | REAL | When Stop Delay is ON(1) this output indicates the real speed limit of the monitored axis. If this speed is exceeded then the instruction will fault. The speed limit will be a ramp function decreasing to zero during Stop Delay as shown in the figures in Normal Operation. Units: Position Unit/ Time Unit. |
| Deceleration Ramp | REAL | This output indicates the real time ramp function without the Deceleration Speed Tolerance term as shown in the figures in Normal Operation. Units: Position Unit/ Time Unit. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Output 1 [O1] | unknown | unknown | unknown | not stated | — | — |
| Reset Required [RR] | unknown | unknown | unknown | not stated | — | — |
| Fault Present [FP] | unknown | unknown | unknown | not stated | — | — |
| Diagnostic Code | unknown | unknown | unknown | not stated | — | — |
| Fault Type | unknown | unknown | unknown | not stated | — | — |
| Stop Monitor Delay Active | unknown | unknown | unknown | not stated | — | — |
| Speed Limit | unknown | unknown | unknown | not stated | — | — |
| Deceleration Ramp | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### Operands — operands (table-4)

Language: shared or unspecified; form: unspecified; instruction: SS1.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| SS1 Fault | BOOL | tag | SS1 instruction writes the SS1 Fault status to this tag. OFF(0): Not Faulted ON(1): Faulted SS1 Fault is set to ON(1) for the following fault types and corresponding conditions: Configuration Fault - An instruction input operand value is out of range. Deceleration Fault - The motor speed exceeded the computed speed limit ramp value. Maximum Time Fault - Stop Delay time expires and motor speed is Standstill Speed. Tip: Assign the SS1 fault operand to the SS1 Fault member of the safety output tag structure corresponding to the motion safety instance of the drive module. The corresponding Axis Fault Status updates automatically in the drive axis tag structure to enable coordination of the motion task with the safety task. |
| SS1 Active | BOOL | tag | The SS1 instruction writes the SS1 Active status to this tag. OFF(0): SS1 not active ON(1): SS1 active SS1 Active is set to ON(1) when SS1 is requested after being reset. SS1 Active is reset to OFF(0) when the SS1 function resets. Note: Assign the SS1 Active operand to the SS1 Active member of the safety output tag structure corresponding to the motion safety instance of the drive module. The corresponding Axis Safety Status updates automatically in the drive axis tag structure to enable coordination of the motion task with the safety task. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SS1 Fault | unknown | unknown | unknown | not stated | — | — |
| SS1 Active | unknown | unknown | unknown | not stated | — | — |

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

- `help/clinset/drivesafety/ss1.html` — SHA-256 `58a56888c28b3acc8a4c0678b6ea60d7c9ea16be2c3ccde734076fde4aed3c81`
  - Instruction Set → drivesafety → Safe Stop 1 (SS1)
