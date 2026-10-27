# Motion Axis Time Cam (MATC)

Logix Designer v38 · instruction

The Motion Axis Time Cam (MATC) instruction provides electronic camming of an axis as a function of time or between any two axes in the Master Driven mode.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 | table-4 |
| FBD | unspecified |  |  |
| ST | instruction |  | table-4 |

## Source syntax

**ST**

```text
MATC(Axis, MotionControl, Direction, CamProfile, DistanceScaling, TimeScaling, ExecutionMode, ExecutionSchedule, LockPosition, CamType, LockDirection, InstructionMode);
```

| MATC argument | Position | Matching source fields |
| --- | --- | --- |
| Axis | 1 | table-2 row 1 |
| MotionControl | 2 | table-2 row 2 |
| Direction | 3 | table-2 row 3 |
| CamProfile | 4 | table-2 row 4 |
| DistanceScaling | 5 | table-2 row 5 |
| TimeScaling | 6 | table-2 row 6 |
| ExecutionMode | 7 | table-2 row 7 |
| ExecutionSchedule | 8 | table-2 row 8 |
| LockPosition | 9 | table-2 row 9 |
| CamType | 10 | table-2 row 10 |
| LockDirection | 11 | table-2 row 11 |
| InstructionMode | 12 | table-2 row 12 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: MATC.

| Operand | Type Tip: AXIS_CONSUMED is supported by Compact GuardLogix 5580, and CompactLogix 5380 controllers only. | Type Tip: AXIS_GENERIC is supported by the ControlLogix 5570 and the GuardLogix 5570 controllers only. | Format | Description |
| --- | --- | --- | --- | --- |
| Axis | AXIS_CIP_DRIVE AXIS_VIRTUAL | AXIS_CIP_DRIVE AXIS_SERVO AXIS_SERVO_DRIVE AXIS_GENERIC AXIS_GENERIC_DRIVE AXIS_VIRTUAL | Tag | The type of the axis to which the cam profile applies. Ellipsis launches the Axis Properties dialog. For controllers that support the REF_TO motion data types, the supported axis operand type can be replaced by an equivalent REF_TO type. |
| Motion Control | MOTION_INSTRUCTION | MOTION_INSTRUCTION | Tag | Structure used to access block status parameters. |
| Direction | DINT | DINT | Immediate | Relative direction of the Slave axis to the aster axis: 0 = Same – The Slave axis position values are in the same sense as the time or the Master axis position values. 1 = Opposite – The Slave axis position values are opposite sense of the time or the Master axis position value. 2 = Reverse – The current or previous direction of the cam is reversed on execution. When executed for the first time with Reverse selected, the control defaults the direction to Opposite.. 3 = Unchanged – this allows other cam parameters to be changed without altering the current or previous camming direction. When executed for the first time with Unchanged selected, the control defaults the direction to Same. |
| Cam Profile | CAM_PROFILE CAM_PROFILE_EXTENDED Note: CAM_PROFILE_EXTENDED is supported by Compact GuardLogix 5580, and CompactLogix 5380 controllers only. | CAM_PROFILE CAM_PROFILE_EXTENDED | Array | Tag name of the calculated Cam Profile array that is used to establish the Time/Slave or Master/Slave position relationship. Only the zero array element ([0]) is allowed for the Cam Profile array. Ellipsis launches Cam Profile Editor. Use the CAM_PROFILE_EXTENDED type for this operand to enable access to double precision (64-bit LREAL) cam data members. |
| Distance Scaling | REAL | REAL | Immediate or Tag | Scales the total distance covered by the Slave axis through the Cam profile. |
| Time Scaling | REAL | REAL | Immediate or Tag | When the Instruction Mode is Time Driven, scales the time interval covered by the Cam Profile. When the Instruction Mode is Master Driven, scales the total distance covered by the Master axis through the Cam Profile. |
| Execution Mode | DINT | DINT | Immediate | Determines if the Cam profile is executed only one time or repeatedly. 0 = Once – Once started, the Slave axis follows the Cam profile until the Cam boundary is crossed. On crossing of the Cam boundary, Cam motion on the Slave axis stops and the Process Complete bit is set. The Time Cam Status bit in Slave axis’ Motion Status word is reset. The Slave motion does not resume if the time or Master axis moves back into the Cam profile range. 1 = Continuous – Once started the Cam profile is executed indefinitely. This feature is useful in rotary applications where it is necessary that the Cam position run continuously in a rotary or reciprocating fashion. |
| Execution Schedule | DINT | DINT | Immediate | Selects the method for executing the Cam profile. 0 = Immediate – The Slave axis is immediately locked to the time, or the Master axis and the camming process begins. 1 = Pending – Lets user blend a new Time cam execution after an in-process time cam is finished. When Pending is selected, the Lock Position is ignored. |
| Lock Position | REAL | REAL | Immediate | When the Instruction Mode is Master Driven, the Lock Position is the Master axis absolute position where the Slave axis locks to the Master axis and starts following the Master axis. If Execution Schedule is Pending or Immediate, Lock Position is ignored. If the Instruction Mode is Time Driven, Lock Position is ignored. |
| Cam Type | DINT | DINT | Immediate | 0 = New Cam – New Cam should be used when the user wants the programmed cam to be a completely new cam. This is the default value for the Cam Type parameter and provides backward compatibility for the Studio 5000 Logix Designer application. 1 = Replace and Restart – The Replacement Cam replaces the Active Cam. The replacement happens without any consideration of velocity, acceleration, or jerk disturbances. 2 = Replace and Continue – The Replacement Cam replaces the Active Cam at any point, when it is in progress. At the replacement point the Replacement Cam starts to interpolate the Slave axis. This operand is new with version 34 of Logix Designer. |
| Lock Direction | DINT | DINT | Immediate Real or Tag | When the Instruction Mode is Master Driven, this determines the direction of the Master axis that generates Slave motion according to the Cam profile. 0 = None Tip: If the Instruction mode is Time Driven, then Lock Direction should be None. 1 = Immediate Forward Only – The Slave axis is immediately locked when the Master axis is moving in the forward direction. 2 = Immediate Reverse Only - The Slave axis is immediately locked when the Master axis is moving in the reverse direction. 3 = Position Forward Only - The Cam profile starts when the Master axis position crosses the Lock Position in the forward direction. 4 = Position Reverse Only - The Cam profile starts when the Master axis position crosses the Lock Position in the reverse direction. |
| Instruction Mode | DINT | DINT | Immediate | Specifies if a MATC should be executed in: 0 = Time Driven Mode - When executed, the Slave axis is synchronized with time by using the Cam profile. 1 = Master Driven Mode - When executed, the Slave axis is synchronized to the Master axis by using the Cam profile |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Axis | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |
| Direction | unknown | unknown | unknown | not stated | defaults the direction to Opposite.. | — |
| Cam Profile | unknown | unknown | unknown | not stated | — | — |
| Distance Scaling | unknown | unknown | unknown | not stated | — | — |
| Time Scaling | unknown | unknown | unknown | not stated | — | — |
| Execution Mode | unknown | unknown | unknown | not stated | — | — |
| Execution Schedule | unknown | unknown | unknown | not stated | — | — |
| Lock Position | unknown | unknown | unknown | not stated | — | — |
| Cam Type | unknown | unknown | unknown | not stated | default value for the Cam Type parameter and provides backward compatibility for the Studio 5000 Logix Designer application. | — |
| Lock Direction | unknown | unknown | unknown | not stated | — | — |
| Instruction Mode | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### MOTION_INSTRUCTION Structure — members (table-4)

