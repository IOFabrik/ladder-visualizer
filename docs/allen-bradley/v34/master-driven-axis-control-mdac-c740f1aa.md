# Master Driven Axis Control (MDAC)

Logix Designer v34 · instruction

The Master Driven Speed Control (MDSC) function provides the ability to synchronize one or more motion axes to a common Master Axis.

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
| ST | instruction | table-3 | table-4 |

## Source syntax

**ST**

```text
MDAC (SlaveAxis, MasterAxis, MotionControl, MotionType, MasterReference);
```

| MDAC argument | Position | Matching source fields |
| --- | --- | --- |
| SlaveAxis | 1 | table-1 row 1 |
| MasterAxis | 2 | table-1 row 2 |
| MotionControl | 3 | table-1 row 3 |
| MotionType | 4 | table-1 row 4 |
| MasterReference | 5 | table-1 row 5 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: MDAC.

| Operand | Type CompactLogix 5370, Compact GuardLogix 5370, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480 | Type ControlLogix 5570, GuardLogix 5570, ControlLogix 5580, and GuardLogix 5580 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Slave Axis | AXIS_CIP_DRIVE AXIS_VIRTUAL | AXIS_SERVO AXIS_SERVO_DRIVE AXIS_GENERIC_DRIVE AXIS_CIP_DRIVE AXIS_VIRTUALAX | Tag | The Single Axis being controlled by the Master Axis when the motion planner is in Master Driven mode. Ellipsis launches Axis properties dialog. The MDAC link is broken when the following instructions are executed: On the Slave Axis: MAS (All), MCS (All), MGS, MASD, MCSD, MGSD, a mode change. Note that MAS (anything other than All) and MCS (coordinated) do NOT break the MDAC link. The Shutdown instructions (MGSD, MASD, MCSD) never go IP. On the Master Axis: MASD, MCSD, and MGSD. Note that MAS and MCS for any Stop Type, including All, do NOT break the MDAC link. A mode change (Rem Run to Rem Prog or Rem Prog to Rem Run) or an axis fault also breaks the MDAC link. |
| Master Axis | AXIS_CONSUMED AXIS_CIP_DRIVE AXIS_VIRTUAL Tip: AXIS_CONSUMED is supported by Compact GuardLogix 5580, CompactLogix 5380, and CompactLogix 5480 controllers only. | AXIS_CONSUMED AXIS_SERVO AXIS_SERVO_DRIVE AXIS_GENERIC_DRIVE AXIS_CIP_DRIVE AXIS_VIRTUAL | Tag | Any configured Single Axis that the Slave Axis follows. The Master Axis can be any axis that has been configured. Ellipsis launches Axis properties dialog. |
| Motion Control | MOTION_INSTRUCTION | MOTION_INSTRUCTION | Tag | Control tag for the instruction. |
| Motion Type | UNIT32 | UNIT32 | Immediate or Tag | Specifies the move type (MAM, MAJ, MATC, or MAM - Master Offset Move for a Position Cam) executing on the Slave Axis that will be controlled by the Master Axis when a single axis motion instruction is programmed in Master Driven Mode. The enumerations for Motion Type are: All = 0 Move = 1 Jog = 2 Time Cam = 3 Master Offset Move = 4 |
| Master Reference | UNIT32 | UNIT32 | Immediate or Tag | Selects the Master Axis position source as either Actual Position (0) or Command Position (1). |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Slave Axis | unknown | unknown | unknown | not stated | — | — |
| Master Axis | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |
| Motion Type | unknown | unknown | unknown | not stated | — | — |
| Master Reference | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Structured Text — operands (table-3)

Language: ST; form: instruction; instruction: MDAC.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Source | SINT INT DINT REAL STRING structure | tag | Initial element to copy Important: the Source and Destination operands should be the same data type, or unexpected results may occur |
| Destination | SINT INT DINT REAL STRING LINT structure | tag | Initial element to be overwritten by the Source Important: the Source and Destination operands should be the same data type, or unexpected results may occur |
| Length | DINT | immediate or tag | Number of Destination elements to copy |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | input | read | derived | not stated | — | — |
| Destination | output | write | derived | not stated | — | — |
| Length | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### MOTION_INSTRUCTION Bit Leg Definitions for MDAC — members (table-4)

Language: ST; form: instruction; instruction: MDAC.

