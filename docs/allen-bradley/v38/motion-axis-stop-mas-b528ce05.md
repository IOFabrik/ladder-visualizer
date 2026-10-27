# Motion Axis Stop (MAS)

Logix Designer v38 · instruction

Use the Motion Axis Stop (MAS) instruction to stop a specific motion process on an axis or to stop the axis completely.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available for function block. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Source syntax

**ST**

```text
MAS(Axis,MotionControl,StopType,ChangeDecel,DecelRate,DecelUnits,ChangeDecelJerk,DecelJerk,Jerk Units)
```

| MAS argument | Position | Matching source fields |
| --- | --- | --- |
| Axis | 1 | table-2 row 1 |
| MotionControl | 2 | table-2 row 2 |
| StopType | 3 | table-2 row 3 |
| ChangeDecel | 4 | table-2 row 17 |
| DecelRate | 5 | table-2 row 20 |
| DecelUnits | 6 | table-2 row 21 |
| ChangeDecelJerk | 7 | table-2 row 22 |
| DecelJerk | 8 | table-2 row 25 |
| Jerk Units | 9 | table-2 row 26 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: MAS.

| Operand | Type Tip: AXIS_CONSUMED is supported by Compact GuardLogix 5580, and CompactLogix 5380 controllers only. | Type Tip: AXIS_GENERIC is supported by the ControlLogix 5570 and the GuardLogix 5570 controllers only. | Format | Description | Description |
| --- | --- | --- | --- | --- | --- |
| Axis | AXIS_CIP_DRIVE AXIS_VIRTUAL | AXIS_CIP_DRIVE AXIS_VIRTUAL AXIS_GENERIC AXIS_GENERIC_DRIVE AXIS_SERVO AXIS_SERVO_DRIVE ControlLogix 5570, GuardLogix 5570, ControlLogix 5580, and GuardLogix 5580 controllers | Tag | Name of the axis. For controllers that support the REF_TO motion data types, the supported axis operand type can be replaced by an equivalent REF_TO type. | Name of the axis. For controllers that support the REF_TO motion data types, the supported axis operand type can be replaced by an equivalent REF_TO type. |
| Motion Control | MOTION_INSTRUCTION |  | Tag | Control tag for the instruction. | Control tag for the instruction. |
| Stop Type | DINT |  | Immediate | To Stop | Choose this Stop Type |
| Stop Type | DINT |  | Immediate | All motion in process for this axis. | All = 0 With this selection, the instruction stops all motion on an axis. The stops takes any coordinated motion on the axis into account when it computes the Decel rate and stops that component of the coordinated motion. The other axes components of the coordinated motion are unaffected and continue. If this instruction stops a Motion Drive Start (MDS) instruction, the Direct Control Feature is disabled and the affected axis is decelerated to a stop using the instruction parameters. |
| Stop Type | DINT |  | Immediate | Only a certain type of motion but leave other motion processes running. | Choose the type of motion that you want to stop: |
| Stop Type | DINT |  | Immediate | Only a certain type of motion but leave other motion processes running. | Jog = 1 |
| Stop Type | DINT |  | Immediate | Only a certain type of motion but leave other motion processes running. | Move = 2 |
| Stop Type | DINT |  | Immediate | Only a certain type of motion but leave other motion processes running. | Gear = 3 |
| Stop Type | DINT |  | Immediate | Only a certain type of motion but leave other motion processes running. | Home = 4 |
| Stop Type | DINT |  | Immediate | Only a certain type of motion but leave other motion processes running. | Tune = 5 |
| Stop Type | DINT |  | Immediate | Only a certain type of motion but leave other motion processes running. | Test = 6 |
| Stop Type | DINT |  | Immediate | Only a certain type of motion but leave other motion processes running. | Time Cam = 7 |
| Stop Type | DINT |  | Immediate | Only a certain type of motion but leave other motion processes running. | Position Cam = 8 |
| Stop Type | DINT |  | Immediate | Only a certain type of motion but leave other motion processes running. | Master Offset Move = 9 |
| Stop Type | DINT |  | Immediate | Only a certain type of motion but leave other motion processes running. | Direct Control = 10(1) |
| Stop Type | DINT |  | Immediate | Only a certain type of motion but leave other motion processes running. | The axis could still be moving when the MAS instruction is complete. |
| Change Decel | DINT |  | Immediate | If you want to | Then Choose |
| Change Decel | DINT |  | Immediate | Use the Maximum Deceleration rate of the axis. | No = 0 |
| Change Decel | DINT |  | Immediate | Specify the deceleration rate. | Yes = 1 |
| Decel Rate | REAL |  | Immediate or Tag | Important: The axis could overshoot its target position if you reduce the deceleration while a move is in process. Deceleration rate of the axis. The instruction uses this value only if Change Decel is Yes. | Important: The axis could overshoot its target position if you reduce the deceleration while a move is in process. Deceleration rate of the axis. The instruction uses this value only if Change Decel is Yes. |
| Decel Units | DINT |  | Immediate | Which units do you want to use for the Decel Rate? Units per sec2 (0) % of Maximum (1) | Which units do you want to use for the Decel Rate? Units per sec2 (0) % of Maximum (1) |
| Change Decel Jerk | DINT |  | Immediate | If you want to | Then Choose |
| Change Decel Jerk | DINT |  | Immediate | Use the Maximum Deceleration Jerk rate of the axis. | No (0) |
| Change Decel Jerk | DINT |  | Immediate | Program the deceleration jerk rate. | Yes (1) |
| Decel Jerk | REAL |  | Immediate or Tag | Important: The axis could overshoot its target position if you reduce the deceleration jerk while a move is in process. You must always enter a value for the Decel Jerk operand. This instruction only uses the value if the Profile is configured as S-curve. Decel Jerk is the deceleration jerk rate of the axis. Use these values to get started. Decel Jerk = 100 (% of Time) 0 = Units per sec3 1 = % of Maximum 2 = % of Time (use this value to get started) | Important: The axis could overshoot its target position if you reduce the deceleration jerk while a move is in process. You must always enter a value for the Decel Jerk operand. This instruction only uses the value if the Profile is configured as S-curve. Decel Jerk is the deceleration jerk rate of the axis. Use these values to get started. Decel Jerk = 100 (% of Time) 0 = Units per sec3 1 = % of Maximum 2 = % of Time (use this value to get started) |
| Jerk Units | DINT |  | Immediate | Important: The axis could overshoot its target position if you reduce the deceleration jerk while a move is in process. You must always enter a value for the Decel Jerk operand. This instruction only uses the value if the Profile is configured as S-curve. Decel Jerk is the deceleration jerk rate of the axis. Use these values to get started. Decel Jerk = 100 (% of Time) 0 = Units per sec3 1 = % of Maximum 2 = % of Time (use this value to get started) | Important: The axis could overshoot its target position if you reduce the deceleration jerk while a move is in process. You must always enter a value for the Decel Jerk operand. This instruction only uses the value if the Profile is configured as S-curve. Decel Jerk is the deceleration jerk rate of the axis. Use these values to get started. Decel Jerk = 100 (% of Time) 0 = Units per sec3 1 = % of Maximum 2 = % of Time (use this value to get started) |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Axis | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |
| Stop Type | unknown | unknown | unknown | not stated | — | — |
| Change Decel | unknown | unknown | unknown | not stated | — | — |
| Decel Rate | unknown | unknown | unknown | not stated | — | — |
| Decel Units | unknown | unknown | unknown | not stated | — | — |
| Change Decel Jerk | unknown | unknown | unknown | not stated | — | — |
| Decel Jerk | unknown | unknown | unknown | not stated | — | Maximum 2 = % of Time (use this value to get started) |
| Jerk Units | unknown | unknown | unknown | not stated | — | Maximum 2 = % of Time (use this value to get started) |

## Interface notes

- RLL / instruction: (1) When the MAS instruction is used to with either an All or DirectVelocityControlStatus Command Stop Type, the selection also clears the MDS In Process (.IP) bit, and clears the Axis DirectVelocityControlStatus bit in the Motion Status attribute
- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/motion-move-instructions/motion-axis-stop--mas-.html` — SHA-256 `a3d9e8319ad936f01ab941cea0bd943662e1dda4a99373d59d2f12b76a5241ad`
  - Instruction Set → motion-move-instructions → Motion Axis Stop (MAS)
