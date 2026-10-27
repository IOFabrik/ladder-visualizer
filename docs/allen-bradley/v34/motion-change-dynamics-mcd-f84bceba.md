# Motion Change Dynamics (MCD)

Logix Designer v34 · instruction

Use the Motion Change Dynamics (MCD) instruction to selectively change the speed, acceleration rate, or deceleration rate of a move profile or a jog profile in process.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers. Controller differences are noted where applicable.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram; Ladder Diagram and Structured Text |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text; Ladder Diagram and Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 | table-3 |
| FBD | unspecified |  |  |
| ST | instruction | table-1 | table-3 |

## Source syntax

**ST**

```text
MCD(Axis, MotionControl, MotionType, ChangeSpeed, Speed, ChangeAccel, AccelRate, ChangeAccelJerk, AccelJerk, ChangeDecelJerk, ChangeDecel, DecelRate, SpeedUnits, AccelUnits, DecelUnits, JerkUnits);
```

| MCD argument | Position | Matching source fields |
| --- | --- | --- |
| Axis | 1 | table-1 row 1 |
| MotionControl | 2 | table-1 row 2 |
| MotionType | 3 | table-1 row 3 |
| ChangeSpeed | 4 | table-1 row 4 |
| Speed | 5 | table-1 row 5 |
| ChangeAccel | 6 | table-1 row 6 |
| AccelRate | 7 | table-1 row 7 |
| ChangeAccelJerk | 8 | table-1 row 10 |
| AccelJerk | 9 | table-1 row 11 |
| ChangeDecelJerk | 10 | table-1 row 12 |
| ChangeDecel | 11 | table-1 row 8 |
| DecelRate | 12 | table-1 row 9 |
| SpeedUnits | 13 | table-1 row 14 |
| AccelUnits | 14 | table-1 row 15 |
| DecelUnits | 15 | table-1 row 16 |
| JerkUnits | 16 | table-1 row 17 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram and Structured Text — operands (table-1)

Language: shared or unspecified; form: instruction; instruction: MCD.

