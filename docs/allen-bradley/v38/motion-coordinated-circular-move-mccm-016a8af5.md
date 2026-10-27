# Motion Coordinated Circular Move (MCCM)

Logix Designer v38 · instruction

Use the Motion Coordinated Circular Move (MCCM) instruction to initiate a two or three-dimensional circular coordinated move for the specified axes within a Cartesian coordinate system.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram; Ladder Diagram and Structured Text |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text; Ladder Diagram and Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 |  |
| FBD | unspecified |  |  |
| ST | instruction | table-2 | table-6 |

## Source syntax

**ST**

```text
MCCM (CoordinateSystem, MotionControl, MoveType, Position, CircleType, Via/Center/Radius, Direction, Speed, SpeedUnits, AccelRate, AccelUnits, DecelRate, DecelUnits, Profile, AccelJerk, DecelJerk, JerkUnits,Terminationtype, Merge, Mergespeed, CommandTolerance, LockPosition, LockDirection, EventDistance, CalculatedData);
```

| MCCM argument | Position | Matching source fields |
| --- | --- | --- |
| CoordinateSystem | 1 | table-2 row 1 |
| MotionControl | 2 | table-2 row 2 |
| MoveType | 3 | table-2 row 3 |
| Position | 4 | table-2 row 4 |
| CircleType | 5 | table-2 row 5 |
| Via/Center/Radius | 6 | table-2 row 6 |
| Direction | 7 | table-2 row 7 |
| Speed | 8 | table-2 row 8 |
| SpeedUnits | 9 | table-2 row 9 |
| AccelRate | 10 | table-2 row 10 |
| AccelUnits | 11 | table-2 row 11 |
| DecelRate | 12 | table-2 row 12 |
| DecelUnits | 13 | table-2 row 13 |
| Profile | 14 | table-2 row 14 |
| AccelJerk | 15 | table-2 row 15 |
| DecelJerk | 16 | table-2 row 16 |
| JerkUnits | 17 | table-2 row 17 |
| Terminationtype | 18 | table-2 row 18 |
| Merge | 19 | table-2 row 19 |
| Mergespeed | 20 | table-2 row 20 |
| CommandTolerance | 21 | table-2 row 21 |
| LockPosition | 22 | table-2 row 22 |
| LockDirection | 23 | table-2 row 23 |
| EventDistance | 24 | table-2 row 24 |
| CalculatedData | 25 | table-2 row 25 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram and Structured Text — operands (table-2)

