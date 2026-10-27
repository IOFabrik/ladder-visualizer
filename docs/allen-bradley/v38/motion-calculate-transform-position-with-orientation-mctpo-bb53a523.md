# Motion Calculate Transform Position with Orientation (MCTPO)

Logix Designer v38 · instruction

Use the Motion Calculate Transform Position with Orientation (MCTPO) instruction to:

This information applies to the Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 |  |
| FBD | unspecified |  |  |
| ST | instruction | table-2 |  |

## Source syntax

**ST**

```text
MCTPO(CartesianSystem, RobotSystem, MotionControl, WorkFrame, ToolFrame, Direction, ReferencePosition, TransformPosition, RobotConfiguration, TurnsCounter);
```

| MCTPO argument | Position | Matching source fields |
| --- | --- | --- |
| CartesianSystem | 1 | table-2 row 1 |
| RobotSystem | 2 | table-2 row 2 |
| MotionControl | 3 | table-2 row 3 |
| WorkFrame | 4 | table-2 row 4 |
| ToolFrame | 5 | table-2 row 5 |
| Direction | 6 | No documented matching type/role |
| ReferencePosition | 7 | No documented matching type/role |
| TransformPosition | 8 | No documented matching type/role |
| RobotConfiguration | 9 | No documented matching type/role |
| TurnsCounter | 10 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Configuration — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: MCTPO.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Cartesian System | COORDINATE_SYSTEM | Tag | Cartesian coordinate system used to program the moves. For controllers that support the REF_TO motion data types, the coordinate system operand type can be replaced by the REF_TO_COORDINATE_SYSTEM type. |
| Robot System | COORDINATE_SYSTEM | Tag | Non-Cartesian coordinate system that controls the actual equipment. Reference to Non-Cartesian coordinate system that controls the actual equipment.For controllers that support the REF_TO motion data types, the coordinate system operand type can be replaced by the REF_TO_COORDINATE_SYSTEM type. |
| Motion Control | MOTION_INSTRUCTION | Tag | The control tag for the instruction |
| Work Frame | POSITION_DATA | Immediate Tag | Work Frame offsets are the offsets used to locate the user Work frame of the Robot relative to the origin of the Robot base frame. These offsets consist of an XYZ and RxRyRz value. This allows the programs to be written in the user work space or world frame and transformed to the Robot base frame. To rotate the target position around the X, Y, or Z axis or offset the target position along the X, Y, or Z axis of the Robot base coordinate system, enter the degrees of rotation into the Rx, Ry, and Rz tag members in units of degrees of rotation. Enter the offset distances into X, Y, and Z tag members in coordination units. Set the ID member to a value greater than or equal to zero. To maintain the work frame at the robot base frame, leave structured values at zero, or set the operand tag value to zero. |
| Tool Frame | POSITION_DATA | Immediate Tag | Tool Center Point (TCP) offsets are the offsets used to locate the tool center relative to the center of the End of Arm. These offsets consist of an XYZ and RxRyRz value. To have the target position account for an attached tool having translation and/or orientation offsets, enter the tool offset distances into X, Y, and Z tag members in coordination units. Enter the degrees of tool rotation into the Rx, Ry, and Rz tag members in units of degrees of rotation. Set the ID member to a value greater than or equal to zero. To have the target position reflect only the point at the end-of-arm, leave the structure values at zero, or set the operand tag value to zero. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Cartesian System | unknown | unknown | unknown | not stated | — | — |
| Robot System | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |
| Work Frame | unknown | unknown | unknown | not stated | — | — |
| Tool Frame | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: This table provides the operands used to configure the instruction. These operands cannot be changed at runtime.
- Shared / unspecified: For further information of configuring coordinate systems refer to the Motion Coordinate System User Manual, publication MOTION-UM002.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/motion_multiaxis_coordinated_motion/mctpo.html` — SHA-256 `eb18f319760c9ef51a9dfec22c76cbf0a042da841a0799b8bc3fd84addfa64cb`
  - Instruction Set → motion_multiaxis_coordinated_motion → Motion Calculate Transform Position with Orientation (MCTPO)
