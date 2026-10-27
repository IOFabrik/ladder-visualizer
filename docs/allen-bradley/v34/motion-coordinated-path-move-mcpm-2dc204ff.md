# Motion Coordinated Path Move (MCPM)

Logix Designer v34 · instruction

Use the MCPM instruction to start a multi-dimensional coordinated path move for the specified Primary axes (X, Y, Z) and orientation axes (Rx, Ry, Rz) of a Cartesian coordinate system.


## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-3, table-4, table-5, table-6 |  |
| FBD | unspecified |  |  |
| ST | instruction | table-3, table-4, table-5, table-6 |  |

## Source syntax

**ST**

```text
MCPM (CoordinateSystem, MotionControl, Path, Length, Dynamics, LockPosition, LockDirection);
```

| MCPM argument | Position | Matching source fields |
| --- | --- | --- |
| CoordinateSystem | 1 | table-3 row 1 |
| MotionControl | 2 | table-3 row 2 |
| Path | 3 | table-4 row 1 |
| Length | 4 | table-4 row 2 |
| Dynamics | 5 | table-4 row 3 |
| LockPosition | 6 | table-4 row 4 |
| LockDirection | 7 | table-4 row 5 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-3"></a>

### Configuration — operands (table-3)

Language: shared or unspecified; form: unspecified; instruction: MCPM.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Coordinate System | COORDINATE_SYSTEM | Tag | Cartesian coordinate system used to program the moves. |
| Motion Control | MOTION_INSTRUCTION | Tag | Structure used to access instruction status parameters. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Coordinate System | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### Inputs — operands (table-4)

Language: shared or unspecified; form: unspecified; instruction: MCPM.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Path | PATH_DATA | Tag | See PATH_DATA Structure |
| Length | DINT | Immediate Tag | This input is immediate and indicates the length of the PATH_DATA input. Tip: Set the length to 1. Values greater than 1 are reserved for future use. |
| Dynamics | DYNAMICS_DATA | Tag | See DYNAMICS_DATA Structure |
| Lock Position | REAL | Tag | Position on the Master Axis where a Slave should start following the master after the move has been initiated on the slave axis coordinate system. Tip: Lock Position is only valid when the MCPM instruction is used in Master Driven Speed Control mode. |
| Lock Direction | UINT32 | Tag | Specifies the conditions when the Lock should be activated. Tip: Lock Direction is only valid when the MCPM instruction is used in Master Driven Speed Control mode. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Path | unknown | unknown | unknown | not stated | — | — |
| Length | unknown | unknown | unknown | not stated | — | — |
| Dynamics | unknown | unknown | unknown | not stated | — | — |
| Lock Position | unknown | unknown | unknown | not stated | — | — |
| Lock Direction | unknown | unknown | unknown | not stated | — | — |

<a id="table-5"></a>

### PATH_DATA Structure — operands (table-5)

Language: shared or unspecified; form: unspecified; instruction: MCPM; structure: PATH_DATA.

| Operand | Scroll, List, or Check Box | Data Type | Default | Notes |
| --- | --- | --- | --- | --- |
| Interpolation Type | List of Point-to-Point (0) Continuous Path Linear (1) | DINT | 0 | Point-to-point move2 Continuous Path Linear See Interpolation Type related topics below. |
| Position [X, Y, Z, Rx, Ry, Rz] | List of constant or variable | REAL [9] 1 | 0 | [X,Y.Z] in Coordination Units, [Rx, Ry, Rz] X-Y-Z fixed angle format in degrees Index 0: X 1: Y 2: Z 3: Rx 4: Ry 5: Rz 6: *2 7: *2 8: *2 See Position related topics in the following section. |
| Robot Configuration | List of Bit values : Bit0 – Robot Configuration Change(1)/Same(0) Bit1 – Lefty(1)/Righty(0) Bit2 – Above(1)/Below(0) Bit3 – Flip(1)/No flip(0) | DINT | 0 | Bit 0 to 3 – Applies only to Articulated and SCARA geometries. Set to zero for Delta geometries. See Robot configuration. |
| Turns Counters | List of variables | INT 16 [4] | 0 | Index 0: J1 1: J4 2: J6 3 2 Joint axes turns counters. Each integer is a signed value (±127). |
| Move Type | List of Absolute (0), Incremental (1) | DINT | 0 | Select the move type. Refer to Motion Coordinated Linear Move (MCLM) for more information on this operand. |
| Termination Type | List of Actual Tolerance(0), No Settle(1) Command Tolerance(6) | DINT | 0 | Refer to Motion Coordinated Linear Move (MCLM) for more information on this operand. |
| Command Tolerance Linear | List of constant or variable | REAL | 0 | Used for Cartesian Primary axes position only. Coordination Units Linear |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Interpolation Type | unknown | unknown | unknown | not stated | — | — |
| Position [X, Y, Z, Rx, Ry, Rz] | unknown | unknown | unknown | not stated | — | — |
| Robot Configuration | unknown | unknown | unknown | not stated | — | — |
| Turns Counters | unknown | unknown | unknown | not stated | — | — |
| Move Type | unknown | unknown | unknown | not stated | — | — |
| Termination Type | unknown | unknown | unknown | not stated | — | — |
| Command Tolerance Linear | unknown | unknown | unknown | not stated | — | — |

