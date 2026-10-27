# Motion Coordinated Linear Move (MCLM)

Logix Designer v38 · instruction

Use the Motion Coordinated Linear Move (MCLM) instruction to start a single or multi-dimensional linear coordinated move for the specified axes within a Cartesian coordinate system.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram; Ladder Diagram and Structured Text |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text; Ladder Diagram and Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 | table-4 |
| FBD | unspecified |  |  |
| ST | instruction | table-2 | table-4 |

## Source syntax

**ST**

```text
MCLM (CoordinateSystem, MotionControl, MoveType, Position, Speed, Speedunits, Accelrate, Accelunits, Decelrate, Decelunits, Profile, Acceljerk, Deceljerk, Jerkunits, TerminationType, Merge, Mergespeed, CommandTolerance,LockPosition, LockDirection, EventDistance, CalculatedData);
```

| MCLM argument | Position | Matching source fields |
| --- | --- | --- |
| CoordinateSystem | 1 | table-2 row 1 |
| MotionControl | 2 | No documented matching type/role |
| MoveType | 3 | table-2 row 3 |
| Position | 4 | table-2 row 4 |
| Speed | 5 | table-2 row 5 |
| Speedunits | 6 | table-2 row 6 |
| Accelrate | 7 | table-2 row 7 |
| Accelunits | 8 | table-2 row 8 |
| Decelrate | 9 | table-2 row 9 |
| Decelunits | 10 | table-2 row 10 |
| Profile | 11 | table-2 row 11 |
| Acceljerk | 12 | table-2 row 12 |
| Deceljerk | 13 | table-2 row 13 |
| Jerkunits | 14 | table-2 row 14 |
| TerminationType | 15 | table-2 row 15 |
| Merge | 16 | table-2 row 16 |
| Mergespeed | 17 | table-2 row 17 |
| CommandTolerance | 18 | table-2 row 18 |
| LockPosition | 19 | table-2 row 19 |
| LockDirection | 20 | table-2 row 20 |
| EventDistance | 21 | table-2 row 21 |
| CalculatedData | 22 | table-2 row 22 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram and Structured Text — operands (table-2)

