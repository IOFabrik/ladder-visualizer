# Motion Axis Move (MAM)

Logix Designer v38 · instruction

Use the Motion Axis Move (MAM) instruction to move an axis to a specified position.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Source syntax

**ST**

```text
MAM(Axis, MotionControl, MoveType, Position, Speed, SpeedUnits, AccelRate, AccelUnits, DecelRate, DecelUnits, Profile, AccelJerk, DecelJerk, JerkUnits, Merge, MergeSpeed, LockPosition, LockDirection, EventDistance, CalculatedData);
```

| MAM argument | Position | Matching source fields |
| --- | --- | --- |
| Axis | 1 | table-2 row 1 |
| MotionControl | 2 | table-2 row 2 |
| MoveType | 3 | table-2 row 3 |
| Position | 4 | table-2 row 12 |
| Speed | 5 | table-2 row 21 |
| SpeedUnits | 6 | table-2 row 22 |
| AccelRate | 7 | table-2 row 23 |
| AccelUnits | 8 | table-2 row 24 |
| DecelRate | 9 | table-2 row 25 |
| DecelUnits | 10 | table-2 row 26 |
| Profile | 11 | table-2 row 27 |
| AccelJerk | 12 | table-2 row 28 |
| DecelJerk | 13 | table-2 row 29 |
| JerkUnits | 14 | table-2 row 30 |
| Merge | 15 | table-2 row 31 |
| MergeSpeed | 16 | table-2 row 32 |
| LockPosition | 17 | table-2 row 33 |
| LockDirection | 18 | table-2 row 34 |
| EventDistance | 19 | table-2 row 35 |
| CalculatedData | 20 | table-2 row 36 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: MAM.