Language: shared or unspecified; form: instruction; instruction: MCCM.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Coordinate System | COORDINATE_SYSTEM | Tag | Coordinated group of axes. Reference to coordinated group of axes. For controllers that support the REF_TO motion data types, the coordinate system operand type can be replaced by the REF_TO_COORDINATE_SYSTEM type. |
| Motion Control | MOTION_INSTRUCTION | Tag | Structure used to access instruction status parameters. |
| Move Type | SINT, INT, or DINT | Immediate or Tag | Select the Move Type: 0 = Absolute 1 = Incremental |
| Position | REAL | Array tag [ ] | [coordinate units] |
| Circle Type | SINT, INT, or DINT | Immediate or Tag | 0 = Via 1 = Center 2 = Radius 3 = Center Incremental |
| Via/Center/Radius | REAL | array tag[] (via/center) Immediate or tag (radius) | [coordinate units] |
| Direction | SINT, INT, or DINT | Immediate or Tag |  |
| Speed | SINT, INT, DINT, or REAL | Immediate or Tag | [coordinate units] |
| Speed Units | SINT, INT, or DINT | Immediate | 0 = Units per Sec 1 = % of Maximum 4= Units per MasterUnit |
| Accel Rate | SINT, INT, DINT, or REAL | Immediate or Tag | [coordinate units] |
| Accel Units | SINT, INT, or DINT | Immediate | 0 = Units per Sec2 1 = % of Maximum 4= Units per MasterUnit2 |
| Decel Rate | SINT, INT, DINT, or REAL | Immediate or Tag | [coordinate units] |
| Decel Units | SINT, INT, or DINT | Immediate | 0 = Units per Sec2 1 = % of Maximum 4= Units per MasterUnit2 |
| Profile | SINT, INT, or DINT | Immediate | 0 = Trapezoidal 1 = S-curve |
| Accel Jerk | SINT, INT, DINT, or REAL | Immediate or Tag | You must always enter values for the Accel and Decel Jerk operands. This instruction only uses the values if the Profile is configured as S-curve. Accel Jerk is the acceleration jerk rate for the coordinate system. Decel Jerk is the deceleration jerk rate for the coordinate system. Enter the jerk rates in these Jerk Units. 0 = Units per sec3 1 = % of Maximum 2 = % of Time 4 = Units per MasterUnit3 6 = % of Time-Master Driven Use these values to get started. Accel Jerk = 100 (% of Time) Decel Jerk = 100 (% of Time) Jerk Units = 2 |
| Decel Jerk | SINT, INT, DINT, or REAL | Immediate or Tag | You must always enter values for the Accel and Decel Jerk operands. This instruction only uses the values if the Profile is configured as S-curve. Accel Jerk is the acceleration jerk rate for the coordinate system. Decel Jerk is the deceleration jerk rate for the coordinate system. Enter the jerk rates in these Jerk Units. 0 = Units per sec3 1 = % of Maximum 2 = % of Time 4 = Units per MasterUnit3 6 = % of Time-Master Driven Use these values to get started. Accel Jerk = 100 (% of Time) Decel Jerk = 100 (% of Time) Jerk Units = 2 |
| Jerk Units | SINT, INT, or DINT | Immediate or Tag | You must always enter values for the Accel and Decel Jerk operands. This instruction only uses the values if the Profile is configured as S-curve. Accel Jerk is the acceleration jerk rate for the coordinate system. Decel Jerk is the deceleration jerk rate for the coordinate system. Enter the jerk rates in these Jerk Units. 0 = Units per sec3 1 = % of Maximum 2 = % of Time 4 = Units per MasterUnit3 6 = % of Time-Master Driven Use these values to get started. Accel Jerk = 100 (% of Time) Decel Jerk = 100 (% of Time) Jerk Units = 2 |
| Termination Type | SINT, INT, or DINT | Immediate or Tag | 0 = Actual Tolerance 1 = No Settle 2 = Command Tolerance 3 = No Decel 4 = Follow Contour Velocity Constrained 5 = Follow Contour Velocity Unconstrained 6 = Command Tolerance Programmed See Choose a Termination Type in the Related Topics section below. |
| Merge | SINT, INT, or DINT | Immediate | 0 = Disabled 1 = Coordinated Motion 2 = All Motion |
| Merge Speed | SINT, INT, or DINT | Immediate | 0 = Programmed 1 = Current |
| Command Tolerance | REAL | Immediate Real or Tag | The position on a coordinated move where blending should start. This parameter is used in place of Command Tolerance in the Coordinate System if Termination Type 6 is used. Tip: Termination type 2 is identical to Termination Type 6 except the Command Tolerance value from the coordinate system is used and this parameter is ignored. |
| Lock Position | REAL | Immediate or Tag | Position on the Master Axis where a Slave should start following the master after the move has been initiated on the Slave Axis. See the Structure section below for more information. |
| Lock Direction | UINT32 | Immediate | Specifies the conditions when the Lock Position should be used. See the Structure section below for more information. |
| Event Distance | REAL ARRAY or 0 | Array | The position(s) on a move measured from the end of the move. See the Structure section below for more information. |
| Calculated Data | REAL ARRAY or 0 | Array | Master Distance(s) (or time) needed from the beginning of the move to the Event Distance point. See the Structure section below for more information. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Coordinate System | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |
| Move Type | unknown | unknown | unknown | not stated | — | — |
| Position | unknown | unknown | unknown | not stated | — | — |
| Circle Type | unknown | unknown | unknown | not stated | — | — |
| Via/Center/Radius | unknown | unknown | unknown | not stated | — | — |
| Direction | unknown | unknown | unknown | not stated | — | — |
| Speed | unknown | unknown | unknown | not stated | — | — |
| Speed Units | unknown | unknown | unknown | not stated | — | Maximum 4= Units per MasterUnit |
| Accel Rate | unknown | unknown | unknown | not stated | — | — |
| Accel Units | unknown | unknown | unknown | not stated | — | Maximum 4= Units per MasterUnit2 |
| Decel Rate | unknown | unknown | unknown | not stated | — | — |
| Decel Units | unknown | unknown | unknown | not stated | — | Maximum 4= Units per MasterUnit2 |
| Profile | unknown | unknown | unknown | not stated | — | — |
| Accel Jerk | unknown | unknown | unknown | not stated | — | Maximum 2 = % of Time 4 = Units per MasterUnit3 6 = % of Time-Master Driven Use these values to get started. |
| Decel Jerk | unknown | unknown | unknown | not stated | — | Maximum 2 = % of Time 4 = Units per MasterUnit3 6 = % of Time-Master Driven Use these values to get started. |
| Jerk Units | unknown | unknown | unknown | not stated | — | Maximum 2 = % of Time 4 = Units per MasterUnit3 6 = % of Time-Master Driven Use these values to get started. |
| Termination Type | unknown | unknown | unknown | not stated | — | — |
| Merge | unknown | unknown | unknown | not stated | — | — |
| Merge Speed | unknown | unknown | unknown | not stated | — | — |
| Command Tolerance | unknown | unknown | unknown | not stated | — | — |
| Lock Position | unknown | unknown | unknown | not stated | — | — |
| Lock Direction | unknown | unknown | unknown | not stated | — | — |
| Event Distance | unknown | unknown | unknown | not stated | — | — |
| Calculated Data | unknown | unknown | unknown | not stated | — | — |

