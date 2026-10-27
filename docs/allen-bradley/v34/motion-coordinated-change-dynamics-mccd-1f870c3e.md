# Motion Coordinated Change Dynamics (MCCD)

Logix Designer v34 · instruction

The Motion Coordinated Change Dynamics (MCCD) instruction starts a change in the path dynamics of the specified coordinate system.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-3 |  |
| FBD | unspecified |  |  |
| ST | instruction | table-3 | table-5 |

## Source syntax

**ST**

```text
MCCD(CoordinateSystem, MotionControl, MotionType, ChangeSpeed, Speed, SpeedUnits, ChangeAccel, AccelRate, AccelUnits, ChangeDecel, DecelRate, DecelUnits, ChangeAccelJerk, AccelJerk, ChangeDecelJerk, DecelJerk, JerkUnits, Scope);
```

| MCCD argument | Position | Matching source fields |
| --- | --- | --- |
| CoordinateSystem | 1 | table-3 row 1 |
| MotionControl | 2 | table-3 row 2 |
| MotionType | 3 | table-3 row 3 |
| ChangeSpeed | 4 | table-3 row 4 |
| Speed | 5 | table-3 row 5 |
| SpeedUnits | 6 | table-3 row 6 |
| ChangeAccel | 7 | table-3 row 7 |
| AccelRate | 8 | table-3 row 8 |
| AccelUnits | 9 | table-3 row 9 |
| ChangeDecel | 10 | table-3 row 10 |
| DecelRate | 11 | table-3 row 11 |
| DecelUnits | 12 | table-3 row 12 |
| ChangeAccelJerk | 13 | table-3 row 13 |
| AccelJerk | 14 | table-3 row 14 |
| ChangeDecelJerk | 15 | table-3 row 15 |
| DecelJerk | 16 | table-3 row 16 |
| JerkUnits | 17 | table-3 row 17 |
| Scope | 18 | table-3 row 18 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-3"></a>

### Inputs — operands (table-3)

