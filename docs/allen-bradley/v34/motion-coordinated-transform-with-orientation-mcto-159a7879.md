# Motion Coordinated Transform with Orientation (MCTO)

Logix Designer v34 · instruction

Use the MCTO instruction to establish a bidirectional transform that is set up between a Cartesian and a robot system with coordinates that are joint axes of a robot.

This information applies to the Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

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
| ST | instruction | table-3 |  |

## Source syntax

**ST**

```text
MCTO(CartesianSystem, RobotSystem, MotionControl, WorkFrame, ToolFrame);
```

| MCTO argument | Position | Matching source fields |
| --- | --- | --- |
| CartesianSystem | 1 | table-3 row 1 |
| RobotSystem | 2 | table-3 row 2 |
| MotionControl | 3 | table-3 row 3 |
| WorkFrame | 4 | table-3 row 4 |
| ToolFrame | 5 | table-3 row 5 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-3"></a>

### Configuration — operands (table-3)

Language: shared or unspecified; form: unspecified; instruction: MCTO.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Cartesian System | COORDINATE_SYSTEM | tag | Cartesian coordinate system used to program the moves. |
| Robot System | COORDINATE_SYSTEM | tag | Non-Cartesian coordinate system that controls the actual equipment. |
| Motion Control | MOTION_INSTRUCTION | tag | Control tag for the instruction. |
| Work Frame | POSITION_DATA | immediate tag | Work Frame offsets are the offsets used to locate the user Work frame of the Robot relative to the origin of the Robot base frame. These offsets consist of an XYZ and RxRyRz value. This allows the programs to be written in the user work space or world frame and transformed to the Robot base frame. To rotate the target position around the X, Y, or Z axis or offset the target position along the X, Y, or Z axis of the Robot base coordinate system, enter the degrees of rotation into the Rx, Ry, and Rz tag members in units of degrees of rotation, and enter the offset distances into the X, Y, and Z tag members in coordination units. Set the ID member to a value greater than or equal to zero. To maintain the work frame at the robot base frame, leave structure values at zero, or set the operand tag value to zero. |
| Tool Frame | POSITION_DATA | immediate tag | Tool Center Point (TCP) offsets are the offsets used to locate the tool center relative to the center of the End of Arm. These offsets consist of an XYZ and RxRyRz value. To have the target position account for an attached tool having translation and/or orientation offsets, enter the tool offset distances into the X, Y, and Z tag members in coordination units. Enter the degrees of tool rotation into the Rx, Ry, and Rz tag members in units of degrees of rotation. Set the ID member to a value greater than or equal to zero. To have the target position reflect only the point at the end-of-arm, leave the structure values at zero, or set the operand tag value to zero. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Cartesian System | unknown | unknown | unknown | not stated | — | — |
| Robot System | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |
| Work Frame | unknown | unknown | unknown | not stated | — | — |
| Tool Frame | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: The following table provides the operands used to configure the instruction. These operands cannot be changed at runtime.
- Shared / unspecified: For further information of configuring coordinate systems refer to the Motion Coordinate System User Manual publication MOTION-UM002.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `303111.htm` — SHA-256 `4813a90a3f6cf7e2a2546548fd49eca6e81537513a7f4a092e3c24699a150a28`
  - Instruction Set → Multi-Axis Coordinated Motion Instructions → Motion Coordinated Transform with Orientation (MCTO)
- `344788.htm` — SHA-256 `d8fb6a30b7104a26e41fef1690d8c6e450172ef70196c3ce08a0f26bff14e984`
  - Instruction Set → Multi-Axis Coordinated Motion Instructions → Motion Coordinated Transform with Orientation (MCTO)
