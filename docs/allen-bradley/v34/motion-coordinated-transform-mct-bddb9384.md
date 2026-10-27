# Motion Coordinated Transform (MCT)

Logix Designer v34 · instruction

Use the MCT instruction to start a transform that links two coordinate systems together.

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
MCT(Source System, Target System, Motion Control, Orientation, Translation);
```

| MCT argument | Position | Matching source fields |
| --- | --- | --- |
| Source System | 1 | table-3 row 1 |
| Target System | 2 | table-3 row 2 |
| Motion Control | 3 | table-3 row 3 |
| Orientation | 4 | table-3 row 4 |
| Translation | 5 | table-3 row 9 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-3"></a>

### Ladder Diagram and Structured Text — operands (table-3)

Language: shared or unspecified; form: instruction; instruction: MCT.

| Operand | Type | Format | Description | Description |
| --- | --- | --- | --- | --- |
| Source System | COORDINATE_SYSTEM | Tag | Coordinate system that you use to program the moves. Typically this is the Cartesian coordinate system. | Coordinate system that you use to program the moves. Typically this is the Cartesian coordinate system. |
| Target System | COORDINATE_SYSTEM | Tag | Non-Cartesian coordinate system that controls the actual equipment | Non-Cartesian coordinate system that controls the actual equipment |
| Motion Control | MOTION_INSTRUCTION | Tag | Control tag for the instruction. | Control tag for the instruction. |
| Orientation | REAL[3] (units = coordinate units) | Array | Do you want to rotate the target position around the X1, X2, or X3 axis? | Do you want to rotate the target position around the X1, X2, or X3 axis? |
| Orientation | REAL[3] (units = coordinate units) | Array | If | Then |
| Orientation | REAL[3] (units = coordinate units) | Array | No | Leave the array vales at zero. |
| Orientation | REAL[3] (units = coordinate units) | Array | Yes | Enter the degrees of rotation into the array. Put the degrees of rotation around X1 in the first element of the array, and then add the other elements. |
| Orientation | REAL[3] (units = coordinate units) | Array | Use an array of three REALs even if a coordinate system has only one or two axes. | Use an array of three REALs even if a coordinate system has only one or two axes. |
| Translation | REAL[3] (units = coordinate units) | Array | Do you want to offset the target position along the X1, X2, or X3 axis? | Do you want to offset the target position along the X1, X2, or X3 axis? |
| Translation | REAL[3] (units = coordinate units) | Array | If | Then |
| Translation | REAL[3] (units = coordinate units) | Array | No | Leave the array values at zero. |
| Translation | REAL[3] (units = coordinate units) | Array | Yes | Enter the offset distances into the array. Enter the offset distances in coordinate units. Put the offset distance for X1 in the first element of the array, and then add the other elements. |
| Translation | REAL[3] (units = coordinate units) | Array | Use an array of three REALs even if a coordinate system has only one or two axes. | Use an array of three REALs even if a coordinate system has only one or two axes. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source System | unknown | unknown | unknown | not stated | — | — |
| Target System | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |
| Orientation | unknown | unknown | unknown | not stated | — | — |
| Translation | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.
- Shared / instruction: The transform controls up to three joints of the robot: J1, J2, and J3.
- Shared / instruction: The following illustrations show the flow of data when an MCT Instruction is active. CS1 is a Cartesian coordinate system containing X1, X2 and X3 axes as the source of the MCT instruction. CS2 is the joint coordinate system containing J1, J2, and J3 axes as the target of the MCT instruction.
- Shared / instruction: All axes units are in Coordinate Units
- Shared / instruction: Follow these guidelines to use an MCTP instruction.
- Shared / instruction: Follow these guidelines to use an MCT instruction.
- Shared / instruction: These axes are typically virtual.
- Shared / instruction: It is best to give large conversion constants to the virtual Cartesian axes in a transform, such as 100,000 or 1,000,000 counts/position unit. The maximum travel limit of the robot is:
- Shared / instruction: Do you want the robot to move like a left arm or a right arm?
- Shared / instruction: Before you start the transform, move the robot to a resting position that gives it the arm side that you want (left or right).
- Shared / instruction: Once you start the transform and initiate a Cartesian move in the Source coordinate system, the robot stays as a left arm or a right arm. If it starts as a left arm, it moves as a left arm. If it starts as a right arm, it moves as a right arm. You can always flip it from a left arm to a right arm or vice versa. To do that, move the joints directly.
- Shared / instruction: This is a transitional instruction. In a ladder diagram, toggle the Rung-condition-in from false to true each time you want to execute the instruction.
- Shared / instruction: When you execute the instruction, the transform starts and the IP bit turns on.
- Shared / instruction: You can let the rung go false once you execute the instruction. The transform stays active.
- Shared / instruction: Start the transform before you start any motion.
- Shared / instruction: In structured text, instructions execute each time they are scanned. Condition the instruction so that it only executes on a transition. Use one of these methods:
- Shared / instruction: You cannot start a transform if any motion process is controlling an axis of the source or target coordinate systems.
- Shared / instruction: Example: Start the transform before you start gearing or camming.
- Shared / instruction: Use an MCS instruction to cancel the transform.
- Shared / instruction: A transform is bi-directional.
- Shared / instruction: When you start the transform, the position of the source coordinate system changes to match the corresponding position of the target coordinate system. After that, if you move either system, the other system moves in response.
- Shared / instruction: The controller continues to control the axes even if you stop scanning the MCT instruction or its rung goes false. Use a Motion Coordinated Stop (MCS) instruction to stop the motion in the coordinate system, cancel the transform, or both.
- Shared / instruction: Then, execute the instruction again. To execute the instruction, toggle the rung-condition-in from false to true.
- Shared / instruction: If you change the geometry of the equipment, execute the instruction again.
- Shared / instruction: The rotations around X, Y, Z are entered in the following order:
- Shared / instruction: The first element from the first MCTP orientation operand array is used to specify X rotation.
- Shared / instruction: The second element from the second MCTP orientation operand is used to specify Y rotation.
- Shared / instruction: The third element from the third MCTP orientation operand is used to specify Z rotation.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `15049.htm` — SHA-256 `4ea4757d3fd02e0f0cff84fe92e0c78e3a142b55d68812fc9a410cfdd4c6b3a6`
  - Instruction Set → Multi-Axis Coordinated Motion Instructions → Motion Coordinated Transform (MCT)
- `21430.htm` — SHA-256 `4f347cd8443e6862ffd3b9db83b927187e931335921190de573db5b197d41a14`
  - Instruction Set → Multi-Axis Coordinated Motion Instructions → Motion Coordinated Transform (MCT)
