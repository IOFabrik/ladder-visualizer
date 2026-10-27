# Motion Arm Output Cam (MAOC)

Logix Designer v38 · instruction

The Motion Arm Output Cam (MAOC) instruction offers the functionality to set and reset output bits based on an axis position.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers. Controller differences are noted where applicable.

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
MAOC(Axis, ExecutionTarget, MotionControl, Output, Input, OutputCam, CamStartPosition, CamEndPosition, OutputCompensation, ExecutionMode, ExecutionSchedule, AxisArmPosition, CamArmPosition, PositionReference);
```

| MAOC argument | Position | Matching source fields |
| --- | --- | --- |
| Axis | 1 | table-2 row 1 |
| ExecutionTarget | 2 | table-2 row 2 |
| MotionControl | 3 | table-2 row 3 |
| Output | 4 | table-2 row 4 |
| Input | 5 | table-2 row 5 |
| OutputCam | 6 | table-2 row 6 |
| CamStartPosition | 7 | table-2 row 7 |
| CamEndPosition | 8 | table-2 row 8 |
| OutputCompensation | 9 | table-2 row 9 |
| ExecutionMode | 10 | table-2 row 10 |
| ExecutionSchedule | 11 | table-2 row 11 |
| AxisArmPosition | 12 | table-2 row 12 |
| CamArmPosition | 13 | table-2 row 13 |
| PositionReference | 14 | table-2 row 14 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram and Structured Text — operands (table-2)

Language: shared or unspecified; form: instruction; instruction: MAOC.

| Operand | Type CompactLogix 5370, Compact GuardLogix 5370, Compact GuardLogix 5380, CompactLogix 5380 | Type ControlLogix 5570, GuardLogix 5570, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Axis | AXIS_CIP_DRIVE AXIS_VIRTUAL AXIS_CONSUMED Tip: AXIS_CONSUMED is supported by Compact GuardLogix 5580, and CompactLogix 5380 controllers only. | AXIS_CIP_DRIVE AXIS_VIRTUAL AXIS_CONSUMED AXIS_SERVO AXIS_SERVO_DRIVE AXIS_GENERIC_DRIVE AXIS_GENERIC Tip: AXIS_GENERIC is supported by the ControlLogix 5570 and the GuardLogix 5570 controllers only. | Tag | Name of the axis that provides the position input to the Output Cam. Ellipsis launches Axis Properties dialog. For controllers that support the REF_TO motion data types, the supported axis operand type can be replaced by an equivalent REF_TO type |
| Execution Target | SINT, INT, or DINT | SINT, INT, or DINT | Immediate or Tag | The execution target defines the specific Output Cam from the set connected to the named axis. Behavior is determined by the following: 0...7 – Output Cams executed in the Logix controller. 8...31 – Reserved for future use. |
| Motion Control | MOTION_INSTRUCTION | MOTION_INSTRUCTION | Tag | Structure used to access instruction status parameters. |
| Output | DINT | DINT | Tag | A set of 32 output bits that are set or reset based on the specified Output Cam. It can be either a memory location or a physical output. If Pending is selected as the Execution Schedule, then Output is ignored. |
| Input | DINT | DINT | Tag | A set of 32 input bits that can be used as enable bits depending on the specified Output Cam. It can be either a memory location or a physical input. If Pending is selected as the Execution Schedule, then Input is ignored. |
| Output Cam | OUTPUT_CAM | OUTPUT_CAM | Array Tag | An array of OUTPUT_CAM elements. The elements do not need to be ordered and the array size is determined by the number of cam elements specified. The array size is limited by the available memory of the Logix controller. |
| Cam Start Position | SINT, INT, DINT, or REAL | SINT, INT, DINT, or REAL | Immediate or Tag | Cam Start Position with the Cam End Position define the left and right boundaries of the Output Cam range. |
| Cam End Position | SINT, INT, DINT, or REAL | SINT, INT, DINT, or REAL | Immediate or Tag | Cam End Position with the Cam Start Position define the left and right boundaries of the Output Cam range. |
| Output Compensation | OUTPUT_COMPENSATION | OUTPUT_COMPENSATION | Array Tag | Is an array of 1 to 32 OUTPUT_COMPENSATION elements. The array indices correspond to the output bit numbers. The minimum size of an array is determined by the highest compensated output bit. |
| Execution Mode | SINT, INT, or DINT | SINT, INT, or DINT | Immediate | There are three (3) possible execution modes. The behavior is determined by the mode selected. The options are: 0 = Once – Output Cam is disarmed and the Process Complete Bit of the Motion Instruction is set when the cam position moves beyond the cam start or the cam end position. 1 = Continuous – Output Cam continues on the opposite side of the Output Cam range when the cam position moves beyond the cam start or the cam end position. 2 = Persistent – Output Cam disarms when the cam position moves beyond the cam start or the cam end position. The Output Cam is rearmed when the cam position moves back into the Output Cam range. |
| Execution Schedule | SINT, INT, or DINT | SINT, INT, or DINT | Immediate | Selects when to arm the Output Cam. Options are: 0 = Immediate – Output Cam is armed at once. 1 = Pending – Output cam is armed when the cam position of a currently executing Output Cam moves beyond its cam start or cam end position. When Pending is selected the following parameters are ignored Output, Input, Axis Arm Position, and Reference. 2 = Forward only – Output Cam is armed when the axis approaches or passes through the specified axis arm position in the forward direction. 3 = Reverse only – Output Cam is armed when the axis approaches or passes through the specified axis arm position in the reverse direction. 4 = Bi-directional – Output Cam is armed when the axis approaches or passes through the specified axis arm position in either direction. |
| Axis Arm Position | SINT, INT, DINT, or REAL | SINT, INT, DINT, or REAL | Immediate or Tag | This defines the axis position where the Output Cam is armed when the Execution Schedule is set to Forward Only, Reverse Only, or Bi-Directional and the axis moves in the specified direction. If Pending is selected as the Execution Schedule, then Axis Arm Position is ignored. |
| Cam Arm Position | SINT, INT, DINT, or REAL | SINT, INT, DINT, or REAL | Immediate or Tag | This defines the cam position associated with the axis arm position when the Output Cam is armed. |
| Position Reference | SINT, INT, or DINT | SINT, INT, or DINT | Immediate | Sets whether the Output Cam is connected to either Command position or Actual position of the axis. If Pending is selected as the Execution Schedule, then Reference is ignored. 0 = Actual – the current position of the axis as measured by its encoder or other feedback device. 1 = Command – the desired or commanded position of the master axis. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Axis | unknown | unknown | unknown | not stated | — | — |
| Execution Target | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |
| Output | unknown | unknown | unknown | not stated | — | — |
| Input | unknown | unknown | unknown | not stated | — | — |
| Output Cam | unknown | unknown | unknown | not stated | — | — |
| Cam Start Position | unknown | unknown | unknown | not stated | — | — |
| Cam End Position | unknown | unknown | unknown | not stated | — | — |
| Output Compensation | unknown | unknown | unknown | not stated | — | — |
| Execution Mode | unknown | unknown | unknown | not stated | — | — |
| Execution Schedule | unknown | unknown | unknown | not stated | — | — |
| Axis Arm Position | unknown | unknown | unknown | not stated | — | — |
| Cam Arm Position | unknown | unknown | unknown | not stated | — | — |
| Position Reference | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### MOTION_INSTRUCTION Structure — members (table-4)

Language: ST; form: instruction; instruction: MAOC; structure: MOTION_INSTRUCTION.

| Mnemonic | Description |
| --- | --- |
| .EN (Enable) Bit 31 | It is set to true when the rung makes a false-to-true transition and remains set until the rung goes false. |
| .DN (Done) Bit 29 | It is set to true when Output Cam has been successfully initiated. |
| .ER (Error) Bit 28 | It is set to true to indicate that the instruction detected an error, such as if you specified an unconfigured axis. |
| .IP (In Process) Bit 26 | It is set to true when the Output Cam has been initiated successfully and cleared to false if either superseded by another Motion Arm Output Cam command, terminated by a Motion Disarm Output Cam command, or cam position moves beyond defined Output Cam range while execution mode is set to once. |
| .PC (Process Complete) Bit 27 | It is cleared to false on positive rung transition and set in once Execution Mode when cam position moves beyond defined Output Cam range. |
| .SEGMENT | It is set to the array index associated with error 36 (Illegal Output Cam) or error 37 (Illegal Output Compensation). Only the first of multiple errors is stored. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN (Enable) Bit 31 | unknown | unknown | unknown | not stated | — | — |
| .DN (Done) Bit 29 | unknown | unknown | unknown | not stated | — | — |
| .ER (Error) Bit 28 | unknown | unknown | unknown | not stated | — | — |
| .IP (In Process) Bit 26 | unknown | unknown | unknown | not stated | — | — |
| .PC (Process Complete) Bit 27 | unknown | unknown | unknown | not stated | — | — |
| .SEGMENT | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction. See Data Conversion.
- ST / instruction: For the array operands, you do not have to include the array index. If you do not include the index, the instruction starts with the first element in the array ([0]). See Structured Text Syntax for more information on the syntax of expressions within structured text.
- ST / instruction: For the operands that require you to select from available options, enter your selection as:
- ST / instruction: A valid Cam Arm position is any position, between and including, the Cam Start and Cam End positions. If the Cam Arm position is set to a value equal to (or very close to) the Cam Start or Cam End position, compensation may put a cam position out of range of the Cam Start and Cam End position. Compensation is affected by Output Compensation values specified for Position Offset, Latch Delay, and Unlatch Delay, as well as internal compensation values applied based on the Reference and Output parameters of the MAOC instruction.
- ST / instruction: No side effects occur if the MAOC instruction is configured with an Execution mode of Continuous or Persistent, and a pending MAOC instruction does not exist when the Output Cam is armed and the axis moves.
- ST / instruction: These side effects may occur if the MAOC instruction is configured with an Execution Mode of Once Only, and a pending MAOC exists when the Output Cam is armed and the axis moves.
- ST / instruction: One or more outputs may never change state.
- ST / instruction: The MAOC instruction may complete immediately.
- ST / instruction: One possible side effect of a pending MAOC instruction existing when the Output Cam is armed and the axis moves is that one or more outputs could begin executing based on the configuration of the pending MAOC instruction.

## Source uncertainties and extraction notices

- **missing-source-type** (table-4, .EN (Enable) Bit 31): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .DN (Done) Bit 29): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .ER (Error) Bit 28): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .IP (In Process) Bit 26): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .PC (Process Complete) Bit 27): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .SEGMENT): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/motion_motion_event/maoc.html` — SHA-256 `f83308831334a2c48d7325b75d7753671250c1506542b082dbeae3bf9c22e1f1`
  - Instruction Set → motion_motion_event → Motion Arm Output Cam (MAOC)