<a id="table-6"></a>

### Motion Control — members (table-6)

Language: ST; form: instruction; instruction: MCCM.

| Mnemonic | Description |
| --- | --- |
| .EN (Enable) Bit 31 | The Enable bit is set when the rung transitions from false to true and resets when the rung goes from true to false. |
| .DN (Done) Bit 29 | The Done bit sets when the coordinated instruction has been verified and queued successfully. Because it’s set at the time it’s queued it may appear as set when a runtime error is encountered during the verify operation after it comes out of the queue. It resets when the rung transitions from false to true. |
| .ER (Error) Bit 28 | The Error bit resets when the rung transitions from false to true. It sets when the coordinated move fails to initiate successfully. It can also be set with the Done bit when a queued instruction encounters a runtime error. |
| .IP (In Process) Bit 26 | The In Process bit sets when the coordinated move is successfully initiated. It resets when there is a succeeding move and the coordinated move reaches the new position, or when there is no succeeding move and the coordinated move reaches the termination type specifications, or when the coordinated move is superseded by another MCCM or MCLM instruction with a Merge Type of Coordinated Move or when terminated by an MCS or an MCSD instruction. |
| .AC (Active) Bit 23 | When you have a coordinated move instruction queued, the Active bit lets you know which instruction is controlling the motion. It sets when the coordinated move becomes active. It is reset when the Process Complete bit is set or when the instruction is stopped. |
| .PC (Process Complete) Bit 27 | The Process Complete bit is reset when the rung transitions from false to true. It is set when there is no succeeding move and the coordinated move reaches the new position, or when there is a succeeding move and the coordinated move reaches the specified termination type. |
| .ACCEL (Acceleration Bit) Bit 01 | The Acceleration bit sets while the coordinated move is in the acceleration phase. It resets while the coordinated move is in the constant velocity or deceleration phase, or when coordinated motion concludes. |
| .DECEL (Deceleration Bit) Bit 02 | The Deceleration bit sets while the coordinated move is in the deceleration phase. It resets while the coordinated move is in the constant velocity or acceleration phase, or when coordinated motion concludes. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN (Enable) Bit 31 | unknown | unknown | unknown | not stated | — | — |
| .DN (Done) Bit 29 | unknown | unknown | unknown | not stated | — | — |
| .ER (Error) Bit 28 | unknown | unknown | unknown | not stated | — | — |
| .IP (In Process) Bit 26 | unknown | unknown | unknown | not stated | — | — |
| .AC (Active) Bit 23 | unknown | unknown | unknown | not stated | — | — |
| .PC (Process Complete) Bit 27 | unknown | unknown | unknown | not stated | — | — |
| .ACCEL (Acceleration Bit) Bit 01 | unknown | unknown | unknown | not stated | — | — |
| .DECEL (Deceleration Bit) Bit 02 | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction. See Data Conversions.
- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.
- ST / instruction: When entering enumerations for the operand value in structured text, multiple word enumerations must be entered without spaces. For example: when entering Decel Units the value is entered as unitspersec2 rather than Units per Sec2 as displayed in the ladder logic.
- ST / instruction: Use the entries in this table as a guide when entering structured text operands.
- ST / instruction: The Coordinate System operand specifies the system of motion axes that define the dimensions of a Cartesian coordinate system. For this release, the coordinate system supports up to three (3) primary axes. Only the axes configured as primary axes (up to 3) are included in speed calculations. Only primary axes participate in the actual circular move.
- ST / instruction: The following control bits are affected by the MCCM instruction.
- ST / instruction: The Move Type operand determines the method used by the position array to indicate the path of the coordinated move and the method the via/center/radius parameter uses to indicate the via and center circle positions. The options are: Absolute or Incremental.
- ST / instruction: When an axis is configured for rotary operation, absolute moves are handled in the same manner as with linear axes. When the axis position exceeds the Unwind parameter, an error is generated.
- ST / instruction: The sign of the specified position array is interpreted by the controller as the direction for the move. Negative position values instruct the interpolator to move the rotary axis in a negative direction to obtain the desired absolute position. A positive value indicates that positive motion is desired to reach the target position. To move to the unwind position in the negative direction a negative unwind position value must be used as 0 and -0 are treated as 0. When the position is greater than the unwind value, an error is generated. The axis can move through the unwind position but never incrementally more than one unwind value.
- ST / instruction: Incremental - the coordinate system moves the distance as defined by the position array at the specified Speed, using the Accel and Decel rates determined by the respective operands, along a circular path.
- ST / instruction: The specified distance is interpreted by the interpolator and can be positive or negative. Negative position values instruct the interpolator to move the rotary axis in a negative direction, while positive values indicate positive motion is desired to reach the target position.
- ST / instruction: The Position operand is a one dimensional array whose dimension is at least equivalent to the number of axes specified in the coordinate system. It is the position array that defines the new absolute or incremental position.
- ST / instruction: The Circle Type operand specifies how the array labeled via/center/radius is interpreted. The options are: Via, Circle, Radius, Center Incremental.
- ST / instruction: Via indicates that the via/center/radius array members specify a via point between the start and end points.
- ST / instruction: Center indicates that the via/center/radius array members contain the circle center.
- ST / instruction: Radius indicates that the first via/center/radius array member contains the radius. Other members are ignored. Radius is valid only in two-dimensional coordinate systems.
- ST / instruction: Center Incremental indicates that the via/center/radius array members define a position that always incrementally defines the center of the circle regardless of Move Type operand. Sign of the incremental value is measured from the start point to the center.
- ST / instruction: Depending on the selected Move Type and Circle Type, the via/center/radius position parameter defines the absolute or incremental value of a position along the circle, the center of the circle, or the radius of the circle as defined in the following table. If the Circle Type is via or center, the via/center/radius position parameter is a one-dimensional array, whose dimension is defined to be at least the equivalent of the number of axes specified in the coordinate system. If the Circle type is radius, the via/center/radius position parameter is a single value.
- ST / instruction: The Direction operand defines the rotational direction of a 2D circular move as either clockwise or counterclockwise according to the right-hand screw rule. For a 3D circular move the direction is either Shortest or Longest. In both 2D and 3D it can also indicate if the circular move is to be a full circle.
- ST / instruction: The Speed operand defines the maximum vector speed along the path of the coordinated move.
- ST / instruction: The Speed Units operand defines the units applied to the Speed operand either directly in coordinate units or as a percentage of the maximum values defined in the coordinate system.
- ST / instruction: The Accel Rate operand defines the maximum acceleration along the path of the coordinated move.
- ST / instruction: The Accel Units operand defines the units applied to the Accel Rate operand either directly in coordinate units of the specified coordinate system or as a percentage of the maximum values defined in the coordinate system.
- ST / instruction: The Decel Rate operand defines the maximum deceleration along the path of the coordinated move.
- ST / instruction: The Decel Units operand defines the units applied to the Decel Rate operand either directly in coordinate units of the specified coordinate system or as a percentage of the maximum values defined in the coordinate system.
- ST / instruction: The Profile operand determines whether the coordinated move uses a trapezoidal or an S-curve velocity profile.
- ST / instruction: Accel Jerk defines the maximum acceleration jerk for the programmed move. For more information on calculating Accel Jerk, refer to the Jerk Units section below.
- ST / instruction: Decel Jerk defines the maximum deceleration jerk for the programmed move. For more information on calculating Decel Jerk, refer to the Jerk Units section below.
- ST / instruction: The jerk units define the units that are applied to the values entered in the Accel Jerk and Decel Jerk operands. The values are entered directly in the position units of the specified coordinate system or as a percentage. When configured using % of Maximum, the jerk is applied as a percentage of the Maximum Acceleration Jerk and Maximum Deceleration Jerk operands specified in the coordinate system attributes. When configured using % of Time, the value is a percentage based on the Speed, Accel Rate, and Decel Rate specified in the instruction.
- ST / instruction: If you want to convert engineering units to % of Time, use these equations.
- ST / instruction: If you want to convert % of Time to engineering units, use these equations.
- ST / instruction: If you program tangent circles with different Jerk rates (Decel Jerk of first circle and Accel Jerk of the second circle), then you might get a slight velocity discontinuity at the intersection of the two circles. The size of the discontinuity depends on magnitude of the Jerk difference. In other words, the smaller the Jerk difference, the smaller the velocity glitch. Therefore, we recommend that you do not program Jerk rates on tangent circles.
- ST / instruction: For Master Driven Speed Control (MDSC), when all sequential instructions run in the same mode (Master Driven Mode or Time Driven Mode), then all termination types are supported. If the termination type switches in the coordinated motion queue, errors may generate depending on the sequence of motion types.
- ST / instruction: The following is only applicable if a move on a slave Coordinate System uses a Blending Termination Type (Termination Types 2, 3, or 6) and is programmed in MDSC mode.
- ST / instruction: If you use the Calculated Data returned in the last MCCM instruction of a motion sequence to program the length that the master axis has to move for the motion sequence to go PC, then there is the possibility that you will have to add a small safety margin to the Calculated Data. If you do not add this margin, there is a chance that the motion of the master axes completes before the entire motion sequence programmed on the Slave Coordinate System finishes. If this occurs, the last motion instruction on the Slave Coordinate System remains active and does not go PC. The value of the small safety margin is dependent on the Command Tolerance used for the first and last move in the motion sequence as follows:
- ST / instruction: CUP = Coarse Update Period
- ST / instruction: MAS = Master Axis Speed
- ST / instruction: If a Command Tolerance value of 100% is used for the first move in the sequence then:
- ST / instruction: SafetyMargin1 = CUP * MAS
- ST / instruction: else
- ST / instruction: SafetyMargin1 = CUP * MAS * .02
- ST / instruction: For all other moves in the blending sequence between first and last:
- ST / instruction: SafetyMargin2 = CUP * MAS * .02 * number of blending moves between 1st and last
- ST / instruction: If a Command Tolerance value of 100% is used for the last in the sequence then:
- ST / instruction: SafetyMargin3 = CUP * MAS
- ST / instruction: else
- ST / instruction: SafetyMargin3 = CUP * MAS * .02
- ST / instruction: Final SafetyMargin = SafetyMargin1 + SafetyMargin2 + SafetyMargin3
- ST / instruction: Once a sequence is programmed and verified, it will repeat.
- ST / instruction: Click the link Choose a Termination Type in the Related Topics section below for information.
- ST / instruction: The merge defines whether or not to turn the motion of all specified axes into a pure coordinated move. The options are: Merge Disabled, Coordinated Motion, or All Motion.
- ST / instruction: Merge Disabled - Any currently executing single axis motion instructions involving any axes defined in the specified coordinate system are not affected by the activation of this instruction, and result in superimposed motion on the affected axes. An error is flagged if a second instruction is initiated in the same coordinate system or in another coordinate system containing any axes in common with the coordinate system that is active.
- ST / instruction: Coordinated Motion - Any currently executing coordinated motion instructions involving the same specified coordinate system are terminated, and the active motion is blended into the current move at the speed defined in the merge speed parameter. Any pending coordinated motion instructions in the specified coordinate system are canceled. Any currently executing system single axis motion instructions involving any axes defined in the specified coordinate system are not affected by the activation of this instruction, and result in superimposed motion on the affected axes.
- ST / instruction: All Motion - Any currently executing single axis motion instructions involving any axes defined in the specified coordinate system and any currently executing coordinated motion instructions are terminated. The prior motion is merged into the current move at the speed defined in Merge Speed parameter. Any pending coordinated move instructions are canceled.
- ST / instruction: The Merge Speed operand defines whether the current speed or the programmed speed is used as the maximum speed along the path of the coordinated move when Merge is enabled. Current speed is the vector sum of all motion (for example, jogs, MAM’s, and geared motion) for all axes defined in the current coordinate system.
- ST / instruction: The MCCM Target Position Entry Dialog box is accessed by pressing the ellipsis button to the right of the position operand of the ladder instruction faceplate. The Target Position Entry box can only be accessed if the coordinate system for the instruction has been named, has a valid tag name for the Position operand that contains enough elements to accommodate the number of axes, selected a valid Move Type and a valid Circle Type. If these criteria have not been satisfied, an error message is displayed on the status bar.
- ST / instruction: Press the ellipsis and the Target Position Entry Position tab dialog box displays.
- ST / instruction: The Move Type and Circle Type selected govern the appearance of this dialog box. This table illustrates how the screen is affected by the combinations of Move Type and Circle Type selected.
- ST / instruction: MCCM is a transitional instruction:
- ST / instruction: In relay ladder, toggle the Rung-condition-in from false to true each time the instruction should execute.
- ST / instruction: In structured text, condition the instruction so that it only executes on a transition. See Structured Text Syntax.
- ST / instruction: See Input and Output Parameters Structure for Single Axis Motion Instructions for the input and output parameters that are available for the MCCM instruction via the Master Driven Speed Control (MDSC) function. Before any of these parameters is active, you must execute an MDCC instruction and it must be active (IP bit is set).

## Source uncertainties and extraction notices

- **missing-source-type** (table-6, .EN (Enable) Bit 31): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-6, .DN (Done) Bit 29): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-6, .ER (Error) Bit 28): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-6, .IP (In Process) Bit 26): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-6, .AC (Active) Bit 23): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-6, .PC (Process Complete) Bit 27): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-6, .ACCEL (Acceleration Bit) Bit 01): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-6, .DECEL (Deceleration Bit) Bit 02): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/motion_multiaxis_coordinated_motion/mccm.html` — SHA-256 `e6b5e33dba7474b2341d4fd22bebcd5afc9eaca864246c1bc326e367b6d5df71`
  - Instruction Set → motion_multiaxis_coordinated_motion → Motion Coordinated Circular Move (MCCM)
