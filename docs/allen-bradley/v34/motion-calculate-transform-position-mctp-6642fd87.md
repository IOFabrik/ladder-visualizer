# Motion Calculate Transform Position (MCTP)

Logix Designer v34 · instruction

Use the MCTP instruction to calculate the position of a point in one coordinate system to the equivalent point in a second coordinate system.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram; Ladder Diagram and Structured Text |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text; Ladder Diagram and Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-3, table-4 |  |
| FBD | unspecified |  |  |
| ST | instruction | table-3, table-4 |  |

## Source syntax

**ST**

```text
MCTP(Source System, Target System, Motion Control, Orientation, Translation, Transform Direction, Reference Position, Transform Position);
```

| MCTP argument | Position | Matching source fields |
| --- | --- | --- |
| Source System | 1 | table-3 row 1 |
| Target System | 2 | table-3 row 2 |
| Motion Control | 3 | table-3 row 3 |
| Orientation | 4 | No documented matching type/role |
| Translation | 5 | table-3 row 4 |
| Transform Direction | 6 | table-4 row 1 |
| Reference Position | 7 | table-4 row 8 |
| Transform Position | 8 | table-4 row 11 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-3"></a>

### Ladder Diagram and Structured Text — operands (table-3)

Language: shared or unspecified; form: instruction; instruction: MCTP.

| Operand | Type | Format | Description | Description |
| --- | --- | --- | --- | --- |
| Source System | COORDINATE_SYSTEM | Tag | Cartesian coordinate system for Cartesian positions of the robot | Cartesian coordinate system for Cartesian positions of the robot |
| Target System | COORDINATE_SYSTEM | Tag | Non-Cartesian coordinate system that controls the actual equipment | Non-Cartesian coordinate system that controls the actual equipment |
| Motion Control | MOTION_INSTRUCTION | Tag | Control tag for the instruction. | Control tag for the instruction. |
| Translation | REAL[3] | Array | Do you want to offset the target position along the X1, X2, or X3 axis? | Do you want to offset the target position along the X1, X2, or X3 axis? |
| Translation | REAL[3] | Array | If | Then |
| Translation | REAL[3] | Array | No | Leave the array values at zero. |
| Translation | REAL[3] | Array | Yes | Enter the offset distances into the array. Enter the offset distances in coordinate units. Put the offset distance for X1 in the first element of the array, and so on. |
| Translation | REAL[3] | Array | Use an array of three REALs even if a coordinate system has only one or two axes. | Use an array of three REALs even if a coordinate system has only one or two axes. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source System | unknown | unknown | unknown | not stated | — | — |
| Target System | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |
| Translation | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### Ladder Diagram and Structured Text — operands (table-4)

Language: shared or unspecified; form: instruction; instruction: MCTP.

| Operand | Type | Format | Description | Description | Description | Description | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Transform Direction | DINT | Immediate | For Robot Type | To calculate | With the base turned to the | And the robot is | Select |
| Transform Direction | DINT | Immediate | All | Cartesian Position |  |  | Forward |
| Transform Direction | DINT | Immediate | Cartesian Delta 2D Delta 3D SCARA Delta | Joint Angles |  |  | Inverse |
| Transform Direction | DINT | Immediate | Articulated Independent Articulated Dependent SCARA Independent | Joint Angles | Same Quadrant as the Point | Right Arm Configuration | Inverse Right Arm |
| Transform Direction | DINT | Immediate | Articulated Independent Articulated Dependent SCARA Independent | Joint Angles | Same Quadrant as the Point | Left Arm Configuration | Inverse Left Arm |
| Transform Direction | DINT | Immediate | Articulated Independent Articulated Dependent SCARA Independent | Joint Angles | Opposite Quadrant from the Point | Right Arm Configuration | Inverse Right Arm Mirror |
| Transform Direction | DINT | Immediate | Articulated Independent Articulated Dependent SCARA Independent | Joint Angles | Opposite Quadrant from the Point | Left Arm Configuration | Inverse Left Arm Mirror |
| Reference Position | REAL[3] | Array | If the transform direction is: | If the transform direction is: | Then enter an array that has the: | Then enter an array that has the: | Then enter an array that has the: |
| Reference Position | REAL[3] | Array | Forward | Forward | Joint Angles | Joint Angles | Joint Angles |
| Reference Position | REAL[3] | Array | Inverse | Inverse | Cartesian Positions | Cartesian Positions | Cartesian Positions |
| Transform Position | REAL[3] | Array | Array that stores the calculated position | Array that stores the calculated position | Array that stores the calculated position | Array that stores the calculated position | Array that stores the calculated position |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Transform Direction | unknown | unknown | unknown | not stated | — | — |
| Reference Position | unknown | unknown | unknown | not stated | — | — |
| Transform Position | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / instruction: Enter the transform direction without spaces. For example, a transform direction of Inverse Left Arm is entered as InverseLeftArm.
- Shared / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.
- Shared / instruction: The MCTP instruction is similar to the MCT instruction except the MCTP instruction doesn't start a transform. It calculates a position once each time you execute it.
- Shared / instruction: Follow these guidelines to use an MCTP instruction.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `15053.htm` — SHA-256 `584d9e7f44d5e06a4b966c1130f4eb3eb6d4185da9f14929532bfdc42cac2af6`
  - Instruction Set → Multi-Axis Coordinated Motion Instructions → Motion Calculate Transform Position (MCTP)
- `19712.htm` — SHA-256 `c2c5741b6d96b60a9566217409e5106df7bb98f0469bee6e5309297d5172cbd3`
  - Instruction Set → Multi-Axis Coordinated Motion Instructions → Motion Calculate Transform Position (MCTP)
