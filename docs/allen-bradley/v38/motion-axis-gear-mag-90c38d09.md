# Motion Axis Gear (MAG)

Logix Designer v38 · instruction

The Motion Axis Gear (MAG) instruction provides electronic gearing between any two axes in a specified direction and at a specified ratio.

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
MAG(SlaveAxis,MasterAxis,MotionControl,Direction,Ratio,SlaveCounts,MasterCounts,MasterReference,RatioFormat,Clutch,AccelRate,AccelUnits);
```

| MAG argument | Position | Matching source fields |
| --- | --- | --- |
| SlaveAxis | 1 | table-2 row 1 |
| MasterAxis | 2 | table-2 row 2 |
| MotionControl | 3 | table-2 row 3 |
| Direction | 4 | table-2 row 4 |
| Ratio | 5 | table-2 row 5 |
| SlaveCounts | 6 | table-2 row 6 |
| MasterCounts | 7 | table-2 row 7 |
| MasterReference | 8 | table-2 row 8 |
| RatioFormat | 9 | table-2 row 9 |
| Clutch | 10 | table-2 row 10 |
| AccelRate | 11 | table-2 row 11 |
| AccelUnits | 12 | table-2 row 12 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram and Structured Text — operands (table-2)

Language: shared or unspecified; form: instruction; instruction: MAG.

| Operand | Type Tip: AXIS_CONSUMED is supported by Compact GuardLogix 5580, and CompactLogix 5380 controllers only. | Type Tip: AXIS_GENERIC is supported by the ControlLogix 5570 and the GuardLogix 5570 controllers only. | Format | Description |
| --- | --- | --- | --- | --- |
| Slave Axis | AXIS_CIP_DRIVE AXIS_VIRTUAL | AXIS_CIP_DRIVE AXIS_VIRTUAL AXIS_GENERIC_DRIVE AXIS_SERVO AXIS_SERVO_DRIVE | Tag | Name of the axis on which to perform operation. For controllers that support the REF_TO motion data types, the supported axis operand type can be replaced by an equivalent REF_TO type. |
| Master Axis | AXIS_CONSUMED AXIS_VIRTUAL AXIS_CIP_DRIVE CompactLogix 5370, Compact GuardLogix 5370, Compact GuardLogix 5380, CompactLogix 5380 | AXIS_CONSUMED AXIS_VIRTUAL AXIS_CIP_DRIVE | Tag | The axis that the slave axis follows. For controllers that support the REF_TO motion data types, the supported axis operand type can be replaced by an equivalent REF_TO type. |
| Motion Control | MOTION_INSTRUCTION | MOTION_INSTRUCTION | Tag | Structure used to access instruction status parameters. |
| Direction | SINT, INT, or DINT | SINT, INT, or DINT | Immediate | The relative direction that the Slave axis tracks the Master Axis. Select one of following: 0 = slave axis moves in the same direction as the master axis 1 = slave axis moves in the opposite direction of its current direction 2 = slave axis reverses from current or previous 3 = slave axis to continue its current or previous direction. |
| Ratio | REAL | REAL | Immediate or Tag | Signed Real value establishing the gear ratio in Slave User Units per Master User Unit. |
| Slave Counts | SINT, INT, or DINT | SINT, INT, or DINT | Immediate or Tag | Integer value representing slave counts used in specifying a Fractional gear ratio. |
| Master Counts | SINT, INT, or DINT | SINT, INT, or DINT | Immediate or Tag | Integer value representing master counts used in specifying a Fractional gear ratio. |
| Master Reference | BOOLEAN | BOOLEAN | Immediate | Sets the master position reference to either Command position or Actual position. 0 = Actual – slave axis motion is generated from the current position of the master axis as measured by its encoder or other feedback device. 1 = Command – slave axis motion is generated from the desired or commanded position of the master axis. |
| Ratio Format | BOOLEAN | BOOLEAN | Immediate | The desired ratio specification format. Select either: 0 = real gear ratio 1 = integer fraction of slave encoder counts to master encoder counts. |
| Clutch | BOOLEAN | BOOLEAN | Immediate | When Clutch is enabled, motion control ramps the slave axis up to gearing speed at the instruction’s defined Acceleration value. If not enabled, the Slave axis immediately locks onto the Master axis. If the Master Axis is currently moving this condition results in an abrupt uncontrolled acceleration event of the Slave Axis which can cause the axis to fault. Select either: 0 = enabled 1 = disabled |
| Accel Rate | REAL | REAL | Immediate or Tag | Acceleration rate of the Slave Axis in % or Acceleration Units. It is applied when the Clutch feature is enabled. |
| Accel Units | DINT | DINT | Immediate | The units used to display the Acceleration value. Select either: 0 = units per sec2 1 = % of maximum acceleration |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Slave Axis | unknown | unknown | unknown | not stated | — | — |
| Master Axis | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |
| Direction | unknown | unknown | unknown | not stated | — | — |
| Ratio | unknown | unknown | unknown | not stated | — | — |
| Slave Counts | unknown | unknown | unknown | not stated | — | — |
| Master Counts | unknown | unknown | unknown | not stated | — | — |
| Master Reference | unknown | unknown | unknown | not stated | — | — |
| Ratio Format | unknown | unknown | unknown | not stated | — | — |
| Clutch | unknown | unknown | unknown | not stated | — | — |
| Accel Rate | unknown | unknown | unknown | not stated | — | — |
| Accel Units | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### MOTION_INSTRUCTION Structure — members (table-4)

Language: shared or unspecified; form: instruction; instruction: MAG; structure: MOTION_INSTRUCTION.

| Mnemonic | Description |
| --- | --- |
| .EN (Enable) Bit 31 | It is set when the rung makes a false-to-true transition and remains set until the servo message transaction is completed and the rung goes false. |
| .DN (Done) Bit 29 | It is set when axis gear has been successfully initiated. |
| .ER (Error) Bit 28 | It is set to indicate that the instruction detected an error, such as if you specified an unconfigured axis. |
| .IP (In Process) Bit 26 | It is set on positive rung transition and cleared if either superseded by another Motion Gear Axes command, or terminated by a stop command, merge, shutdown, or servo fault. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN (Enable) Bit 31 | unknown | unknown | unknown | not stated | — | — |
| .DN (Done) Bit 29 | unknown | unknown | unknown | not stated | — | — |
| .ER (Error) Bit 28 | unknown | unknown | unknown | not stated | — | — |
| .IP (In Process) Bit 26 | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.
- Shared / instruction: For the operands that require you to select from available options, enter your selection as described below.

## Source uncertainties and extraction notices

- **missing-source-type** (table-4, .EN (Enable) Bit 31): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .DN (Done) Bit 29): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .ER (Error) Bit 28): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .IP (In Process) Bit 26): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/motion-move-instructions/motion-axis-gear--mag-.html` — SHA-256 `d5cdae7b5036004cde89d978cb3e80ca39431f83060e5341b555fbbb14140392`
  - Instruction Set → motion-move-instructions → Motion Axis Gear (MAG)
