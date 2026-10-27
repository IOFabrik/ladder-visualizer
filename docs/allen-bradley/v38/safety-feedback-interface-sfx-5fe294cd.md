# Safety Feedback Interface (SFX)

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
| RLL | instruction | table-1, table-2, table-3 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: SFX.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Safety Control | SAFETY_FEEDBACK_INTERFACE | tag | Data structure required for proper operation of instruction. |
| Time Unit |  | list item | This operand scales the Actual Speed output according to the selected time unit. SECONDS (0) Actual Speed is in Position Units / Second MINUTES (1) Actual Speed is in Position Units / Minute |
| Position Scaling | REAL | immediate tag | The conversion factor required to convert position counts into user units. The value is evaluated once on rung true and Output 1 [O1] is ON(1). Range: 0 Units: Feedback Counts / Position Unit |
| Feedback Resolution | DINT | immediate tag | The number of Feedback Position counts per revolution of the safety feedback encoder. This value must match the value used by the drive’s Safety Feedback Object. Range: 0 |
| Unwind | DINT | immediate tag | The rollover point for Feedback Position. The value is evaluated once on rung true and Output 1 [O1] ON(1). 0: Unwind Disabled 0: Unwind Enabled Units: Feedback Counts / Unwind Cycle When set to 0, the rollover unwind is disabled. The Actual Position output will wrap around from (Unwind / Position Scaling) to 0 and vice versa depending on the direction of movement. |
| Home Position | REAL | immediate tag | The value assigned to the Actual Position after a successful instruction home. The value is read once after rung true and Output 1 [O1] is ON(1). Units: Position Units Tip: If Unwind is configured for a non-zero value, the Home Position must be between 0 and the Unwind Position. |
| Feedback Position | DINT | tag | Position counts input Units: Counts Tip: Enter the Primary Feedback Position tag member of the motion safety instance providing position. |
| Feedback Velocity | REAL | tag | Velocity input Units: Feedback Units/Second, where Feedback Units are revolutions. Tip: Enter the Primary Feedback Velocity tag member of the motion safety instance providing velocity. |
| Feedback Valid | BOOL | tag | Feedback Valid input indicates that the Feedback Position and Feedback Velocity are valid for use. OFF(0): Not Valid ON(1): Valid Tip: Enter the Feedback Valid tag member of the motion safety instance providing feedback. |
| Connection Faulted | BOOL | tag | This input indicates the connection status to and from the drive safety instance. OFF(0): OK ON(1): Fault Tip: Enter the Connection Faulted tag member of the motion safety instance used with this SFX instruction. |
| Home Trigger | BOOL | tag | A ON(1) to OFF(0) transition of this input sets the Actual Position output to the Home Position input value and sets the Safe Feedback Homed output to ON(1) state. Setting Home Trigger ON(1) clears Safe Feedback Homed and Output SFH outputs OFF(0). |
| Reset1 | BOOL | tag | This input clears an instruction fault provided the fault condition is not present. An OFF(0) to ON(1) transition of Reset clears, the Fault Present [FP], Fault Type and Diagnostic Code. The Fault Code is set to No Faults. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Safety Control | unknown | unknown | unknown | not stated | — | — |
| Time Unit | unknown | unknown | unknown | not stated | — | — |
| Position Scaling | unknown | unknown | unknown | not stated | — | Range: 0 Units: Feedback Counts / Position Unit |
| Feedback Resolution | unknown | unknown | unknown | not stated | — | Range: 0 |
| Unwind | unknown | unknown | unknown | not stated | — | — |
| Home Position | unknown | unknown | unknown | not stated | — | — |
| Feedback Position | unknown | unknown | unknown | not stated | — | — |
| Feedback Velocity | unknown | unknown | unknown | not stated | — | — |
| Feedback Valid | unknown | unknown | unknown | not stated | — | — |
| Connection Faulted | unknown | unknown | unknown | not stated | — | — |
| Home Trigger | unknown | unknown | unknown | not stated | — | — |
| Reset1 | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: SFX.

