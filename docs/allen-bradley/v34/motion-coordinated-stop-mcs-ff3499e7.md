# Motion Coordinated Stop (MCS)

Logix Designer v34 · instruction

The Motion Coordinated Stop (MCS) instruction initiates a controlled stop of coordinated motion.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram; Ladder Diagram and Structured Text |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text; Ladder Diagram and Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-3 |  |
| FBD | unspecified |  |  |
| ST | instruction | table-3 |  |

## Source syntax

**ST**

```text
MCS(CoordinateSystem, MotionControl,StopType, ChangeDecel, DecelRate,DecelUnits, ChangeDecelJerk,DecelJerk, JerkUnits);
```

| MCS argument | Position | Matching source fields |
| --- | --- | --- |
| CoordinateSystem | 1 | table-3 row 1 |
| MotionControl | 2 | table-3 row 2 |
| StopType | 3 | table-3 row 3 |
| ChangeDecel | 4 | No documented matching type/role |
| DecelRate | 5 | table-3 row 10 |
| DecelUnits | 6 | table-3 row 11 |
| ChangeDecelJerk | 7 | table-3 row 12 |
| DecelJerk | 8 | table-3 row 13 |
| JerkUnits | 9 | table-3 row 14 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-3"></a>

### Ladder Diagram and Structured Text — operands (table-3)

Language: shared or unspecified; form: instruction; instruction: MCS.