| Mnemonic | Description |
| --- | --- |
| .EN (Enable) Bit 31 | The enable bit is set when the rung transitions from false-to-true and stays set until the rung goes false. |
| .DN (Done) Bit 29 | The done bit is set when the Master Driven Axis Control instruction is successfully initiated. |
| .ER (Error) Bit 28 | The error bit is set when there is an invalid combination of parameters in the MDAC instruction. |
| .IP (In Process) Bit 26 | The in process bit is set when the MDAC instruction is activated and reset by an instruction (for example, the MASD instruction). |
| .AC (Active) Bit 23 | The active bit is set when a move (MAJ, MAM or MATC) goes IP in Master Driven mode on the axis that is selected as the Slave Axis of the MDAC instruction. If the Slave Axis is started in Time Driven mode, then the AC bit of the MDAC does not go active. The IP bit of the MDAC instruction does not change at this time. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN (Enable) Bit 31 | unknown | unknown | unknown | not stated | — | — |
| .DN (Done) Bit 29 | unknown | unknown | unknown | not stated | — | — |
| .ER (Error) Bit 28 | unknown | unknown | unknown | not stated | — | — |
| .IP (In Process) Bit 26 | unknown | unknown | unknown | not stated | — | — |
| .AC (Active) Bit 23 | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- RLL / instruction: The All for the motion type lets the system know that Master Driven Mode applies to all single axis instructions (that is, MAM, MAJ, MATC, and a MAM (Master Offset Move)). If the Motion Type of the active MDAC is set to anything other than All on a Slave Axis, then executing a MDAC All on the Slave Axis causes a runtime error. For example:
- RLL / instruction: MDAC Move=MAM Master=X Slave=Y - Assigns master and slave axes
- RLL / instruction: MDAC Move=ALL Master=Z Slave=Y - Causes an error because the previous MDAC assigned the MAM to the Y axis. Note that assigning the Slave Y axis to any other Master axis causes the same error because Y is already assigned to a MAM.
- RLL / instruction: To be able to reassign the Master once the All option is used, it is sufficient to execute one of the following for either the Slave Axis or the Master Axis, although you can also choose to execute one of the following for both the Slave Axis and the Master Axis:
- RLL / instruction: If there is an active MDAC (All) on a Slave, then setting the MDAC instruction to a Motion Type other than All causes a runtime error.
- RLL / instruction: To be able to reassign the Master once anything other than the All option is used, you must execute any of the following:
- RLL / instruction: If you assign the same axis to be both a Master and a Slave Axis, an RSLogix 5000 software verification error is generated.
- RLL / instruction: The same Slave axis can be assigned to 2 different Master axes. For example, if X, Y are the Master axes and Z is a Slave axis, then X can be assigned to be the Master axis for MAM instructions for Z and Y is the Master axis for MAJ instructions for Slave Z. Refer to the following illustration.
- RLL / instruction: Use different control words on all MDAC instructions. If the same control word is used for the active and pending MDAC, the IP bit of the pending MDAC will not work properly. When separate axis control words are used for the active and the pending MDAC instructions, the active and the pending MDAC will both have their IP bits set. However, only the active MDAC will have its AC bit set. This is standard operation for all instructions. No detection of the same control word used on multiple instructions is made.
- RLL / instruction: The Master Reference for an MDAC instruction selects the Master Axis position source.
- RLL / instruction: The enumerations for Master Reference Axis are:
- RLL / instruction: Actual – Slave motion is generated from the actual (current) position of the Master Axis as measured by its encoder or other feedback device.
- RLL / instruction: Command – Slave motion is generated from the command (desired) position of the Master Axis.Because there is no Command Position for a Feedback Only Axis, if you select either Actual or Command for Master Reference, the Actual Position of the Master Axis is used. The Actual and Command Position are always the same for this case. No error is generated.Because there is no Actual Position for a Virtual axis, if you select either Actual or Command for Master Reference, the Command Position is used. No error will be generated.
- RLL / instruction: An error is generated if a MDAC instruction is executed that changes the Master Reference of a slave axis that is in motion. The new MDAC instruction will error and the original one will remain active.
- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.
- ST / instruction: Note that you have the option to browse for enumerations in the Structured Text Editor as shown in the following.

## Source uncertainties and extraction notices

- **missing-source-type** (table-4, .EN (Enable) Bit 31): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .DN (Done) Bit 29): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .ER (Error) Bit 28): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .IP (In Process) Bit 26): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .AC (Active) Bit 23): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `15133.htm` — SHA-256 `1117a6be50dd8a247094e0247e90b7ec7a2baac5b6a658ca55e5804bddc44d85`
  - Instruction Set → Motion Move Instructions → Master Driven Axis Control (MDAC)
- `21234.htm` — SHA-256 `ad91fa24381d4758aff5a7c43e74690bbdb47c3e917f04829f1a1d948810c223`
  - Instruction Set → Motion Move Instructions → Master Driven Axis Control (MDAC)