Language: ST; form: instruction; instruction: MATC; structure: MOTION_INSTRUCTION.

| Mnemonic | Description |
| --- | --- |
| .EN (Enable) Bit 31 | It is set when the rung makes a False-to-True transition and remains set until the rung goes False. |
| .DN (Done) Bit 29 | It is set when the time cam is initiated. |
| .ER (Error) Bit 28 | It is set to indicate that the instruction detected an error, such as if you specified an unconfigured axis. |
| .IP (In Process) Bit 26 | It is set on positive rung transition and cleared if either superseded by another Motion Axis Time Cam command, or cancelled by a stop command, merge, shut down, or servo fault. |
| .AC (Active) Bit 23 Tip: Supported only on CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers. Controller differences are noted where applicable. For other controllers, the .AC bit appears on the instruction faceplate but is inactive and is always equal to False. | It is set when the cam begins interpolation of the Slave axis. It is reset when the Active cam execution completes or cancelled by a stop command, merge, shut down, or servo fault. |
| .PC (Process Complete) Bit 27 | It is cleared on positive rung transition and set in ONCE Execution Mode, when the time in Time Driven Mode or position of the Master axis in Master Driven mode leaves the range defined by the active Cam profile. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN (Enable) Bit 31 | unknown | unknown | unknown | not stated | — | — |
| .DN (Done) Bit 29 | unknown | unknown | unknown | not stated | — | — |
| .ER (Error) Bit 28 | unknown | unknown | unknown | not stated | — | — |
| .IP (In Process) Bit 26 | unknown | unknown | unknown | not stated | — | — |
| .AC (Active) Bit 23 Tip: Supported only on CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers. Controller differences are noted where applicable. For other controllers, the .AC bit appears on the instruction faceplate but is inactive and is always equal to False. | unknown | unknown | unknown | not stated | — | — |
| .PC (Process Complete) Bit 27 | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: MATC (Axis, MotionControl, Direction, CamProfile, DistanceScaling, TimeScaling, ExecutionMode, ExecutionSchedule, LockPosition, CamType, LockDirection, InstructionMode);
- ST / instruction: The operands are the same as the operands for the relay ladder MATC instruction. For the array operands, you do not have to include the array index. If you do not include the array index, the instruction starts with the first element in the array ([0]).
- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.
- ST / instruction: For the operands that require you to select from available options, enter your selection as:

## Source uncertainties and extraction notices

- **missing-source-type** (table-4, .EN (Enable) Bit 31): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .DN (Done) Bit 29): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .ER (Error) Bit 28): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .IP (In Process) Bit 26): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .AC (Active) Bit 23 Tip: Supported only on CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers. Controller differences are noted where applicable. For other controllers, the .AC bit appears on the instruction faceplate but is inactive and is always equal to False.): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .PC (Process Complete) Bit 27): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/motion-move-instructions/motion-axis-time-cam--matc-.html` — SHA-256 `c54ba73da98d436e6ba30aed313c85ab446f73683a15763aeda8a5ae9d2bcca4`
  - Instruction Set → motion-move-instructions → Motion Axis Time Cam (MATC)
