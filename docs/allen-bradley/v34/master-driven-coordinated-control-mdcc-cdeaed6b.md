# Master Driven Coordinated Control (MDCC)

Logix Designer v34 · instruction

The Master Driven Coordinated Control (MDCC) instruction defines a Master:Slave relationship between a Master Axis and a Slave Coordinate System.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers. Controller differences are noted where applicable.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram; Ladder Diagram and Structured Text |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text; Ladder Diagram and Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified |  |  |
| ST | instruction | table-1 | table-2 |

## Source syntax

**ST**

```text
MDCC (SlaveCoordinateSystem, MasterAxis, MotionControl, MasterReference, NominalMasterVelocity);
```

| MDCC argument | Position | Matching source fields |
| --- | --- | --- |
| SlaveCoordinateSystem | 1 | No documented matching type/role |
| MasterAxis | 2 | table-1 row 2 |
| MotionControl | 3 | table-1 row 3 |
| MasterReference | 4 | table-1 row 4 |
| NominalMasterVelocity | 5 | table-1 row 5 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram and Structured Text — operands (table-1)

Language: shared or unspecified; form: instruction; instruction: MDCC.

| Operand | Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Slave System | COORDINATE_SYSTEM | COORDINATE_SYSTEM | tag | The Coordinate System that the Master Axis controls when the motion planner is in Master Driven mode. Ellipsis launches the Coordinate System properties dialog. Upon verification, you receive a verification error if the Slave is a non-Cartesian Coordinate System or if the Master Axis is in the Slave Coordinate System. The MDCC link is broken when the following instructions are executed: On any axis in the Slave Coordinate System or the Slave Coordinate System: MAS (All), MCS (All), MGS, MASD, MCSD, MGSD, a mode change. Note that MAS (anything other than All) and MCS do NOT break the MDCC link. The Shutdown instructions (MGSD, MASD, MCSD) never go IP. On the Master Axis: MASD, MCSD, and MGSD. Note that MAS and MCS for any Stop Type, including All, do NOT break the MDCC link. A mode change (Rem Run to Rem Prog or Rem Prog to Rem Run) or an axis fault also breaks the MDCC link. |
| Master Axis | AXIS_CONSUMED AXIS_CIP_DRIVE AXIS_VIRTUAL Tip: AXIS_CONSUMED is supported by Compact GuardLogix 5580, CompactLogix 5380, and CompactLogix 5480 controllers only. | AXIS_CONSUMED AXIS_SERVO AXIS_SERVO_DRIVE AXIS_GENERIC AXIS_GENERIC_DRIVE AXIS_CIP_DRIVE AXIS_VIRTUAL | tag | Any configured Single Axis that the Slave Coordinate System follows. The Master Axis can be any axis that was configured. |
| Motion Control | MOTION_INSTRUCTION | MOTION_INSTRUCTION | tag | Control tag for the instruction. |
| Master Reference | UNIT32 | UNIT32 | immediate tag | Selects the Master position source as either Actual Position (0) or Command Position (1). |
| Nominal Master Velocity | REAL | REAL | immediate tag | Used as an additional conversion constant for master driven MCPM moves programmed in percentage of maximum. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Slave System | unknown | unknown | unknown | not stated | — | — |
| Master Axis | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |
| Master Reference | unknown | unknown | unknown | not stated | — | — |
| Nominal Master Velocity | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Outputs — members (table-2)

Language: ST; form: instruction; instruction: MDCC.

| Mnemonic | Description |
| --- | --- |
| .EN (Enable) Bit 31 | The enable bit is set when the rung transitions from false-to-true and stays set until the rung goes false. |
| .DN (Done) Bit 29 | The done bit is set when the coordinate MDCC instruction is successfully initiated. |
| .ER (Error) Bit 28 | The error bit is set when there is an invalid combination of parameters in the MDCC instruction. |
| .IP (In Process) Bit 26 | The in process bit is set when the MDCC instruction is activated and reset by an instruction (for example, the MCSD instruction). |
| .AC (Active) Bit 23 | The active bit is set when an MCLM or MCCM is activated (that is, when the AC bit of the MCLM or MCCM instruction is set) on a Coordinate System that is selected as the Slave Coordinate System of the MDCC instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN (Enable) Bit 31 | unknown | unknown | unknown | not stated | — | — |
| .DN (Done) Bit 29 | unknown | unknown | unknown | not stated | — | — |
| .ER (Error) Bit 28 | unknown | unknown | unknown | not stated | — | — |
| .IP (In Process) Bit 26 | unknown | unknown | unknown | not stated | — | — |
| .AC (Active) Bit 23 | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / instruction: The Master Reference for an MDCC instruction selects the Master Axis position source.
- Shared / instruction: The enumerations for Master Reference Axis are:
- Shared / instruction: Actual – Slave motion is generated from the actual (current) position of the Master Axis as measured by its encoder or other feedback device.
- Shared / instruction: Command – Slave motion is generated from the command (desired) position of the Master Axis. Because there is no Command Position for a Feedback Only Axis, if you select either Actual or Command for Master Reference, the Actual Position of the Master Axis is used. The Actual and Command Position are always the same for this case. No error is generated. Because there is no Actual Position for a Virtual axis, if you select either Actual or Command for Master Reference, the Command Position is used. No error is generated.
- Shared / instruction: An error is generated if a MDCC instruction is executed that changes the Master Reference of a Slave Coordinate System that is in motion. The new MDCC instruction errors and the original one remains active.
- Shared / instruction: If master driven coordinated move is programmed to run at a speed that equals 100% of maximum and master axis runs at its Nominal Master Velocity, then the coordinated move will run at the configured maximum speed of the coordinate system.
- Shared / instruction: Calculate actual master axis velocity in percentage of the maximum as a percentage of actual master velocity with respect to nominal master velocity. For example, nominal master vel =50 ips therefore actual vel = 40 ips = (40/50) * 100 = 80%.
- Shared / instruction: Calculate actual slave velocity in a percentage of the maximum as a product of programmed slave velocity in the percentage of the maximum and actual master axis velocity percentage of the maximum. For example, programmed slave velocity = 50% of the maximum, master velocity = 80% of the maximum, final slave velocity = 80 * 50 = 40% of the maximum.
- Shared / instruction: Convert final slave velocity in a percentage of maximum to Units/sec as usual. For example, final velocity = 40%, coordinate system maximum is speed 200 Units/sec, final velocity limit is 200 * (40/100) = 80 Units/sec.
- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.
- ST / instruction: You have the option to browse for enumerations in the Structured Text Editor as shown.

## Source uncertainties and extraction notices

- **missing-source-type** (table-2, .EN (Enable) Bit 31): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-2, .DN (Done) Bit 29): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-2, .ER (Error) Bit 28): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-2, .IP (In Process) Bit 26): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-2, .AC (Active) Bit 23): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `15134.htm` — SHA-256 `ca07c5b7226c63f53693229c09cc88b2cc313f367b9d1651fca0bb534be57852`
  - Instruction Set → Multi-Axis Coordinated Motion Instructions → Master Driven Coordinated Control (MDCC)
- `21345.htm` — SHA-256 `c9f53ffe2f57eed480e83bbe495cff3c9b7047c13191d55c53109f825d61bfac`
  - Instruction Set → Multi-Axis Coordinated Motion Instructions → Master Driven Coordinated Control (MDCC)