Language: shared or unspecified; form: unspecified; instruction: MCCD.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Coordinate System | COORDINATE_SYSTEM | tag | Coordinated group of axes. |
| Motion Control | MOTION_INSTRUCTION | tag | Structure used to access instruction status parameters. |
| Motion Type | DINT | immediate | 1 = Coordinated Move |
| Change Speed | DINT | immediate | 0 = No 1 =Yes |
| Speed | SINT, INT, DINT, or REAL | immediate tag | [coordinate units] |
| Speed Units | DINT | immediate | 0 = Units per Sec 1 = % of Maximum 4 = Units per MasterUnit |
| Change Accel | DINT | immediate | 0 = No 1 = Yes |
| Accel Rate | SINT, INT, DINT, or REAL | immediate tag | [coordinate units] |
| Accel Units | DINT | immediate | 0 = Units per Sec2 1 = % of Maximum 4 = Units per MasterUnit2 |
| Change Decel | DINT | immediate | 0 = No 1 =Yes |
| Decel Rate | SINT, INT, DINT, or REAL | immediate tag | [coordinate units] |
| Decel Units | DINT | immediate | 0 = Units per Sec2 1 = % of Maximum 4 = Units per MasterUnit2 |
| Change Accel Jerk | DINT | immediate | 0 = No 1 = Yes |
| Accel Jerk | SINT, INT, DINT, or REAL | immediate tag | You must always enter a value for the Accel Jerk operand. This instruction only uses the value if the Profile is configured as S-curve. Accel Jerk is the acceleration jerk rate for the coordinate system. Use these values to get started. Accel Jerk = 100 (% of Time) Jerk Units = 2 |
| Change Decel Jerk | DINT | immediate | 0 = No 1 = Yes |
| Decel Jerk | SINT, INT, DINT, or REAL | immediate tag | You must always enter a value for the Decel Jerk operand. This instruction only uses the value if the Profile is configured as S-curve. Decel Jerk is the deceleration jerk rate for the coordinate system. Use these values to get started. Decel Jerk = 100 (% of Time) Jerk Units = 2 |
| Jerk Units | DINT | immediate | 0 = Units per sec3 1 = % of Maximum 2 = % of Time (use this value to get started) 4 = Units per MasterUnit3 6 = % of Time Master Driven |
| Scope | DINT | immediate | 0 = Active Motion 1 = Active and Pending Motion |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Coordinate System | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |
| Motion Type | unknown | unknown | unknown | not stated | — | — |
| Change Speed | unknown | unknown | unknown | not stated | — | — |
| Speed | unknown | unknown | unknown | not stated | — | — |
| Speed Units | unknown | unknown | unknown | not stated | — | Maximum 4 = Units per MasterUnit |
| Change Accel | unknown | unknown | unknown | not stated | — | — |
| Accel Rate | unknown | unknown | unknown | not stated | — | — |
| Accel Units | unknown | unknown | unknown | not stated | — | Maximum 4 = Units per MasterUnit2 |
| Change Decel | unknown | unknown | unknown | not stated | — | — |
| Decel Rate | unknown | unknown | unknown | not stated | — | — |
| Decel Units | unknown | unknown | unknown | not stated | — | Maximum 4 = Units per MasterUnit2 |
| Change Accel Jerk | unknown | unknown | unknown | not stated | — | — |
| Accel Jerk | unknown | unknown | unknown | not stated | — | — |
| Change Decel Jerk | unknown | unknown | unknown | not stated | — | — |
| Decel Jerk | unknown | unknown | unknown | not stated | — | — |
| Jerk Units | unknown | unknown | unknown | not stated | — | Maximum 2 = % of Time (use this value to get started) 4 = Units per MasterUnit3 6 = % of Time Master Driven |
| Scope | unknown | unknown | unknown | not stated | — | — |

<a id="table-5"></a>

### Outputs — members (table-5)

Language: ST; form: instruction; instruction: MCCD.

| Mnemonic | Description |
| --- | --- |
| .EN (Enable) Bit 31 | The Enable bit is set when the rung transitions from false to true. It resets when the rung transitions from true to false. |
| .DN (Done) Bit 29 | The Done bit resets when the rung transitions from false to true. It sets when target position is calculated successfully. |
| .ER (Error) Bit 28 | The Error bit resets when the rung transitions from false to true. It sets when target position fails to calculate successfully. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN (Enable) Bit 31 | unknown | unknown | unknown | not stated | — | — |
| .DN (Done) Bit 29 | unknown | unknown | unknown | not stated | — | — |
| .ER (Error) Bit 28 | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction. See Data Conversion.
- Shared / unspecified: This table explains the instruction inputs.
- ST / instruction: When entering enumerations for the operand value in structured text, multiple word enumerations must be entered without spaces. For example: when entering Decel Units the value should be entered as unitspersec2 rather than Units per Sec2 as displayed in the ladder logic.
- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.
- ST / instruction: For the operands that have enumerated values, enter your selection.
- ST / instruction: The following table explains the instruction outputs.

## Source uncertainties and extraction notices

- **missing-source-type** (table-5, .EN (Enable) Bit 31): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-5, .DN (Done) Bit 29): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-5, .ER (Error) Bit 28): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `15057.htm` — SHA-256 `54324d40524ffb1081c476208da0c5919654f6dc5d52686d28d141ee35b71b11`
  - Instruction Set → Multi-Axis Coordinated Motion Instructions → Motion Coordinated Change Dynamics (MCCD)
- `21424.htm` — SHA-256 `bc1216df487cfa3ba3321574793f908f2c16819fce0ef047dfec06697ccbe1a7`
  - Instruction Set → Multi-Axis Coordinated Motion Instructions → Motion Coordinated Change Dynamics (MCCD)