Language: shared or unspecified; form: instruction; instruction: MCLM.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Coordinate System | COORDINATE_SYSTEM | Tag | Coordinated group of axes. Reference to coordinated group of axes.For controllers that support the REF_TO motion data types, the coordinate system operand type can be replaced by the REF_TO_COORDINATE_SYSTEM type. |
| otion Control | MOTION_INSTRUCTION | Tag | Structure used to access instruction status parameters. |
| Move Type | SINT, INT, or DINT | Immediate or Tag | Select the Move Type: 0 = Absolute 1 = Incremental |
| Position | REAL | Array tag [ ] | [coordinate units] |
| Speed | SINT, INT, DINT, or REAL | Immediate or Tag | [coordinate units] |
| Speed Units | SINT, INT, or DINT | Immediate | 0 = Units per Sec 1 = % of Maximum 4 = Units per MasterUnit |
| Accel Rate | SINT, INT, DINT, or REAL | Immediate or Tag | [coordinate units] |
| Accel Units | SINT, INT, or DINT | Immediate | 0 = Units per Sec2 1 = % of Maximum 4 = Units per MasterUnit2 |
| Decel Rate | SINT, INT, DINT, or REAL | Immediate or Tag | [coordinate units] |
| Decel Units | SINT, INT, or DINT | Immediate | 0 = Units per Sec2 1 = % of Maximum 4 = Units per MasterUnit2 |
| Profile | SINT, INT, or DINT | Immediate | 0 = Trapezoidal 1 = S-curve |
| Accel Jerk | SINT, INT, DINT, or REAL | Immediate or Tag | You must always enter values for the Accel and Decel Jerk operands. This instruction only uses the values if the Profile operand is configured as S-curve. Enter the jerk rates in these Jerk Units. 0 = Units per sec3 1 = % of Maximum 2 = % of Time 4 = Units per MasterUnit3 6 = % of Time-Master Driven Use these values to get started. Accel Jerk = 100 (% of Time) Decel Jerk = 100 (% of Time) Jerk Units = 2 |
| Decel Jerk | SINT, INT, DINT, or REAL | Immediate or Tag | You must always enter values for the Accel and Decel Jerk operands. This instruction only uses the values if the Profile operand is configured as S-curve. Enter the jerk rates in these Jerk Units. 0 = Units per sec3 1 = % of Maximum 2 = % of Time 4 = Units per MasterUnit3 6 = % of Time-Master Driven Use these values to get started. Accel Jerk = 100 (% of Time) Decel Jerk = 100 (% of Time) Jerk Units = 2 |
| Jerk Units | SINT, INT, or DINT | Immediate | You must always enter values for the Accel and Decel Jerk operands. This instruction only uses the values if the Profile operand is configured as S-curve. Enter the jerk rates in these Jerk Units. 0 = Units per sec3 1 = % of Maximum 2 = % of Time 4 = Units per MasterUnit3 6 = % of Time-Master Driven Use these values to get started. Accel Jerk = 100 (% of Time) Decel Jerk = 100 (% of Time) Jerk Units = 2 |
| Termination Type | SINT, INT, or DINT | Immediate or Tag | 0 = Actual Tolerance 1 = No Settle 2 = Command Tolerance 3 = No Decel 4 = Follow Contour Velocity Constrained 5 = Follow Contour Velocity Unconstrained 6 = Command Tolerance Programmed See Choose a Termination Type in the Related Topics section below. |
| Merge | SINT, INT, or DINT | Immediate | 0 = Disabled 1 = Coordinated Motion 2 = All Motion |
| Merge Speed | SINT, INT, or DINT | Immediate | 0 = Programmed 1 = Current |
| Command Tolerance | REAL | Immediate Real or Tag | The position on a coordinated move where blending should start. This parameter is used in place of Command Tolerance in the Coordinate System if Termination Type 6 is used. Tip: Termination type 2 is identical to Termination Type 6 except the Command Tolerance value from the coordinate system is used and this parameter is ignored. |
| Lock Position | REAL | Tag | Position on the Master Axis where a Slave should start following the master after the move has been initiated on the Slave Axis. See the Structure section below for more information. |
| Lock Direction | UINT32 | Immediate | Specifies the conditions when the Lock Position should be used. See the Structure section below for more information. |
| Event Distance | REAL ARRAY or 0 | Array Tag | The position(s) on a move measured from the end of the move. See the Structure section below for more information. |
| Calculated Data | REAL ARRAY or 0 | Array Tag | Master Distance(s) (or time) needed from the beginning of the move to the Event Distance point. See the Structure section below for more information. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Coordinate System | unknown | unknown | unknown | not stated | — | — |
| otion Control | unknown | unknown | unknown | not stated | — | — |
| Move Type | unknown | unknown | unknown | not stated | — | — |
| Position | unknown | unknown | unknown | not stated | — | — |
| Speed | unknown | unknown | unknown | not stated | — | — |
| Speed Units | unknown | unknown | unknown | not stated | — | Maximum 4 = Units per MasterUnit |
| Accel Rate | unknown | unknown | unknown | not stated | — | — |
| Accel Units | unknown | unknown | unknown | not stated | — | Maximum 4 = Units per MasterUnit2 |
| Decel Rate | unknown | unknown | unknown | not stated | — | — |
| Decel Units | unknown | unknown | unknown | not stated | — | Maximum 4 = Units per MasterUnit2 |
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

<a id="table-4"></a>

### Motion Control — members (table-4)

Language: shared or unspecified; form: instruction; instruction: MCLM.

