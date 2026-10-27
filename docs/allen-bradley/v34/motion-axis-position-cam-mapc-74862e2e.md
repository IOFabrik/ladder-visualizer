# Motion Axis Position Cam (MAPC)

Logix Designer v34 · instruction

The Motion Axis Position Cam (MAPC) instruction provides electronic camming between any two axes according to the specified Cam Profile.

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
MAPC (SlaveAxis, MasterAxis, MotionControl, Direction, CamProfile, SlaveScaling, MasterScaling, ExecutionMode, ExecutionSchedule, MasterLockPosition, CamLockPosition, CamType, MasterReference, MasterDirection);
```

| MAPC argument | Position | Matching source fields |
| --- | --- | --- |
| SlaveAxis | 1 | table-1 row 1 |
| MasterAxis | 2 | table-1 row 2 |
| MotionControl | 3 | table-1 row 3 |
| Direction | 4 | table-1 row 4 |
| CamProfile | 5 | table-1 row 5 |
| SlaveScaling | 6 | table-1 row 6 |
| MasterScaling | 7 | table-1 row 7 |
| ExecutionMode | 8 | table-1 row 8 |
| ExecutionSchedule | 9 | table-1 row 9 |
| MasterLockPosition | 10 | table-1 row 10 |
| CamLockPosition | 11 | table-1 row 11 |
| CamType | 12 | table-1 row 12 |
| MasterReference | 13 | table-1 row 13 |
| MasterDirection | 14 | table-1 row 14 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram and Structured Text — operands (table-1)

Language: shared or unspecified; form: instruction; instruction: MAPC.

| Operand | Type CompactLogix 5370, Compact GuardLogix 5370, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480 | Type ControlLogix 5570, GuardLogix 5570, ControlLogix 5580, and GuardLogix 5580 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Slave Axis | AXIS_CIP_DRIVE AXIS_VIRTUAL | AXIS_CIP_DRIVE AXIS_SERVO AXIS_SERVO_DRIVE AXIS_GENERIC AXIS_GENERIC_DRIVE AXIS_VIRTUAL | Tag | The axis to which the cam profile applies. Ellipsis launches the Axis Properties dialog. |
| Master Axis | AXIS_CIP_DRIVE AXIS_CONSUMED AXIS_VIRTUAL AXIS_SERVO AXIS_SERVO_DRIVE Tip: AXIS_CONSUMED is supported by Compact GuardLogix 5580, CompactLogix 5380, and CompactLogix 5480 controllers only. | AXIS_CIP_DRIVE AXIS_CONSUMED AXIS_VIRTUAL AXIS_SERVO AXIS_SERVO_DRIVE | Tag | The axis that the Slave axis follows according to the cam profile. Ellipsis launches the Axis Properties dialog. If Pending is selected as the Execution Schedule, then Master Axis is ignored. |
| Motion Control | MOTION_INSTRUCTION | MOTION_INSTRUCTION | Tag | Structure used to access block status parameters. |
| Direction | DINT | DINT | Immediate or Tag | Relative direction of the Slave axis to the Master axis: 0 = Same – The Slave axis position values are in the same sense as the Master’s. 1 = Opposite – The Slave axis position values are opposite sense of the Master’s. 2 = Reverse – The current or previous direction of the position Cam is reversed on execution. When executed for the first time with Reverse selected, the control defaults the direction to Opposite. 3 = Unchanged – This allows other Cam parameters to be changed without altering the current or previous Camming direction. When executed for the first time with Unchanged selected, the control defaults the direction to Same. |
| Cam Profile | CAM_PROFILE CAM_PROFILE_EXTENDED Tip: CAM_PROFILE_EXTENDED is supported by Compact GuardLogix 5580, CompactLogix 5380, and CompactLogix 5480 controllers only. | CAM_PROFILE CAM_PROFILE_EXTENDED | Array | Tag name of the calculated cam profile array used to establish the master/slave position relationship. Only the zero array element ([0]) is allowed for the Cam Profile array. Ellipsis launches Cam Profile Editor. Use the CAM_PROFILE_EXTENDED type for this operand to enable access to double-precision (64-bit LREAL) cam data members. |
| Slave Scaling | REAL | REAL | Immediate or Tag | Scales the total distance covered by the slave axis through the cam profile. |
| Master Scaling | REAL | REAL | Immediate or Tag | Scales the total distance covered by the master axis through the cam profile. |
| Execution Mode | DINT | DINT | Immediate | Determines if the cam profile is executed only one time or repeatedly: 0 = Once – Once started the slave axis follows the Cam profile until the Cam boundary is crossed. On crossing of the Cam boundary, Cam motion on the Slave axis stops and the .PC bit is set. The Position Cam Status bit in Slave axis’ Motion Status word is reset. The Slave motion does not resume if the Master axis moves back into the Cam profile range. 1 = Continuous – Once started the cam profile is executed indefinitely. This feature is useful in rotary applications where it is necessary that the cam position run continuously in a rotary or reciprocating fashion. 2 = Persistent - When the Master axis moves beyond the defined range, cam motion on the Slave axis stops. Cam motion on the Slave resumes in the opposite direction when the Master axis reverses and moves back into the Cam Profile range. |
| Execution Schedule | DINT | DINT | Immediate | Selects the method used to execute the cam profile. 0 = Immediate – The slave axis is immediately locked to the master axis and the position camming process begins. 1 = Pending – Lets you blend a new position cam execution after an in process position cam is finished. When Pending is selected, these parameters are ignored: Master Axis, Master Lock Position, and Master Reference. 2 = Forward only – The cam profile starts when the master position crosses the Master Lock Position in the forward direction. 3 = Reverse only – The cam profile starts when the master position crosses the Master Lock Position in the reverse direction. 4 = Bidirectional – The cam profile starts when the master position crosses the Master Lock Position in either direction. |
| Master Lock Position | REAL | REAL | Immediate or Tag | When the Master Offset = 0.0, the Master Lock Position is the Master axis absolute position where the slave axis locks to the master axis. If the Master Offset is X, the Slave axis locks to the Master axis at the absolute master position value of Master Lock Position –X. For example: Assume a Master Lock Position = 50 and a Master Offset Move = 10. Also assume that the Master axis move (MAM) and Master offset move (MOM) start at the same time. Then the Slave will lock to the Master at an absolute Master axis position of 40. This in effect shifts the Cam profile 10 units to the left. If Pending is selected as the Execution Schedule value, then Master Lock Position is ignored. |
| Cam Lock Position | REAL | REAL | Immediate or Tag | This determines the starting location in the cam profile. |
| Cam Type | DINT | DINT | Immediate | 0 = New Cam - The user wants to start a new Cam. This is the default value and provides backward compatibility for pre-V34 Studio 5000 Logix Designer releases. 1 = Replace and Restart - The replacement Cam will replace the active Cam and start interpolating at a position indicated by the Cam Lock Position. 2 = Replace and Continue – The replacement Cam will replace the active cam and will start interpolating from an internally calculated index which is the point at which the active Cam was replaced. The Cam Lock Position is ignored. This operand is new with V34 Studio 5000 Logix Designer. |
| Master Reference | DINT | DINT | Immediate | Sets the master position reference to either Command position or Actual position. If Pending is selected for the Execution Schedule value, then Master Reference is ignored. 0 = Actual – slave axis motion is generated from the current position of the master axis as measured by its encoder or other feedback device. 1 = Command – Slave axis motion is generated from the desired or commanded position of the master axis. |
| Master Direction | DINT | DINT | Immediate | This determines the direction of the master axis that generates slave motion according to the cam profile. Options are: 0 = Bidirectional – slave axis can track the master axis in either direction. 1 = Forward only – Slave axis tracks the master axis in the forward direction of the master axis. 2 = Reverse only – Slave axis tracks the master axis in the opposite direction of the master axis. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Slave Axis | unknown | unknown | unknown | not stated | — | — |
| Master Axis | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |
| Direction | unknown | unknown | unknown | not stated | defaults the direction to Opposite. | — |
| Cam Profile | unknown | unknown | unknown | not stated | — | — |
| Slave Scaling | unknown | unknown | unknown | not stated | — | — |
| Master Scaling | unknown | unknown | unknown | not stated | — | — |
| Execution Mode | unknown | unknown | unknown | not stated | — | — |
| Execution Schedule | unknown | unknown | unknown | not stated | — | — |
| Master Lock Position | unknown | unknown | unknown | not stated | — | — |
| Cam Lock Position | unknown | unknown | unknown | not stated | — | — |
| Cam Type | unknown | unknown | unknown | not stated | default value and provides backward compatibility for pre-V34 Studio 5000 Logix Designer releases. | — |
| Master Reference | unknown | unknown | unknown | not stated | — | — |
| Master Direction | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### MOTION_INSTRUCTION Structure — members (table-3)

Language: ST; form: instruction; instruction: MAPC; structure: MOTION_INSTRUCTION.

| Mnemonic | Description |
| --- | --- |
| .EN (Enable) Bit 31 | It is set when the rung makes a False-to-True transition and remains set until the rung goes False. |
| .DN (Done) Bit 29 | It is set when the position cam is initiated. |
| .ER (Error) Bit 28 | It is set to indicate that the instruction detected an error, such as if you specified an unconfigured axis. |
| .IP (In Process) Bit 26 | It is set on positive rung transition and cleared if either superseded by another Motion Axis Position Cam command, or canceled by a stop command, merge, shut down, or servo fault. |
| .AC (Active) Bit 23 | It is set when the cam begins interpolation of the Slave axis. It is reset when the Active cam execution is completed or cancelled by a stop command, merge, shut down, or servo fault. |
| .PC (Process Complete) Bit 27 | It is cleared on positive rung transition and set in ONCE Execution Mode, when the position of the Master axis leaves the Master position range defined by the active Cam profile. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN (Enable) Bit 31 | unknown | unknown | unknown | not stated | — | — |
| .DN (Done) Bit 29 | unknown | unknown | unknown | not stated | — | — |
| .ER (Error) Bit 28 | unknown | unknown | unknown | not stated | — | — |
| .IP (In Process) Bit 26 | unknown | unknown | unknown | not stated | — | — |
| .AC (Active) Bit 23 | unknown | unknown | unknown | not stated | — | — |
| .PC (Process Complete) Bit 27 | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: MAPC (SlaveAxis, MasterAxis, MotionControl,Direction, CamProfile, SlaveScaling, MasterScaling, ExecutionMode,
- ST / instruction: ExecutionSchedule, MasterLockPosition, CamLockPosition, CamType, MasterReference, MasterDirection);
- ST / instruction: The operands are the same as those for the relay ladder MAPC instruction. For the array operands, you do not have to include the array index. If you do not include the array index, the instruction starts with the first element in the array ([0]).
- ST / instruction: For the operands that require you to select from available options, enter your selection as:

## Source uncertainties and extraction notices

- **missing-source-type** (table-3, .EN (Enable) Bit 31): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-3, .DN (Done) Bit 29): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-3, .ER (Error) Bit 28): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-3, .IP (In Process) Bit 26): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-3, .AC (Active) Bit 23): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-3, .PC (Process Complete) Bit 27): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `15027.htm` — SHA-256 `3f2b3135ef32574f98c51cc95f8d7685354d73eb1eade901dc84aa2681ba6ef4`
  - Instruction Set → Motion Move Instructions → Motion Axis Position Cam (MAPC)
- `19708.htm` — SHA-256 `52d17839cbeda62abba83c80b65c5a34aad179c0d7fb6c763b2f4397a54fc989`
  - Instruction Set → Motion Move Instructions → Motion Axis Position Cam (MAPC)