| Operand | Type | Format | Description | Description |
| --- | --- | --- | --- | --- |
| Coordinate System | COORDINATE_SYSTEM | Tag | Name of the coordinate system. | Name of the coordinate system. |
| Motion Control | MOTION_INSTRUCTION | Tag | Control tag for the instruction. | Control tag for the instruction. |
| Stop Type | DINT | Immediate | If you want to | Choose this Stop Type |
| Stop Type | DINT | Immediate | Stop all motion for the axes of the coordinate system and stop any transform that the coordinate system is a part of. | All (0) - For each axis, all motion generators, including the coordinated motion, are taken into account when computing the initial dynamics (i.e., acceleration rate and velocity) to be used in the Decel. Every axis in the coordinated system is stopped independently using the computed initial dynamics. |
| Stop Type | DINT | Immediate | Stop only coordinated moves. | Coordinated Move (2) |
| Stop Type | DINT | Immediate | Cancel any transform that the coordinate system is a part of. | Coordinated Transform (3) |
| Change Decel(1) | DINT | Immediate | If you want to | Then Choose |
| Change Decel(1) | DINT | Immediate | Use the maximum deceleration rate of the coordinate system. | No (0) |
| Change Decel(1) | DINT | Immediate | Specify the deceleration rate. | Yes (1) |
| Decel Rate | REAL | Immediate or Tag | Important: An axis could overshoot its target position if you reduce the deceleration while a move is in process. Deceleration along the path of the coordinated move. The instruction uses this value: Only if Change Decel is Yes. Only for coordinated moves.Enter a value greater than 0. | Important: An axis could overshoot its target position if you reduce the deceleration while a move is in process. Deceleration along the path of the coordinated move. The instruction uses this value: Only if Change Decel is Yes. Only for coordinated moves.Enter a value greater than 0. |
| Decel Units | DINT | Immediate | 0 = Units per Sec2 1 = % of Maximum Only "% of Maximum" is allowed on Cartesian geometries with coordinate definition = XYZRxRyRz. % of Cartesian max is used for XYZ and "% of orientation max" is used for Rx, Ry and Rz. | 0 = Units per Sec2 1 = % of Maximum Only "% of Maximum" is allowed on Cartesian geometries with coordinate definition = XYZRxRyRz. % of Cartesian max is used for XYZ and "% of orientation max" is used for Rx, Ry and Rz. |
| Change Decel Jerk | SINT, INT, or DINT | Immediate | 0 = No 1 = Yes | 0 = No 1 = Yes |
| Decel Jerk | SINT, INT, DINT, or REAL | Immediate or Tag | You must always enter a value for the Decel Jerk operand. This instruction only uses the value if the Profile is configured as S-curve. Decel Jerk is the deceleration jerk rate for the coordinate system. Use these values to get started. Decel Jerk = 100 (% of Time ) Jerk Units = 2 | You must always enter a value for the Decel Jerk operand. This instruction only uses the value if the Profile is configured as S-curve. Decel Jerk is the deceleration jerk rate for the coordinate system. Use these values to get started. Decel Jerk = 100 (% of Time ) Jerk Units = 2 |
| Jerk Units | SINT, INT, or DINT | Immediate | 0 = Units per sec3 1 = % of Maximum 2 = % of Time (use this value to get started) Only "% of Time" is allowed on Cartesian geometries with coordinate definition = XYZRxRyRz. | 0 = Units per sec3 1 = % of Maximum 2 = % of Time (use this value to get started) Only "% of Time" is allowed on Cartesian geometries with coordinate definition = XYZRxRyRz. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Coordinate System | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |
| Stop Type | unknown | unknown | unknown | not stated | — | — |
| Change Decel(1) | unknown | unknown | unknown | not stated | — | — |
| Decel Rate | unknown | unknown | unknown | not stated | — | — |
| Decel Units | unknown | unknown | unknown | not stated | — | — |
| Change Decel Jerk | unknown | unknown | unknown | not stated | — | — |
| Decel Jerk | unknown | unknown | unknown | not stated | — | — |
| Jerk Units | unknown | unknown | unknown | not stated | — | Maximum 2 = % of Time (use this value to get started) Only "% of Time" is allowed on Cartesian geometries with coordinate definition = XYZRxRyRz. |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction. See Data Conversion.
- Shared / instruction: (1) Overshoot may occur if MCS is executed close to or beyond the deceleration point and the deceleration limit is decreased. Keep in mind that deceleration may be decreased indirectly by setting ChageDecel to NO if configured maximum deceleration rate is less than the active deceleration rate.
- ST / instruction: Enter the stop type and decel units without spaces.
- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.
- ST / instruction: For example, enter the Coordinate System operand as CoordinateSystem.
- ST / instruction: This table describes how the stop types affect coordinate systems that are a part of a transform.
- ST / instruction: If an MCS is issued when in Master Driven Mode, a switch is made to Time Driven Mode and the axes are stopped in Time Driven Mode. MCS All resets the IP bit of the Master Driven Coordinate Control (MDCC) instruction. Other stop types do not reset the IP bit.
- ST / instruction: The MCS All instruction clears the pending Master Axis for all future coordinated motion instructions. However, MCS ALL on the Master axis does not break the MDSC link.
- ST / instruction: The AC bit of the MDCC instruction is reset when the axis is stopped.
- ST / instruction: The instruction queue is cleared when an MCS All or MCS Coordinated is executed (goes IP).
- ST / instruction: The status bit CalculatedDataAvailable in an active motion instruction status word for an MCLM or MCCM instruction clears when an MCS is executed (goes IP). The CalculatedData is not recomputed.
- ST / instruction: Note that if a stop is issued very close to the programmed endpoint, the actual stop may be beyond the programmed endpoint, especially if run in Master Driven Mode.
- ST / instruction: MCS is a transitional instruction:

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `15055.htm` — SHA-256 `f4c907195af18c2c705eeb94640f541f123317dfeca7263f7782f0984ebcb183`
  - Instruction Set → Multi-Axis Coordinated Motion Instructions → Motion Coordinated Stop (MCS)
- `19824.htm` — SHA-256 `3293759045ce121156a53a469d8e2c353614ffc22fcb7c9be16366ee787905d6`
  - Instruction Set → Multi-Axis Coordinated Motion Instructions → Motion Coordinated Stop (MCS)