| Mnemonic | Description |
| --- | --- |
| .EN (Enable) Bit 31 | The Enable bit is set when the rung transitions from false to true and resets when the rung goes from true to false. |
| .DN (Done) Bit 29 | The Done bit sets when the coordinated instruction has been verified and queued successfully. Because it’s set at the time it’s queued it may appear as set when a runtime error is encountered during the verify operation after it comes out of the queue. It resets when the rung transitions from false to true. |
| .ER (Error) Bit 28 | The Error bit is reset when the rung transitions from false to true. It is set when the coordinated move has not successfully initiated. It is also set with the Done Bit when a queued instruction encounters a runtime error. |
| .IP (In Process) Bit 26 | The In Process bit is set when the coordinated move is successfully initiated. It is reset when there is no succeeding move and the coordinated move reaches the new position, or when there is a succeeding move and the coordinated move reaches the specifications of the termination type, or when the coordinated move is superseded by another MCLM or MCCM instruction with a merge type of Coordinated Move, or when terminated by an MCS instruction. |
| .AC (Active) Bit 23 | When you have a coordinated move instruction queued, the Active bit lets you know which instruction is controlling the motion. It sets when the coordinated move becomes active. It is reset when the Process Complete bit is set or when the instruction is stopped. |
| .PC (Process Complete) Bit 27 | The Process Complete bit is reset when the rung transitions from false to true. It is set when there is no succeeding move and the coordinated move reaches the new position, or when there is a succeeding move and the coordinated move reaches the specified termination type. |
| .ACCEL (Acceleration Bit) Bit 00 | The Acceleration bit sets while the coordinated move is in the acceleration phase. It resets while the coordinated move is in the constant velocity or deceleration phase, or when coordinated motion concludes. |
| .DECEL (Deceleration Bit) Bit 01 | The Deceleration bit sets while the coordinated move is in the deceleration phase. It resets while the coordinated move is in the constant velocity or acceleration phase, or when coordinated motion concludes. |
| .CalculatedDataAvailable Bit 02 | The CalculatedDataAvailable bit is set in response to an Event Distance request in an instruction faceplate parameter for these instructions. |
| .TrackingMaster Bit 03 | The TrackingMaster bit is set when the acceleration is complete in MDSC Mode. This means that the Slave axis is synchronized to the Master Axis. It is reset when any of the following occurs on the slave axis: When the slave axis starts either to accelerate or decelerate for any reason, such as an MCD or a MAS being issued etc. The Slave Axis is linked to another Master axis. For this case the bit is set again in the new instruction status word when the Slave Axis starts tracking the new Master axis again. The slave axis is stopped. The Tracking Master is cleared as soon as the stop is initiated on the slave axis. This bit is never set when Lock Direction== NONE. Note that the Tracking Master bit on the slave is not affected by any operation (i.e. stop, MCD etc on the) master axis. The Tracking Master bit is always reset in Time Driven Mode. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN (Enable) Bit 31 | unknown | unknown | unknown | not stated | — | — |
| .DN (Done) Bit 29 | unknown | unknown | unknown | not stated | — | — |
| .ER (Error) Bit 28 | unknown | unknown | unknown | not stated | — | — |
| .IP (In Process) Bit 26 | unknown | unknown | unknown | not stated | — | — |
| .AC (Active) Bit 23 | unknown | unknown | unknown | not stated | — | — |
| .PC (Process Complete) Bit 27 | unknown | unknown | unknown | not stated | — | — |
| .ACCEL (Acceleration Bit) Bit 00 | unknown | unknown | unknown | not stated | — | — |
| .DECEL (Deceleration Bit) Bit 01 | unknown | unknown | unknown | not stated | — | — |
| .CalculatedDataAvailable Bit 02 | unknown | unknown | unknown | not stated | — | — |
| .TrackingMaster Bit 03 | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction. See Data Conversions.
- Shared / instruction: The Motion Coordinated Linear Move (MCLM) instruction performs a linear move using up to three (3) axes statically coupled as primary axes in a Cartesian coordinate system. You specify whether to use an absolute or incremental target position, the desired speed, maximum acceleration, maximum deceleration, acceleration jerk, deceleration jerk, and the units of each. The actual speed is a function of the programmed units of the speed (Units per sec, or % of Maximum, as configured for the coordinate system), and the combination of primary axes that are commanded to move. Each axis is commanded to move at a speed that allows all axes to reach the programmed endpoint (target position) at the same time.
- Shared / instruction: When you enter enumerations for the operand value in structured text, multiple word enumerations must be entered without spaces. For example: when entering Decel Units the value should be entered as unitspersec2 rather than Units per Sec2 as displayed in the ladder logic.
- Shared / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.
- Shared / instruction: Use the entries in this table as a guide when entering structured text operands.
- Shared / instruction: The Coordinate System operand specifies the set of motion axes that define the dimensions of a Cartesian coordinate system. For this release the coordinate system supports up to three (3) primary axes. Only those axes configured as primary axes are included in the coordinate velocity calculations.
- Shared / instruction: The following control bits are affected by the MCLM instruction.
- Shared / instruction: The Move Type operand specifies the method used to indicate the coordinated move path. The Move Type can be either Absolute or Incremental.
- Shared / instruction: Absolute - the axes move via a linear path to the position defined by the position array at the Speed, Accel Rate and Decel Rate as specified by the operands.
- Shared / instruction: When the axis is configured for rotary operation, an Absolute Move type behaves in the same manner as for a linear axis. When the axis position exceeds the Unwind parameter, it is unwound. In this way, axis position is never greater than the Unwind value nor less than zero.
- Shared / instruction: The sign of the specified position is interpreted by the interpolator and can be either positive or negative. Negative position values instruct the interpolator to move the rotary axis in a negative direction to obtain the desired absolute position, while positive values indicate that positive motion is desired to reach the target position. When the position value is greater than the unwind value, an error is generated. The axis never moves through more than one unwind cycle before stopping at an absolute position.
- Shared / instruction: Incremental - the coordinate system moves the distance as defined by the position array at the specified Speed, using the Accel and Decel rates determined by the respective operands, via a linear path.
- Shared / instruction: The specified distance is interpreted by the interpolator and can be positive or negative. Negative position values instruct the interpolator to move the axis in a negative direction, while positive values indicate positive motion is desired to reach the target position. Motion greater than one unwind cycle is allowed in Incremental mode.
- Shared / instruction: A one dimensional array, whose dimension is defined to be at least the equivalent of the number of axes specified in the coordinate system. The Position array defines either the new absolute or incremental position.
- Shared / instruction: The Speed operand defines the maximum vector speed along the path of the coordinated move.
- Shared / instruction: The Speed Units operand defines the units applied to the Speed operand either directly in coordinate units of the specified coordinate system or as a percentage of the maximum values defined in the coordinate system.
- Shared / instruction: The Accel Rate operand defines the maximum acceleration along the path of the coordinated move.
- Shared / instruction: The Accel Units operand defines the units applied to the Accel Rate operand either directly in coordinate units of the specified coordinate system or as a percentage of the maximum values defined in the coordinate system.
- Shared / instruction: The Decel Rate operand defines the maximum deceleration along the path of the coordinated move.
- Shared / instruction: The Decel Units operand defines the units applied to the Decel Rate operand either directly in coordinate units of the specified coordinate system or as a percentage of the maximum values defined in the coordinate system.
- Shared / instruction: The Profile operand determines whether the coordinated move uses a trapezoidal or S-curve velocity profile.
- Shared / instruction: The ControlLogix motion controller provides trapezoidal (linear acceleration and deceleration), and S-curve (controlled jerk) velocity profiles. A guide to the effects of these motion profiles on various application requirements is shown.
- Shared / instruction: The trapezoidal velocity profile is the most commonly used profile since it provides the most flexibility in programming subsequent motion and the fastest acceleration and deceleration times. The maximum change in velocity is specified by acceleration and deceleration. Since jerk is not a factor for trapezoidal profiles, it is considered infinite and is shown as series of vertical lines in this graph.
- Shared / instruction: S-curve velocity profiles are most often used when the stress on the mechanical system and load needs to be minimized. The S-curve profile, however, sacrifices acceleration and deceleration time compared to the trapezoidal. The maximum rate at which velocity can accelerate or decelerate is further limited by jerk.
- Shared / instruction: Coordinate motion acceleration and deceleration jerk rate calculations are performed when these instructions are started.
- Shared / instruction: The calculated Jerk Rate produces triangular acceleration and deceleration profiles, as shown in this diagram.
- Shared / instruction: For an S-curve move, the Jerk rate is determined based on the programmed velocity, acceleration, and deceleration values, not on the length of the move. Logix Designer software attempts to keep the Jerk rate constant when blending moves that have the same acceleration and deceleration values, even though the move may not be long enough to reach the programmed velocity (velocity-limited move).
- Shared / instruction: For S-curve moves that are programmed with a zero speed, the Jerk Rate is determined by the rate of speed programmed for the previous instruction with a non-zero speed.
- Shared / instruction: See the MCCD instruction for more details about the impact changes made by an MCCD instruction.
- Shared / instruction: Accel Jerk defines the maximum acceleration jerk for the programmed move. For more information on calculating Accel Jerk, refer to the Jerk Units section below.
- Shared / instruction: Decel Jerk defines the maximum deceleration jerk for the programmed move. For more information on calculating Decel Jerk, refer to the Jerk Units section below.
- Shared / instruction: The jerk units define the units that are applied to the values entered in the Accel Jerk and Decel Jerk operands. The values are entered directly in the position units of the specified coordinate system or as a percentage. When configured using % of Maximum, the jerk is applied as a percentage of the Maximum Acceleration Jerk and Maximum Deceleration Jerk operands specified in the coordinate system attributes. When configured using % of Time, the value is a percentage based on the Speed, Accel Rate, and Decel Rate specified in the instruction.
- Shared / instruction: For Master Driven Speed Control (MDSC), when all sequential instructions run in the same mode (Master Driven Mode or Time Driven Mode), then all termination types are supported. If the termination type switches in the coordinated motion queue, errors may generate depending on the sequence of motion types.
- Shared / instruction: The following is only applicable if a move on a slave Coordinate System uses a Blending Termination Type (Termination Types 2, 3, or 6) and is programmed in MDSC mode.
- Shared / instruction: If you use the Calculated Data returned in the last MCLM instruction of a motion sequence to program the length that the master axis has to move for the motion sequence to go PC, then there is the possibility that you will have to add a small safety margin to the Calculated Data. If you do not add this margin, there is a chance that the motion of the master axes completes before the entire motion sequence programmed on the Slave Coordinate System finishes. If this occurs, the last motion instruction on the Slave Coordinate System remains active and does not go PC. The value of the small safety margin is dependent on the Command Tolerance used for the first and last move in the motion sequence as shown:
- Shared / instruction: CUP = Coarse Update Period
- Shared / instruction: MAS = Master Axis Speed
- Shared / instruction: If a Command Tolerance value of 100% is used for the first move in the sequence then:
- Shared / instruction: SafetyMargin1 = CUP * MAS
- Shared / instruction: else
- Shared / instruction: SafetyMargin1 = CUP * MAS * .02
- Shared / instruction: For all other moves in the blending sequence between first and last:
- Shared / instruction: SafetyMargin2 = CUP * MAS * .02 * number of blending moves between 1st and last
- Shared / instruction: If a Command Tolerance value of 100% is used for the last in the sequence then:
- Shared / instruction: SafetyMargin3 = CUP * MAS
- Shared / instruction: else
- Shared / instruction: SafetyMargin3 = CUP * MAS * .02
- Shared / instruction: Final SafetyMargin = SafetyMargin1 + SafetyMargin2 + SafetyMargin3
- Shared / instruction: Once a sequence is programmed and verified, it repeats.
- Shared / instruction: The Merge operand determines whether or not to turn the motion of all specified axes into a pure coordinated move. The Merge options include: Merge Disabled, Coordinated Motion, or All Motion.
- Shared / instruction: Merge Disabled
- Shared / instruction: Any currently executing single axis motion instructions involving any axes defined in the specified coordinate system are not affected by the activation of this instruction, and results in superimposed motion on the affected axes. Also, any coordinated motion instructions involving the same specified coordinate system runs to completion based on its termination type.
- Shared / instruction: Coordinated Motion
- Shared / instruction: Any currently executing coordinated motion instructions involving the same specified coordinate system are terminated. The active motion is blended into the current move at the speed defined in the merge speed parameter. Any pending coordinated motion instructions are cancelled. Any currently executing system single axis motion instructions involving any axes defined in the specified coordinate system will not be affected by the activation of this instruction, and will result in superimposed motion on the affected axes.
- Shared / instruction: All Motion
- Shared / instruction: Any currently executing single axis motion instructions involving any axes defined in the specified coordinate system and any currently executing coordinated motion instructions are terminated. The prior motion is merged into the current move at the speed defined in Merge Speed parameter. Any pending coordinated move instructions are cancelled.
- Shared / instruction: The Merge Speed operand defines whether the current speed or the programmed speed is used as the maximum speed along the path of the coordinated move when Merge is enabled.
- Shared / instruction: Currently, Coordinated Motion only supports the queueing of one coordinated motion instruction. Therefore the MovePendingStatus bit and the MovePendingQueueFullStatus bit are always the same.
- Shared / instruction: A move from point A to point B is initiated as shown in the figure below. When the axis is at point C, a incremental merge to point D is initiated. As a result the current instruction is terminated at point C. The control computes the deceleration distance needed at point C along the vector AB from the current velocity to zero velocity. This distance is shown as vector CF. The imaginary point F is then calculated by adding the vector CF to point C. The resultant merged motion from C to D is shown in the illustration below. The motion follows the curved line starting from C then joins the straight line from F to D. Point D is calculated from the original point of the merge (point C) using the incremental data in the merge instruction. This path is identical as if the original programmed move was made from point A to F then from F to D with a termination type of No Decel.
- Shared / instruction: This example applies to linear merges.
- Shared / instruction: Attempting to merge a circular move can result in programming errors if the resultant path does not define a circle. The circle center in incremental mode is calculated from point C (the point of the merge). However, a circle must exist from point F (the calculated end of the deceleration) to the end of the merged move.
- Shared / instruction: The Merge for coordinated motion operates differently from a merge on an MAM. For the MCLM, any uncompleted motion at the point of the merge is discarded. For example, assume that you have a single axis MCLM programmed in incremental mode from a starting absolute position = 0 and with the programmed incremental distance = 4 units. If a merge occurs at an absolute position of 1 and the merge is another incremental move of 4 units, the move completes at a position = 5.
- Shared / instruction: If this example occurs on a MAM programmed in incremental mode, the final position = 8.
- Shared / instruction: The Target Position Entry Dialog for the MCLM instruction provides an easy format for editing Position. To gain access to the Target Position Entry dialog box you must have inserted the name of the coordinated system into the instruction, you must have a valid tag name entered in the position field with sufficient elements to handle the number of axes, and you must have selected a valid Move Type.
- Shared / instruction: To access the MCLM Instruction Target Position Entry Dialog box, press the ellipsis after the Position line on the instruction faceplate.
- Shared / instruction: Pressing the ellipsis button at the Position line of the ladder instruction faceplate calls the Target Position tab for editing the position values
- Shared / instruction: The dialog title indicates the Coordinate System and Tag Names for the instruction.
- Shared / instruction: The selected Move type governs the appearance and the availability of the Set Targets = Actuals button.
- Shared / instruction: When the Move Type is Absolute, the target column is entitled Target Position and when the Move Type is Incremental, the target column is entitled Target Increment and the Set Targets = Actuals button appears dimmed.
- Shared / instruction: MCLM is a transitional instruction:
- Shared / instruction: In relay ladder, toggle the Rung-condition-in from false to true each time the instruction should execute.
- Shared / instruction: In structured text, condition the instruction so that it only executes on a transition. See Structured Text Syntax.
- Shared / instruction: See Input and Output Parameters Structure for the input and output parameters that are available for the MCLM instruction via the Master Driven Speed Control (MDSC) function. Before any of these parameters are active, you must execute an MDCC instruction and it must be active (IP bit is set).

## Source uncertainties and extraction notices

- **missing-source-type** (table-4, .EN (Enable) Bit 31): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .DN (Done) Bit 29): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .ER (Error) Bit 28): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .IP (In Process) Bit 26): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .AC (Active) Bit 23): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .PC (Process Complete) Bit 27): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .ACCEL (Acceleration Bit) Bit 00): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .DECEL (Deceleration Bit) Bit 01): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .CalculatedDataAvailable Bit 02): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .TrackingMaster Bit 03): The source has no separate data-type value for this field; consult its description and format.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/motion_multiaxis_coordinated_motion/mclm.html` — SHA-256 `e91cd25d1b549a915ec090818082010ec4582bebd5668328a54b6ec9b0319db1`
  - Instruction Set → motion_multiaxis_coordinated_motion → Motion Coordinated Linear Move (MCLM)