| Operand | Data Type | Description |
| --- | --- | --- |
| Output 1 [O1] | BOOL | ON(1): Indicates the instruction is executing and not faulted. OFF (0): The rung in condition is false. The instruction is faulted. |
| Fault Present [FP] | BOOL | ON(1): A fault is present in the instruction. OFF(0): The instruction is operating normally. |
| Safe Feedback Homed [SFH] | BOOL | Instruction output that indicates the instruction has successfully defined the home position. SFH will be in the same state as Safe Feedback Homed operand. OFF(0): Not Homed (Incremental Position Only) ON(1): Homed (Absolute Position Valid) |
| Actual Position | REAL | Instruction output that represents the position in Position Units. Units: Position Units If the instruction is faulted the Actual Position will no longer be updated and will display as 0. When the instruction rung-in-condition initially becomes TRUE the Actual position will begin to update from the initial value of zero. If Unwind is 0 then Actual Position will wrap around to 0 when the Actual Position reaches Unwind / Position Scaling for increasing position. The Actual Position will wrap from 0 to Unwind / Position Scaling for decreasing position. |
| Actual Cycles | DINT | When unwind is 0 the feedback is configured as a rotary application. In a rotary application each time the position exceeds the unwind value, or rollover point, the Actual Cycles is incremented. When rotation is in the negative direction and the position decreases past zero, the position wraps around to the unwind value and Actual Cycles is decremented. |
| Actual Speed | REAL | Instruction output that represents the speed of the motor from the safe feedback object converted to user defined units for speed. Units: Position Units / Second OR Position Units / Minute If the instruction is faulted the Actual Speed will no longer be calculated and will display as 0. |
| Fault Type | SINT | Indicates the type of fault. See the Fault Codes and Corrective Actions section for specific codes and actions. |
| Diagnostic Code | SINT | Indicates information about the cause of a fault. See the Diagnostic Codes and Corrective Actions section for specific codes and actions. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Output 1 [O1] | unknown | unknown | unknown | not stated | — | — |
| Fault Present [FP] | unknown | unknown | unknown | not stated | — | — |
| Safe Feedback Homed [SFH] | unknown | unknown | unknown | not stated | — | — |
| Actual Position | unknown | unknown | unknown | not stated | — | — |
| Actual Cycles | unknown | unknown | unknown | not stated | — | — |
| Actual Speed | unknown | unknown | unknown | not stated | — | — |
| Fault Type | unknown | unknown | unknown | not stated | — | — |
| Diagnostic Code | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Operands — operands (table-3)

Language: shared or unspecified; form: unspecified; instruction: SFX.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Safe Feedback Homed | BOOL | tag | This output indicates that the SFX instruction has successfully defined the home position. OFF(0): Not homed (SFX used for incremental position only) ON(1): Homed (Home Position set) Safe Feedback Homed transitions to OFF (0) when: SFX faults SFX rung in condition is False Home Trigger is ON(1) Tip: Assign this tag to the Safe Feedback Homed member of the safety output tag structure corresponding to the motion safety instance of the drive module. The corresponding Axis Safety Status RA tag updates automatically in the drive axis tag to enable coordination of the motion task with the safety task. |
| SFX Fault | BOOL | tag | This output indicates SFX Fault status. OFF(0): Not Faulted ON(1): Faulted - See Faults and Corrective Actions Tip: Assign this tag to the SFX Fault member of the safety output tag structure corresponding to the motion safety instance of the drive module. The corresponding Axis Safety Faults RA tag updates automatically in the drive axis tag structure to enable coordination of the motion task with the safety task. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Safe Feedback Homed | unknown | unknown | unknown | not stated | — | — |
| SFX Fault | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Structure operands are shared by multiple instructions.
- Shared / unspecified: The following table provides the operands that are used to configure the instruction.
- Shared / unspecified: 1Some safety standards require monitoring the transition of the reset input. When the reset is used to reset a safety function, additional logic may be required to verify a transition of the reset input from High-to-Low or Low-to-High.
- Shared / unspecified: This table explains instruction outputs. The outputs are external tags (safety output modules) or internal tags for used in other logic routines.
- Shared / unspecified: This table explains instruction outputs that are written to the user-specified tag.

## Source uncertainties and extraction notices

- **missing-source-type** (table-1, Time Unit): The source has no separate data-type value for this field; consult its description and format.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/drivesafety/sfx.html` — SHA-256 `5682e3b4280f277a42d6daf952124297a6ee69b6d31300658525c131d1533477`
  - Instruction Set → drivesafety → Safety Feedback Interface (SFX)
