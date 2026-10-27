# Safe Operating Stop (SOS)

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
Safe Operating Stop is used with a CIP safety drive that supplies the speed and position of a motor or axis and a Safe Feedback Interface (SFX) instruction to scale the feedback. During operation, the SOS instruction signals with the SOS Standstill output when the motor speed is at or below the Standstill Speed or position, depending on the Mode input.
```

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: SOS.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Safety Control | SAFE_OPERATING_STOP | tag | Data structure required for proper operation of instruction. |
| Restart Type |  | list item | This input selects the Restart Type for the instruction. MANUAL (0) A 0 to 1 transition of the Reset input is required after Request has been removed to enable the instruction to operate. AUTOMATIC (1) The instruction will reset when the Request has been removed and no fault is present [FP] = OFF(0). Once reset, the instruction will be able to operate. ATTENTION: Only use Automatic Restart in applications where it is determined that no unsafe conditions occur from its use. |
| Cold Start Type |  | list item | This input selects the behavior when applying controller power or a controller mode change to Run. MANUAL (0) A 0 to 1 transition of the Reset input is required with the Request removed to enable the instruction to operate. AUTOMATIC (1) The instruction resets when the Request has been removed. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Safety Control | unknown | unknown | unknown | not stated | — | — |
| Restart Type | unknown | unknown | unknown | not stated | — | — |
| Cold Start Type | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: SOS.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Mode | SINT | immediate tag | This operand selects speed or position checking Range: 1 or 2. 1: Position Check 2: Speed Check |
| Check Delay | INT | immediate tag | This operand defines the delay time between the SOS function request and the start of standstill monitoring. Range: 0 to 32767 Units: milliseconds (Ms) |
| Standstill Speed | REAL | immediate tag | This input sets the maximum speed that is allowed before the instruction will fault after Check Delay expires. Range: &gt;= 0 |
| Standstill Deadband | REAL | immediate tag | This operand sets the maximum incremental deviation from the position that is captures at the expiration of Check Delay. If the maximum deviation is exceeded then this instruction will fault. Range: &gt;= 0 |
| Feedback SFX | SAFETY_FEEDBACK_INTERFACE | tag | This operand provides position and velocity data. Assign this operand to the SFX instruction Safety Control tag that is used by the SOS instruction. The following members of the SFX Safety Control tag are used: FeedbackSFX.FeedbackPosition Units: Feedback Counts FeedbackSFX.ActualSpeed Units: Postion Unit / Time Unit FeedbackSFX.PositionScalingOut Units: Feedback Counts / Position Unit |
| Request | BOOL | tag | This operand enables the SOS function. ON(1): allows SOS function to begin monitoring. OFF(0): allows function reset according to Restart Type |
| Reset1 | BOOL | tag | This operand resets the SOS function. An OFF(0) to ON(1) transition resets the SOS function and Fault Present [FP] provided the Request is OFF(0) and any fault condition has been removed. The Reset Required [RR] output indicates when a reset is required to reset the function. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Mode | unknown | unknown | unknown | not stated | — | Range: 1 or 2. |
| Check Delay | unknown | unknown | unknown | not stated | — | Range: 0 to 32767 Units: milliseconds (Ms) |
| Standstill Speed | unknown | unknown | unknown | not stated | — | Range: &gt;= 0 |
| Standstill Deadband | unknown | unknown | unknown | not stated | — | Range: &gt;= 0 |
| Feedback SFX | unknown | unknown | unknown | not stated | — | — |
| Request | unknown | unknown | unknown | not stated | — | — |
| Reset1 | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Operands — operands (table-3)

Language: shared or unspecified; form: unspecified; instruction: SOS.

| Operand | Data Type | Description |
| --- | --- | --- |
| Output 1 [O1] | BOOL | ON(1): Indicates the instruction is executing and the function is not faulted. OFF(0): One of the following occurs: |
| Reset Required [RR] | BOOL | ON(1): Indicates that an Reset is required to restart the instruction and or to clear faults. See Reset Input for Reset sequence. OFF(0): Normal operation under Automatic Restart operation. |
| Fault Present [FP] | BOOL | ON(1): A fault is present in the instruction. OFF(0): The instruction is operating normally. |
| Diagnostic Code | SINT | This output indicates the diagnostic status of the instruction. See Diagnostic Codes and Corrective Actions for specific codes and actions. |
| Fault Type | SINT | This output indicates the type of fault that occurred. See the Fault Codes and Corrective Actions section for specific codes and actions. |
| Check Delay Active | BOOL | ON(1): Indicates that Check Delay timer is active. |
| Standstill Set Point | REAL | This output shows the position that was captured at the end of the Check Delay period. This position is the standstill position used in Position Check Mode. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Output 1 [O1] | unknown | unknown | unknown | not stated | — | — |
| Reset Required [RR] | unknown | unknown | unknown | not stated | — | — |
| Fault Present [FP] | unknown | unknown | unknown | not stated | — | — |
| Diagnostic Code | unknown | unknown | unknown | not stated | — | — |
| Fault Type | unknown | unknown | unknown | not stated | — | — |
| Check Delay Active | unknown | unknown | unknown | not stated | — | — |
| Standstill Set Point | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### Operands — operands (table-4)

Language: shared or unspecified; form: unspecified; instruction: SOS.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| SOS Active | BOOL | tag | The SOS instruction writes the SOS Active status to this tag. OFF(0): SOS not active ON(1): SOS active Tip: Assign the SOS Active operand to the SOS Active member of the safety output tag structure corresponding to the motion safety instance of the drive module. The corresponding Axis Safety Status updates automatically in the drive axis tag structure to enable coordination of the motion task with the safety task. |
| SOS Standstill | BOOL | tag | The SOS instruction writes the SOS Standstill status to this tag. OFF(0): Speed or position not at standstill. ON(1): Speed or position is within standstill limits. Tip: Assign the SOS Standstill operand to the SOS Standstill member of the safety output tag structure corresponding to the motion safety instance of the drive module. The corresponding Axis Safety Status updates automatically in the drive axis tag structure to enable coordination of the motion task with the safety task. |
| SOS Fault | BOOL | tag | The SOS instruction writes the SOS Fault status to this tag. OFF(0): Not Faulted ON(1): Faulted SOS Fault bit to be set to ON (1) state for the following fault type and corresponding condition: Configuration Fault An instruction input operand value is out of range. Standstill Position Fault Standstill deadband was exceeded while monitoring. Standstill Speed Fault Standstill speed limit was exceeded while monitoring. SFX Instruction Not Ready Fault The feedback used for monitoring is not valid or the SFX instruction is not running when SOS is requested. Tip: Assign the SOS Fault operand to the SOS Fault member of the safety output tag structure corresponding to the motion safety instance of the drive module. The corresponding Axis Safety Faults tag updates automatically in the drive axis tag structure to enable coordination of the motion task with the safety task. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SOS Active | unknown | unknown | unknown | not stated | — | — |
| SOS Standstill | unknown | unknown | unknown | not stated | — | — |
| SOS Fault | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Structure operands are shared by multiple instructions.
- Shared / unspecified: The rung in condition is no longer true
- Shared / unspecified: An instruction fault has occurred
- Shared / unspecified: The following table provides operands used for configuring the instruction.
- Shared / unspecified: The following table explains the instruction inputs.
- Shared / unspecified: 1Some safety standards require monitoring the transition of the reset input. When the reset is used to reset a safety function, additional logic may be required to verify a transition of the reset input from High-to-Low or Low-to-High.
- Shared / unspecified: This table explains instruction outputs. The outputs are external tags (safety output modules) or internal tags used in other logic routines.
- Shared / unspecified: This table explains instruction outputs that are written to the user-specified tag.

## Source uncertainties and extraction notices

- **missing-source-type** (table-1, Restart Type): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-1, Cold Start Type): The source has no separate data-type value for this field; consult its description and format.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/drivesafety/sos.html` — SHA-256 `eb5a36de02eeeb61e4e3b92894ecd8a5fb4d1a1210871101cf7fc31cc65432d5`
  - Instruction Set → drivesafety → Safe Operating Stop (SOS)
