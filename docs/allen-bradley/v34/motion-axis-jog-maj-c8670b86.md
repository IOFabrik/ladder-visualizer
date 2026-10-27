# Motion Axis Jog (MAJ)

Logix Designer v34 · instruction

Use the Motion Axis Jog (MAJ) instruction to move an axis at a constant speed until you tell it to stop.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers. Controller differences are noted where applicable.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified |  |  |
| ST | instruction | table-1 |  |

## Source syntax

**ST**

```text
MAJ(Axis,MotionControl, Direction,Speed, SpeedUnits, AccelRate, AccelUnits, DecelRate, DecelUnits, Profile,AccelJerk, DecelJerk, JerkUnits, Merge, MergeSpeed LockPosition, LockDirection);
```

| MAJ argument | Position | Matching source fields |
| --- | --- | --- |
| Axis | 1 | table-1 row 1 |
| MotionControl | 2 | table-1 row 2 |
| Direction | 3 | table-1 row 3 |
| Speed | 4 | table-1 row 6 |
| SpeedUnits | 5 | table-1 row 7 |
| AccelRate | 6 | table-1 row 8 |
| AccelUnits | 7 | table-1 row 9 |
| DecelRate | 8 | table-1 row 10 |
| DecelUnits | 9 | table-1 row 11 |
| Profile | 10 | table-1 row 12 |
| AccelJerk | 11 | table-1 row 13 |
| DecelJerk | 12 | table-1 row 14 |
| JerkUnits | 13 | table-1 row 15 |
| Merge | 14 | table-1 row 16 |
| MergeSpeed LockPosition | 15 | No documented matching type/role |
| LockDirection | 16 | table-1 row 19 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: MAJ.

