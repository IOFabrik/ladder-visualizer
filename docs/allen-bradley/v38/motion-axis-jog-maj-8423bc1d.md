# Motion Axis Jog (MAJ)

Logix Designer v38 · instruction

Use the Motion Axis Jog (MAJ) instruction to move an axis at a constant speed until you tell it to stop.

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
| ST | instruction | table-2 |  |

## Source syntax

**ST**

```text
AccelJerk, DecelJerk, JerkUnits, Merge, MergeSpeed LockPosition, LockDirection);
```

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: MAJ.

| Operand | Type Tip: AXIS_CONSUMED is supported by Compact GuardLogix 5580, and CompactLogix 5380 controllers only. | Type Tip: AXIS_GENERIC is supported by the ControlLogix 5570 and the GuardLogix 5570 controllers only. | Format | Description | Description |
| --- | --- | --- | --- | --- | --- |
| Axis | AXIS_CIP_DRIVE AXIS_VIRTUAL | AXIS_CIP_DRIVE AXIS_VIRTUAL AXIS_GENERIC_DRIVE AXIS_SERVO AXIS_SERVO_DRIVE | Tag | Name of the axis to jog. For controllers that support the REF_TO motion data types, the supported axis operand type can be replaced by an equivalent REF_TO type. | Name of the axis to jog. For controllers that support the REF_TO motion data types, the supported axis operand type can be replaced by an equivalent REF_TO type. |
| Motion Control | MOTION_INSTRUCTION | MOTION_INSTRUCTION | Tag | Control tag for the instruction. | Control tag for the instruction. |
| Direction | DINT | DINT | Immediate | For This Jog Direction | Enter |
| Direction | DINT | DINT | Immediate | Forward | 0 |
| Direction | DINT | DINT | Immediate | Reverse | 1 |
| Speed | REAL | REAL | Immediate or Tag | Speed to move the axis in Speed Units. | Speed to move the axis in Speed Units. |
| Speed Units | DINT | DINT | Immediate | Which units do you want to use for the Speed? Units per sec (0) % of Maximum (1) Units per MasterUnits (4) | Which units do you want to use for the Speed? Units per sec (0) % of Maximum (1) Units per MasterUnits (4) |
| Accel Rate | REAL | REAL | Immediate or Tag | Acceleration rate of the axis in Accel Units. | Acceleration rate of the axis in Accel Units. |
| Accel Units | DINT | DINT | Immediate | Which units do you want to use for the Accel Rate? Units per sec2 (0) % of Maximum (1) Units per MasterUnit2 (4) | Which units do you want to use for the Accel Rate? Units per sec2 (0) % of Maximum (1) Units per MasterUnit2 (4) |
| Decel Rate | REAL | REAL | Immediate or Tag | Deceleration rate to the axis in Deceleration Units. | Deceleration rate to the axis in Deceleration Units. |
| Decel Units | DINT | DINT | Immediate | Which units do you want to use for the Decel Rate? Units per sec2 (0) % of Maximum (1) Units per MasterUnit2 (4) | Which units do you want to use for the Decel Rate? Units per sec2 (0) % of Maximum (1) Units per MasterUnit2 (4) |
| Profile | DINT | DINT | Immediate | Select the velocity profile to run the jog: Trapezoidal (0) S-curve (1) | Select the velocity profile to run the jog: Trapezoidal (0) S-curve (1) |
| Accel Jerk | REAL | REAL | Immediate or Tag | You must always enter values for the Accel and Decel Jerk operands. This instruction only uses the values if the Profile is configured as S-curve. Accel Jerk is the acceleration jerk rate for the axis Decel Jerk is the deceleration jerk rate for the axis. Use these values to get started. Accel Jerk = 100 (% of Time) Decel Jerk = 100 (% of Time) Jerk units = 2 Enter the jerk rates in these Jerk Units. 0 = Units per sec3 1 = % of Maximum 2 = % of Time (use this value to get started) 4 = Units per MasterUnit3 6 = % of Time-Master Driven | You must always enter values for the Accel and Decel Jerk operands. This instruction only uses the values if the Profile is configured as S-curve. Accel Jerk is the acceleration jerk rate for the axis Decel Jerk is the deceleration jerk rate for the axis. Use these values to get started. Accel Jerk = 100 (% of Time) Decel Jerk = 100 (% of Time) Jerk units = 2 Enter the jerk rates in these Jerk Units. 0 = Units per sec3 1 = % of Maximum 2 = % of Time (use this value to get started) 4 = Units per MasterUnit3 6 = % of Time-Master Driven |
| Decel Jerk | REAL | REAL | Immediate or Tag | You must always enter values for the Accel and Decel Jerk operands. This instruction only uses the values if the Profile is configured as S-curve. Accel Jerk is the acceleration jerk rate for the axis Decel Jerk is the deceleration jerk rate for the axis. Use these values to get started. Accel Jerk = 100 (% of Time) Decel Jerk = 100 (% of Time) Jerk units = 2 Enter the jerk rates in these Jerk Units. 0 = Units per sec3 1 = % of Maximum 2 = % of Time (use this value to get started) 4 = Units per MasterUnit3 6 = % of Time-Master Driven | You must always enter values for the Accel and Decel Jerk operands. This instruction only uses the values if the Profile is configured as S-curve. Accel Jerk is the acceleration jerk rate for the axis Decel Jerk is the deceleration jerk rate for the axis. Use these values to get started. Accel Jerk = 100 (% of Time) Decel Jerk = 100 (% of Time) Jerk units = 2 Enter the jerk rates in these Jerk Units. 0 = Units per sec3 1 = % of Maximum 2 = % of Time (use this value to get started) 4 = Units per MasterUnit3 6 = % of Time-Master Driven |
| Jerk Units | DINT | DINT | Immediate | You must always enter values for the Accel and Decel Jerk operands. This instruction only uses the values if the Profile is configured as S-curve. Accel Jerk is the acceleration jerk rate for the axis Decel Jerk is the deceleration jerk rate for the axis. Use these values to get started. Accel Jerk = 100 (% of Time) Decel Jerk = 100 (% of Time) Jerk units = 2 Enter the jerk rates in these Jerk Units. 0 = Units per sec3 1 = % of Maximum 2 = % of Time (use this value to get started) 4 = Units per MasterUnit3 6 = % of Time-Master Driven | You must always enter values for the Accel and Decel Jerk operands. This instruction only uses the values if the Profile is configured as S-curve. Accel Jerk is the acceleration jerk rate for the axis Decel Jerk is the deceleration jerk rate for the axis. Use these values to get started. Accel Jerk = 100 (% of Time) Decel Jerk = 100 (% of Time) Jerk units = 2 Enter the jerk rates in these Jerk Units. 0 = Units per sec3 1 = % of Maximum 2 = % of Time (use this value to get started) 4 = Units per MasterUnit3 6 = % of Time-Master Driven |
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

- `help/clinset/motion-move-instructions/motion-axis-jog--maj-.html` — SHA-256 `6eecd0f39dc24e916ab2e43eb97109a2fe4921107b807faf6df7dfbb1693362f`
  - Instruction Set → motion-move-instructions → Motion Axis Jog (MAJ)