| Operand | Type CompactLogix 5370, Compact GuardLogix 5370, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480 | Type ControlLogix 5570, GuardLogix 5570, ControlLogix 5580, and GuardLogix 5580 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Axis | AXIS_CIP_DRIVE AXIS_VIRTUAL | AXIS_CIP_DRIVE AXIS_VIRTUAL AXIS_SERVO AXIS_SERVO_DRIVE AXIS_GENERIC_DRIVE | Tag | Name of the axis to perform operation on. |
| Motion Control | MOTION_INSTRUCTION | MOTION_INSTRUCTION | Tag | Structure used to access instruction status parameters. |
| Motion Type | UDINT | UDINT | Immediate | Motion profile (jog or move) to change. Select either: 0 = jog 1 = move |
| Change Speed | BOOLEAN | BOOLEAN | Immediate | Set to enable a change of speed. Select either: 0 = no 1 = yes |
| Speed | REAL | REAL | Immediate or Tag | The new Speed to move the axis in % or Speed Units. |
| Change Accel | BOOLEAN | BOOLEAN | Immediate | Set to enable an acceleration change. Select either: 0 = no 1 = yes |
| Accel Rate | REAL | REAL | Immediate or Tag | The acceleration rate of the axis in % or Acceleration units. |
| Change Decel | BOOLEAN | BOOLEAN | Immediate | Set to enable a deceleration change. Select either: 0 = no 1 = yes |
| Decel Rate | REAL | REAL | Immediate or Tag | The deceleration rate of the axis in % or Deceleration units. The axis could overshoot its target position if you reduce the deceleration while a move is in process. |
| Change Accel Jerk | SINT, INT, or DINT | SINT, INT, or DINT | Immediate | 0 = No 1 = Yes |
| Accel Jerk | SINT, INT, DINT, or REAL | SINT, INT, DINT, or REAL | Immediate or Tag | You must always enter a value for the Accel Jerk operand. This instruction only uses the value if the Profile is configured as S-curve. Accel Jerk is the acceleration jerk rate for the axis. Use this value to get started. Accel Jerk = 100 (% of Time) Jerk Units = 2 |
| Change Decel Jerk | SINT, INT, or DINT | SINT, INT, or DINT | Immediate | 0 = No 1 = Yes |
| Decel Jerk | SINT, INT, DINT, or REAL | SINT, INT, DINT, or REAL | Immediate or Tag | You must always enter a value for the Decel Jerk operand. This instruction only uses the value if the Profile is configured as S-curve. Decel Jerk is the deceleration jerk rate for the coordinate system. Use these values to get started. Decel Jerk = 100 (% of Time) Jerk Units = 2 |
| Speed Units | BOOLEAN | BOOLEAN | Immediate | Units used to display the Speed value. Select either: 0 = units per sec 1 = % of maximum speed 4 = units per master unit |
| Accel Units | BOOLEAN | BOOLEAN | Immediate | Units used to display the Acceleration value. Select either: 0 = units per sec2 1 = % of maximum acceleration 4 = units per master unit2 |
| Decel Units | BOOLEAN | BOOLEAN | Immediate | Units used to display the Deceleration value. Select either: 0 = units per sec2 1 = % of maximum deceleration 4 = units per master unit2 |
| Jerk Units | SINT, INT, or DINT | SINT, INT, or DINT | Immediate | 0 = Units per sec3 1 = % of Maximum 2 = % of Time 4 = units per master unit3 6 = % of Time Master Driven |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Axis | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |
| Motion Type | unknown | unknown | unknown | not stated | — | — |
| Change Speed | unknown | unknown | unknown | not stated | — | — |
| Speed | unknown | unknown | unknown | not stated | — | — |
| Change Accel | unknown | unknown | unknown | not stated | — | — |
| Accel Rate | unknown | unknown | unknown | not stated | — | — |
| Change Decel | unknown | unknown | unknown | not stated | — | — |
| Decel Rate | unknown | unknown | unknown | not stated | — | — |
| Change Accel Jerk | unknown | unknown | unknown | not stated | — | — |
| Accel Jerk | unknown | unknown | unknown | not stated | — | — |
| Change Decel Jerk | unknown | unknown | unknown | not stated | — | — |
| Decel Jerk | unknown | unknown | unknown | not stated | — | — |
| Speed Units | unknown | unknown | unknown | not stated | — | — |
| Accel Units | unknown | unknown | unknown | not stated | — | — |
| Decel Units | unknown | unknown | unknown | not stated | — | — |
| Jerk Units | unknown | unknown | unknown | not stated | — | Maximum 2 = % of Time 4 = units per master unit3 6 = % of Time Master Driven |

<a id="table-3"></a>

### MOTION_INSTRUCTION Structure — members (table-3)

Language: ST; form: instruction; instruction: MCD; structure: MOTION_INSTRUCTION.

| Mnemonic | Description |
| --- | --- |
| .EN (Enable) Bit 31 | It is set when the rung makes a false-to-true transition and remains set until the servo message transaction is completed and the rung goes false. |
| .DN (Done) Bit 29 | It is set when axis change dynamics has been successfully initiated. The instruction execution completes in a single scan, and the DN bit is set immediately. |
| .ER (Error) Bit 28 | It is set to indicate that the instruction detected an error, such as if you specified an unconfigured axis. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN (Enable) Bit 31 | unknown | unknown | unknown | not stated | — | — |
| .DN (Done) Bit 29 | unknown | unknown | unknown | not stated | — | — |
| .ER (Error) Bit 28 | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction. See Data Conversion.
- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.
- ST / instruction: Enter your selection for the operands that require you to select your available options.

## Source uncertainties and extraction notices

- **missing-source-type** (table-3, .EN (Enable) Bit 31): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-3, .DN (Done) Bit 29): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-3, .ER (Error) Bit 28): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `15015.htm` — SHA-256 `605550688fc811a5e781212e7d53bb16b2bc85c6fcb370937047c1cbcb197bbd`
  - Instruction Set → Motion Move Instructions → Motion Change Dynamics (MCD)
- `19835.htm` — SHA-256 `0e5131c232408a102ee4f8eba0480bb8de97e65d707f70bd60cacd9eff8629d3`
  - Instruction Set → Motion Move Instructions → Motion Change Dynamics (MCD)