| Operand | Type Tip: AXIS_CONSUMED is supported by Compact GuardLogix 5580, and CompactLogix 5380 controllers only. | Type Tip: AXIS_GENERIC is supported by the ControlLogix 5570 and the GuardLogix 5570 controllers only. | Format | Description | Description | Description |
| --- | --- | --- | --- | --- | --- | --- |
| Axis | AXIS_CIP_DRIVE AXIS_VIRTUAL | AXIS_CIP_DRIVE AXIS_VIRTUAL AXIS_GENERIC_DRIVE AXIS_SERVO AXIS_SERVO_DRIVE | Tag | Name of the axis. For an Absolute or Incremental Master Offset move, enter the slave axis. For controllers that support the REF_TO motion data types, the supported axis operand type can be replaced by an equivalent REF_TO type. | Name of the axis. For an Absolute or Incremental Master Offset move, enter the slave axis. For controllers that support the REF_TO motion data types, the supported axis operand type can be replaced by an equivalent REF_TO type. | Name of the axis. For an Absolute or Incremental Master Offset move, enter the slave axis. For controllers that support the REF_TO motion data types, the supported axis operand type can be replaced by an equivalent REF_TO type. |
| Motion Control | MOTION_ INSTRUCTION | MOTION_ INSTRUCTION | Tag | Control tag for the instruction | Control tag for the instruction | Control tag for the instruction |
| Move type | DINT | DINT | Immediate or Tag | To | Use This Move Type | And Enter |
| Move type | DINT | DINT | Immediate or Tag | Move an axis to an absolute position | Absolute | 0 |
| Move type | DINT | DINT | Immediate or Tag | Move an axis a specified distance from where it is now | Incremental | 1 |
| Move type | DINT | DINT | Immediate or Tag | Move a Rotary axis to an absolute position in the shortest direction regardless of its current position | Rotary Shortest Path | 2 |
| Move type | DINT | DINT | Immediate or Tag | Move a Rotary axis to an absolute position in the positive direction regardless of its current position | Rotary Positive | 3 |
| Move type | DINT | DINT | Immediate or Tag | Move a Rotary axis to an absolute position in the negative direction regardless of its current position | Rotary Negative | 4 |
| Move type | DINT | DINT | Immediate or Tag | Offset the master value of a position cam to an absolute position | Absolute Master Offset | 5 |
| Move type | DINT | DINT | Immediate or Tag | Offset the master value of a position cam by an incremental distance | Incremental Master Offset | 6 |
| Move type | DINT | DINT | Immediate or Tag | See Choose a Move Type for a Rotary Axis below for more information about rotary moves. | See Choose a Move Type for a Rotary Axis below for more information about rotary moves. | See Choose a Move Type for a Rotary Axis below for more information about rotary moves. |
| Position | REAL | REAL | Immediate or Tag | Absolute position or incremental distance for the move | Absolute position or incremental distance for the move | Absolute position or incremental distance for the move |
| Position | REAL | REAL | Immediate or Tag | For This Move Type | Enter This Position Value | Enter This Position Value |
| Position | REAL | REAL | Immediate or Tag | Absolute | Position to Move to | Position to Move to |
| Position | REAL | REAL | Immediate or Tag | Incremental | Distance to Move | Distance to Move |
| Position | REAL | REAL | Immediate or Tag | Rotary Shortest Path | Position to move to. Enter a positive value that is less than the Position Unwind value. | Position to move to. Enter a positive value that is less than the Position Unwind value. |
| Position | REAL | REAL | Immediate or Tag | Rotary Positive | Position to move to. Enter a positive value that is less than the Position Unwind value. | Position to move to. Enter a positive value that is less than the Position Unwind value. |
| Position | REAL | REAL | Immediate or Tag | Rotary Negative | Position to move to. Enter a positive value that is less than the Position Unwind value. | Position to move to. Enter a positive value that is less than the Position Unwind value. |
| Position | REAL | REAL | Immediate or Tag | Absolute Master Offset | Absolute Offset Position | Absolute Offset Position |
| Position | REAL | REAL | Immediate or Tag | Incremental Master Offset | Incremental Offset Distance | Incremental Offset Distance |
| Speed | REAL | REAL | Immediate or Tag | Speed to move the axis in Speed Units | Speed to move the axis in Speed Units | Speed to move the axis in Speed Units |
| Speed Units | DINT | DINT | Immediate | Which units do you want to use for the Speed? Units per sec (0) % of Maximum (1) Time (3) Units per MasterUnit (4) Master Units (7) | Which units do you want to use for the Speed? Units per sec (0) % of Maximum (1) Time (3) Units per MasterUnit (4) Master Units (7) | Which units do you want to use for the Speed? Units per sec (0) % of Maximum (1) Time (3) Units per MasterUnit (4) Master Units (7) |
| Accel Rate | REAL | REAL | Immediate or Tag | Acceleration rate of the axis in Accel Units | Acceleration rate of the axis in Accel Units | Acceleration rate of the axis in Accel Units |
| Accel Units | DINT | DINT | Immediate | Which units do you want to use for the Accel Rate? Units per sec2 (0) % of Maximum (1) Time (3) Units per MasterUnit2 (4) Master Units (7) | Which units do you want to use for the Accel Rate? Units per sec2 (0) % of Maximum (1) Time (3) Units per MasterUnit2 (4) Master Units (7) | Which units do you want to use for the Accel Rate? Units per sec2 (0) % of Maximum (1) Time (3) Units per MasterUnit2 (4) Master Units (7) |
| Decel Rate | REAL | REAL | Immediate or Tag | Deceleration rate of the axis in Deceleration Units. | Deceleration rate of the axis in Deceleration Units. | Deceleration rate of the axis in Deceleration Units. |
| Decel Units | DINT | DINT | Immediate | Which units do you want to use for the Decel Rate? Units per sec2 (0) % of Maximum (1) Time (3) Units per MasterUnit2 (4) Master Units (7) | Which units do you want to use for the Decel Rate? Units per sec2 (0) % of Maximum (1) Time (3) Units per MasterUnit2 (4) Master Units (7) | Which units do you want to use for the Decel Rate? Units per sec2 (0) % of Maximum (1) Time (3) Units per MasterUnit2 (4) Master Units (7) |
| Profile | DINT | DINT | Immediate | Select the velocity profile to run for the move: Trapezoidal (0) S-Curve (1) | Select the velocity profile to run for the move: Trapezoidal (0) S-Curve (1) | Select the velocity profile to run for the move: Trapezoidal (0) S-Curve (1) |
| Accel Jerk | REAL | REAL | Immediate or Tag | The instruction only uses the jerk operands if the Profile is S-curve. You must always fill them in however. Accel Jerk is the acceleration jerk rate for the axis. Decel Jerk is the deceleration jerk rate for the axis. Use these values to get started. Accel Jerk = 100 Decel Jerk = 100 Jerk Units = 2 (% of Time) You can also enter the jerk rates in these Jerk Units. Units per sec3 (0) % of Maximum (1) % of Time (2) Time (3) Units per MasterUnit3 (4) % of Time-Master Driven (6) Master Units (7) | The instruction only uses the jerk operands if the Profile is S-curve. You must always fill them in however. Accel Jerk is the acceleration jerk rate for the axis. Decel Jerk is the deceleration jerk rate for the axis. Use these values to get started. Accel Jerk = 100 Decel Jerk = 100 Jerk Units = 2 (% of Time) You can also enter the jerk rates in these Jerk Units. Units per sec3 (0) % of Maximum (1) % of Time (2) Time (3) Units per MasterUnit3 (4) % of Time-Master Driven (6) Master Units (7) | The instruction only uses the jerk operands if the Profile is S-curve. You must always fill them in however. Accel Jerk is the acceleration jerk rate for the axis. Decel Jerk is the deceleration jerk rate for the axis. Use these values to get started. Accel Jerk = 100 Decel Jerk = 100 Jerk Units = 2 (% of Time) You can also enter the jerk rates in these Jerk Units. Units per sec3 (0) % of Maximum (1) % of Time (2) Time (3) Units per MasterUnit3 (4) % of Time-Master Driven (6) Master Units (7) |
| Decel Jerk | REAL | REAL | Immediate or Tag | The instruction only uses the jerk operands if the Profile is S-curve. You must always fill them in however. Accel Jerk is the acceleration jerk rate for the axis. Decel Jerk is the deceleration jerk rate for the axis. Use these values to get started. Accel Jerk = 100 Decel Jerk = 100 Jerk Units = 2 (% of Time) You can also enter the jerk rates in these Jerk Units. Units per sec3 (0) % of Maximum (1) % of Time (2) Time (3) Units per MasterUnit3 (4) % of Time-Master Driven (6) Master Units (7) | The instruction only uses the jerk operands if the Profile is S-curve. You must always fill them in however. Accel Jerk is the acceleration jerk rate for the axis. Decel Jerk is the deceleration jerk rate for the axis. Use these values to get started. Accel Jerk = 100 Decel Jerk = 100 Jerk Units = 2 (% of Time) You can also enter the jerk rates in these Jerk Units. Units per sec3 (0) % of Maximum (1) % of Time (2) Time (3) Units per MasterUnit3 (4) % of Time-Master Driven (6) Master Units (7) | The instruction only uses the jerk operands if the Profile is S-curve. You must always fill them in however. Accel Jerk is the acceleration jerk rate for the axis. Decel Jerk is the deceleration jerk rate for the axis. Use these values to get started. Accel Jerk = 100 Decel Jerk = 100 Jerk Units = 2 (% of Time) You can also enter the jerk rates in these Jerk Units. Units per sec3 (0) % of Maximum (1) % of Time (2) Time (3) Units per MasterUnit3 (4) % of Time-Master Driven (6) Master Units (7) |
| Jerk Units | DINT | DINT | Immediate | The instruction only uses the jerk operands if the Profile is S-curve. You must always fill them in however. Accel Jerk is the acceleration jerk rate for the axis. Decel Jerk is the deceleration jerk rate for the axis. Use these values to get started. Accel Jerk = 100 Decel Jerk = 100 Jerk Units = 2 (% of Time) You can also enter the jerk rates in these Jerk Units. Units per sec3 (0) % of Maximum (1) % of Time (2) Time (3) Units per MasterUnit3 (4) % of Time-Master Driven (6) Master Units (7) | The instruction only uses the jerk operands if the Profile is S-curve. You must always fill them in however. Accel Jerk is the acceleration jerk rate for the axis. Decel Jerk is the deceleration jerk rate for the axis. Use these values to get started. Accel Jerk = 100 Decel Jerk = 100 Jerk Units = 2 (% of Time) You can also enter the jerk rates in these Jerk Units. Units per sec3 (0) % of Maximum (1) % of Time (2) Time (3) Units per MasterUnit3 (4) % of Time-Master Driven (6) Master Units (7) | The instruction only uses the jerk operands if the Profile is S-curve. You must always fill them in however. Accel Jerk is the acceleration jerk rate for the axis. Decel Jerk is the deceleration jerk rate for the axis. Use these values to get started. Accel Jerk = 100 Decel Jerk = 100 Jerk Units = 2 (% of Time) You can also enter the jerk rates in these Jerk Units. Units per sec3 (0) % of Maximum (1) % of Time (2) Time (3) Units per MasterUnit3 (4) % of Time-Master Driven (6) Master Units (7) |
| Merge | DINT | DINT | Immediate | Do you want to turn all current axis motion into a pure move governed by this instruction regardless of the motion instructions currently in process? NO— Choose Disabled (0) YES — Choose Enabled (1) | Do you want to turn all current axis motion into a pure move governed by this instruction regardless of the motion instructions currently in process? NO— Choose Disabled (0) YES — Choose Enabled (1) | Do you want to turn all current axis motion into a pure move governed by this instruction regardless of the motion instructions currently in process? NO— Choose Disabled (0) YES — Choose Enabled (1) |
| Merge Speed | DINT | DINT | Immediate | If Merge is Enabled, which speed do you want to move at? Speed of this instruction — Select Programmed (0) Current speed of the axis — Select Current (1) | If Merge is Enabled, which speed do you want to move at? Speed of this instruction — Select Programmed (0) Current speed of the axis — Select Current (1) | If Merge is Enabled, which speed do you want to move at? Speed of this instruction — Select Programmed (0) Current speed of the axis — Select Current (1) |
| Lock Position | REAL | REAL | Immediate or Tag | Position on the Master Axis where a Slave should start following the master after the move has been initiated on the Slave Axis. See the Structure section below for more information. | Position on the Master Axis where a Slave should start following the master after the move has been initiated on the Slave Axis. See the Structure section below for more information. | Position on the Master Axis where a Slave should start following the master after the move has been initiated on the Slave Axis. See the Structure section below for more information. |
| Lock Direction | SINT, INT or DINT | SINT, INT or DINT | Immediate | Specifies the conditions when the Lock Position should be used. Valid Values = 0-4 Default = None (Enumeration 1-4 are currently not allowed in Time Driven or Time Based modes.) See the Structure section below for more information. | Specifies the conditions when the Lock Position should be used. Valid Values = 0-4 Default = None (Enumeration 1-4 are currently not allowed in Time Driven or Time Based modes.) See the Structure section below for more information. | Specifies the conditions when the Lock Position should be used. Valid Values = 0-4 Default = None (Enumeration 1-4 are currently not allowed in Time Driven or Time Based modes.) See the Structure section below for more information. |
| Event Distance | REAL ARRAY or 0 | REAL ARRAY or 0 | Array Tag | The position(s) on a move measured from the end of the move. See the Structure section below for more information. | The position(s) on a move measured from the end of the move. See the Structure section below for more information. | The position(s) on a move measured from the end of the move. See the Structure section below for more information. |
| Calculated Data | REAL ARRAY or 0 | REAL ARRAY 0 | Array Tag | Master Distance(s) (or time) needed from the beginning of the move to the Event Distance point. See the Structure section below for more information. | Master Distance(s) (or time) needed from the beginning of the move to the Event Distance point. See the Structure section below for more information. | Master Distance(s) (or time) needed from the beginning of the move to the Event Distance point. See the Structure section below for more information. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Axis | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |
| Move type | unknown | unknown | unknown | not stated | — | — |
| Position | unknown | unknown | unknown | not stated | — | — |
| Speed | unknown | unknown | unknown | not stated | — | — |
| Speed Units | unknown | unknown | unknown | not stated | — | — |
| Accel Rate | unknown | unknown | unknown | not stated | — | — |
| Accel Units | unknown | unknown | unknown | not stated | — | — |
| Decel Rate | unknown | unknown | unknown | not stated | — | — |
| Decel Units | unknown | unknown | unknown | not stated | — | — |
| Profile | unknown | unknown | unknown | not stated | — | — |
| Accel Jerk | unknown | unknown | unknown | not stated | — | — |
| Decel Jerk | unknown | unknown | unknown | not stated | — | — |
| Jerk Units | unknown | unknown | unknown | not stated | — | — |
| Merge | unknown | unknown | unknown | not stated | — | — |
| Merge Speed | unknown | unknown | unknown | not stated | — | — |
| Lock Position | unknown | unknown | unknown | not stated | — | — |
| Lock Direction | unknown | unknown | unknown | not stated | Default = None (Enumeration 1-4 are currently not allowed in Time Driven or Time Based modes.) See the Structure section below for more information. | — |
| Event Distance | unknown | unknown | unknown | not stated | — | — |
| Calculated Data | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/motion-move-instructions/motion-axis-move--mam-.html` — SHA-256 `953d7ebf5a7fe825ca4f1659cf85f26a645133067c8d5b94616ffcdd986e5476`
  - Instruction Set → motion-move-instructions → Motion Axis Move (MAM)