<a id="table-6"></a>

### DYNAMICS_DATA_STRUCTURE — operands (table-6)

Language: shared or unspecified; form: unspecified; instruction: MCPM; structure: PATH_DATA.

| Operand | Scroll, List, or Check Box | Data Type | Default | Notes |
| --- | --- | --- | --- | --- |
| Units Mode | List of 0 = % of Maximum 1 = Coord Units (per) | DINT | 0 | See Units Mode section. |
| Time Units | List of 0 = Seconds 1 = Master Units | DINT | 0 | Not applicable if Percentage of Maximum is selected as unit mode. Applies to speed, acceleration, and deceleration only. See Time Units section. |
| Profile | List of 0= Trapezoidal 1= S-Curve | REAL | 0 | 1 See Profile section. |
| Speed | List of Constant or Value | REAL | 0 | 1 % of Maximum or Coordination Units/Time Units. |
| Acceleration | List of Constant or Value | REAL | 0 | 1 % of Maximum or Coordination Units/Time Units2. |
| Deceleration | List of Constant or Value | REAL | 0 | 1 % of Maximum or Coordination Units/Time Units2. |
| Acceleration Jerk | List of Constant or Value | REAL | 0 | % of Time accelerating For all axes always See Acceleration Jerk section below. Applies to acceleration and orientation acceleration. |
| Deceleration Jerk | List of Constant or Value | REAL | 0 | % of Time deceleration For all axes always. Applies to deceleration and orientation deceleration. |
| Orientation Speed | List of Constant or Value | REAL | 0 | % of Maximum of orientation speed in coordinate system configuration or Degrees/Time Unit. |
| Orientation Acceleration | List of Constant or Value | REAL | 0 | % of Maximum orientation acceleration in coordinate system configuration or Degrees/Time Unit2. |
| Orientation Deceleration | List of Constant or Value | REAL | 0 | % of Maximum orientation deceleration in coordinate system configuration or Degrees/Tim Unit2. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Units Mode | unknown | unknown | unknown | not stated | — | — |
| Time Units | unknown | unknown | unknown | not stated | — | — |
| Profile | unknown | unknown | unknown | not stated | — | — |
| Speed | unknown | unknown | unknown | not stated | — | — |
| Acceleration | unknown | unknown | unknown | not stated | — | — |
| Deceleration | unknown | unknown | unknown | not stated | — | — |
| Acceleration Jerk | unknown | unknown | unknown | not stated | — | — |
| Deceleration Jerk | unknown | unknown | unknown | not stated | — | — |
| Orientation Speed | unknown | unknown | unknown | not stated | — | — |
| Orientation Acceleration | unknown | unknown | unknown | not stated | — | — |
| Orientation Deceleration | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: This table provides the operands used to configure the instruction. These operands cannot be changed at runtime.
- Shared / unspecified: For further information of configuring coordinate systems refer to the Motion Coordinate System User Manual publication MOTION-UM002.
- Shared / unspecified: This table explains the instruction inputs. The inputs may be field device signals from input devices or derived from user logic.
- Shared / unspecified: 1 The units mode specifies the units for dynamics parameters of the coordinated move and not the individual axes. The two selections give an option for the user to program directly in Coordination Units or % of the maximum configured in the coordinate system tag. All the primary axes are configured in different user units, such as mm, inches, and cm, while the orientation axes units are in degrees.
- Shared / unspecified: 2 Reserved for future use.
- Shared / unspecified: Interpolation Type
- Shared / unspecified: This is a one dimensional array, whose dimension is defined to be at least equivalent to the number of axes specified in the coordinate system, 6 in Cartesian coordinate system where X, Y, Z, Rx, Ry, Rz are values of the TCP with reference to a reference frame. The Position array defines either the new absolute or incremental position.
- Shared / unspecified: Below is an example of TCP point which has translation on X, Y, and Z axis followed with rotation on Z axis (Rz = 90°) resulting in TCP’s X axis aligning with Y axis of reference frame.
- Shared / unspecified: See Configuring Cartesian XYZRxRyRz Coordinate System for more details on Cartesian coordinate system.
- Shared / unspecified: A robot can reach an end destination position with different joint positions and, consequently different robot configurations within the confines of established joint limits. If the user wants the robot to move to a position with a specific configuration in continuous path (CP) mode, specify the end position along with the desired pose of the robot.
- Shared / unspecified: For more details refer to the Motion Coordinate System User Manual publication MOTION-UM002 for configuration sections for SCARA Independent J1J2J3J6 Robots, Articulated Dependent J1J2J3J6 Robots, and Articulated Independent J1J2J3J4J5J6 Robots.
- Shared / unspecified: For the example consider that a MDCC establishes a linkage between Master axis and slave Coordinate system. The Master axis is being moved by an MAM instruction and an MCPM instruction is executing: The resultant Speed/Acceleration/Deceleration value can be calculated as shown below.
- Shared / unspecified: This parameter specifies the percentage of Time, of the Acceleration that the MCPM path should use, to compute the acceleration jerk rate of the MCPM path move. This is always programmed in units of percentage of time.
- Shared / unspecified: See Jerk Unit topic below on how to convert percentage of Time to engineering units.
- Shared / unspecified: See Acceleration Jerk topic in MCLM document for more details
- Shared / unspecified: This parameter specifies the percentage of Time for the Deceleration that the MCPM path should use to compute the deceleration jerk rate of the MCPM path move. This is always programmed in units of percentage of time.
- Shared / unspecified: See Jerk Units topic below on how to convert percentage of Time to engineering units.
- Shared / unspecified: See Deceleration Jerk topic in MCLM document for more details.
- Shared / unspecified: If you want to convert % of Time to engineering units, use these equations.
- Shared / unspecified: Orientation speed is a vector speed, its value is applied as a single orientation vector composed of Rx Ry and Rz as orthogonal components. For example if the Orientation speed is 5 Deg/Sec.
- Shared / unspecified: Orientation acceleration/deceleration is a vector value, its value is applied as a single orientation vector composed of Rx, Ry and Rz as orthogonal components. For example if the Orientation acceleration or deceleration is set to 5 Deg/Sec2, then
- Shared / unspecified: Specifies the direction that the master axis must be moving when it crosses the Lock Position for the lock to be activated.
- Shared / unspecified: Specifies the master axis position where the slave will become locked to the master axis.
- Shared / unspecified: N/A

## Related reference topics

- [Motion Coordinated Linear Move (MCLM)](motion-coordinated-linear-move-mclm-a686074f.md)
- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)
- [Motion Coordinated Transform with Orientation (MCTO)](motion-coordinated-transform-with-orientation-mcto-159a7879.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `302866.htm` — SHA-256 `9f350f8a83e188940f8d53ff12aa9f0837b6e186f4d809fb6bbe58e4f9fea9a6`
  - Instruction Set → Multi-Axis Coordinated Motion Instructions → Motion Coordinated Path Move (MCPM)
- `344797.htm` — SHA-256 `34eb0cc481c3a347cc61cb2e9e5204d705ded8721ebde96c3e0a029d2c7c4d6a`
  - Instruction Set → Multi-Axis Coordinated Motion Instructions → Motion Coordinated Path Move (MCPM)