| Operand | Type CompactLogix 5370, Compact GuardLogix 5370, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480 | Type ControlLogix 5570, GuardLogix 5570, ControlLogix 5580, and GuardLogix 5580 controllers | Format | Description | Description |
| --- | --- | --- | --- | --- | --- |
| Axis | AXIS_CIP_DRIVE AXIS_VIRTUAL | AXIS_CIP_DRIVE AXIS_VIRTUAL AXIS_GENERIC_DRIVE AXIS_SERVO AXIS_SERVO_DRIVE | Tag | Name of the axis to jog. | Name of the axis to jog. |
| Motion Control | MOTION_INSTRUCTION | MOTION_INSTRUCTION | Tag | Control tag for the instruction. | Control tag for the instruction. |
| Direction | DINT | DINT | Immediate or Tag | For This Jog Direction | Enter |
| Direction | DINT | DINT | Immediate or Tag | Forward | 0 |
| Direction | DINT | DINT | Immediate or Tag | Reverse | 1 |
| Speed | REAL | REAL | Immediate or Tag | Speed to move the axis in Speed Units. | Speed to move the axis in Speed Units. |
| Speed Units | DINT | DINT | Immediate | Which units do you want to use for the Speed? Units per sec (0) % of Maximum (1) Units per MasterUnits (4) | Which units do you want to use for the Speed? Units per sec (0) % of Maximum (1) Units per MasterUnits (4) |
| Accel Rate | REAL | REAL | Immediate or Tag | Acceleration rate of the axis in Accel Units. | Acceleration rate of the axis in Accel Units. |
| Accel Units | DINT | DINT | Immediate | Which units do you want to use for the Accel Rate? Units per sec2 (0) % of Maximum (1) Units per MasterUnit2 (4) | Which units do you want to use for the Accel Rate? Units per sec2 (0) % of Maximum (1) Units per MasterUnit2 (4) |
| Decel Rate | REAL | REAL | Immediate or Tag | Deceleration rate to the axis in Deceleration Units. | Deceleration rate to the axis in Deceleration Units. |
| Decel Units | DINT | DINT | Immediate | Which units do you want to use for the Decel Rate? Units per sec2 (0) % of Maximum (1) Units per MasterUnit2 (4) | Which units do you want to use for the Decel Rate? Units per sec2 (0) % of Maximum (1) Units per MasterUnit2 (4) |
| Profile | DINT | DINT | Immediate | Select the velocity profile to run the jog: Trapezoidal (0) S-curve (1) | Select the velocity profile to run the jog: Trapezoidal (0) S-curve (1) |
| Accel Jerk | REAL | REAL | Immediate or Tag | You must always enter values for the Accel and Decel Jerk operands. This instruction only uses the values if the Profile is configured as S-curve. Accel Jerk is the acceleration jerk rate for the axis Decel Jerk is the deceleration jerk rate for the axis.Use these values to get started. Accel Jerk = 100 (% of Time) Decel Jerk = 100 (% of Time) Jerk units = 2Enter the jerk rates in these Jerk Units. 0 = Units per sec3 1 = % of Maximum 2 = % of Time (use this value to get started) 4 = Units per MasterUnit3 6 = % of Time-Master Driven | You must always enter values for the Accel and Decel Jerk operands. This instruction only uses the values if the Profile is configured as S-curve. Accel Jerk is the acceleration jerk rate for the axis Decel Jerk is the deceleration jerk rate for the axis.Use these values to get started. Accel Jerk = 100 (% of Time) Decel Jerk = 100 (% of Time) Jerk units = 2Enter the jerk rates in these Jerk Units. 0 = Units per sec3 1 = % of Maximum 2 = % of Time (use this value to get started) 4 = Units per MasterUnit3 6 = % of Time-Master Driven |
| Decel Jerk | REAL | REAL | Immediate or Tag | You must always enter values for the Accel and Decel Jerk operands. This instruction only uses the values if the Profile is configured as S-curve. Accel Jerk is the acceleration jerk rate for the axis Decel Jerk is the deceleration jerk rate for the axis.Use these values to get started. Accel Jerk = 100 (% of Time) Decel Jerk = 100 (% of Time) Jerk units = 2Enter the jerk rates in these Jerk Units. 0 = Units per sec3 1 = % of Maximum 2 = % of Time (use this value to get started) 4 = Units per MasterUnit3 6 = % of Time-Master Driven | You must always enter values for the Accel and Decel Jerk operands. This instruction only uses the values if the Profile is configured as S-curve. Accel Jerk is the acceleration jerk rate for the axis Decel Jerk is the deceleration jerk rate for the axis.Use these values to get started. Accel Jerk = 100 (% of Time) Decel Jerk = 100 (% of Time) Jerk units = 2Enter the jerk rates in these Jerk Units. 0 = Units per sec3 1 = % of Maximum 2 = % of Time (use this value to get started) 4 = Units per MasterUnit3 6 = % of Time-Master Driven |
| Jerk Units | DINT | DINT | Immediate | You must always enter values for the Accel and Decel Jerk operands. This instruction only uses the values if the Profile is configured as S-curve. Accel Jerk is the acceleration jerk rate for the axis Decel Jerk is the deceleration jerk rate for the axis.Use these values to get started. Accel Jerk = 100 (% of Time) Decel Jerk = 100 (% of Time) Jerk units = 2Enter the jerk rates in these Jerk Units. 0 = Units per sec3 1 = % of Maximum 2 = % of Time (use this value to get started) 4 = Units per MasterUnit3 6 = % of Time-Master Driven | You must always enter values for the Accel and Decel Jerk operands. This instruction only uses the values if the Profile is configured as S-curve. Accel Jerk is the acceleration jerk rate for the axis Decel Jerk is the deceleration jerk rate for the axis.Use these values to get started. Accel Jerk = 100 (% of Time) Decel Jerk = 100 (% of Time) Jerk units = 2Enter the jerk rates in these Jerk Units. 0 = Units per sec3 1 = % of Maximum 2 = % of Time (use this value to get started) 4 = Units per MasterUnit3 6 = % of Time-Master Driven |
| Merge | DINT | DINT | Immediate | Do you want to turn all current axis motion into a pure jog governed by this instruction regardless of the motion instructions currently in process? NO — Choose Disabled (0) YES — Choose Enabled (1) | Do you want to turn all current axis motion into a pure jog governed by this instruction regardless of the motion instructions currently in process? NO — Choose Disabled (0) YES — Choose Enabled (1) |
| Merge Speed | DINT | DINT | Immediate | If Merge is Enabled, which speed do you want to jog at? Speed of this instruction — Choose Programmed = 0 Current speed of the axis — Choose Current = 1 | If Merge is Enabled, which speed do you want to jog at? Speed of this instruction — Choose Programmed = 0 Current speed of the axis — Choose Current = 1 |
| Lock Position | REAL | REAL | Immediate or Tag | Position on the Master Axis where a Slave should start following the master after the move has been initiated on the Slave Axis. See the Structure section below for more information. | Position on the Master Axis where a Slave should start following the master after the move has been initiated on the Slave Axis. See the Structure section below for more information. |
| Lock Direction | UINT32 | UINT32 | Immediate or Tag | Specifies the conditions when the Lock Position should be used. See the Structure section below for more information. | Specifies the conditions when the Lock Position should be used. See the Structure section below for more information. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Axis | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |
| Direction | unknown | unknown | unknown | not stated | — | — |
| Speed | unknown | unknown | unknown | not stated | — | — |
| Speed Units | unknown | unknown | unknown | not stated | — | — |
| Accel Rate | unknown | unknown | unknown | not stated | — | — |
| Accel Units | unknown | unknown | unknown | not stated | — | — |
| Decel Rate | unknown | unknown | unknown | not stated | — | — |
| Decel Units | unknown | unknown | unknown | not stated | — | — |
| Profile | unknown | unknown | unknown | not stated | — | — |
| Accel Jerk | unknown | unknown | unknown | not stated | — | Maximum 2 = % of Time (use this value to get started) 4 = Units per MasterUnit3 6 = % of Time-Master Driven |
| Decel Jerk | unknown | unknown | unknown | not stated | — | Maximum 2 = % of Time (use this value to get started) 4 = Units per MasterUnit3 6 = % of Time-Master Driven |
| Jerk Units | unknown | unknown | unknown | not stated | — | Maximum 2 = % of Time (use this value to get started) 4 = Units per MasterUnit3 6 = % of Time-Master Driven |
| Merge | unknown | unknown | unknown | not stated | — | — |
| Merge Speed | unknown | unknown | unknown | not stated | — | — |
| Lock Position | unknown | unknown | unknown | not stated | — | — |
| Lock Direction | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `15004.htm` — SHA-256 `e52d0c08589b6cbc85cca9137d1c40df1f5049ae0c4ef64c8be4505ce633829d`
  - Instruction Set → Motion Move Instructions → Motion Axis Jog (MAJ)
- `21411.htm` — SHA-256 `d4dc324e22982bb28b15661759a68f1e9966f81ca50c221ff84404148bc3b45b`
  - Instruction Set → Motion Move Instructions → Motion Axis Jog (MAJ)
