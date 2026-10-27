# Motion Coordinated Shutdown (MCSD)

Logix Designer v38 · instruction

If you change move parameters dynamically by any method, that is by changing move dynamics (MCD or MCCD) or by starting a new instruction before the last one has completed, be aware of the risk of velocity and/or end position overshoot.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram; Ladder Diagram and Structured Text |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text; Ladder Diagram and Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 | table-3 |
| FBD | unspecified |  |  |
| ST | instruction | table-2 | table-3 |

## Source syntax

**ST**

```text
MCSD(CoordinateSystem, MotionControl);
```

| MCSD argument | Position | Matching source fields |
| --- | --- | --- |
| CoordinateSystem | 1 | table-2 row 1 |
| MotionControl | 2 | table-2 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram and Structured Text — operands (table-2)

Language: shared or unspecified; form: instruction; instruction: MCSD.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Coordinate System | COORDINATE_SYSTEM | Tag | Coordinated group of axes. Reference to the coordinated group of axes.For controllers that support the REF_TO Motion data types, the coordinate system operand type can be replaced by the REF_TO_COORDINATE_SYSTEM type. |
| Motion Control | MOTION_INSTRUCTION | Tag | Structure used to access instruction status parameters. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Coordinate System | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Motion Control — members (table-3)

Language: shared or unspecified; form: instruction; instruction: MCSD.

| Mnemonic | Description |
| --- | --- |
| .EN (Enable) Bit 31 | The Enable bit sets when the rung transitions from false to true. It resets when the rung goes from true to false. |
| .DN (Done) Bit 29 | The Done bit sets when the coordinated shutdown is successfully initiated. It resets when the rung transitions from false to true. |
| .ER (Error) Bit 28 | The Error bit sets when the coordinated shutdown fails to initiate successfully. It resets when the rung transitions from false to true. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN (Enable) Bit 31 | unknown | unknown | unknown | not stated | — | — |
| .DN (Done) Bit 29 | unknown | unknown | unknown | not stated | — | — |
| .ER (Error) Bit 28 | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.
- Shared / instruction: The Coordinate System operand specifies the set of motion axes that define the dimensions of a Cartesian coordinate system. For this release the coordinate system supports up to three (3) primary axes. Only the axes configured as primary axes (up to 3) are included in the coordinate velocity calculations.
- Shared / instruction: The following control bits are affected by the MCSD instruction.
- Shared / instruction: MCSD is a transitional instruction:
- Shared / instruction: In relay ladder, toggle the Rung-condition-in from cleared to set each time the instruction should execute.
- Shared / instruction: In structured text, condition the instruction so that it only executes on a transition. See Structured Text Syntax.
- Shared / instruction: When the coordinate system is shut down:
- Shared / instruction: The IP bit of the Master Driven Coordinate Control (MDCC) instruction is reset on an axis that is shutdown.
- Shared / instruction: The AC bit of the MDCC instruction resets when the axis is stopped as it is shutdown.
- Shared / instruction: The MCSD instruction clears the pending Master Axis for all future coordinate system motion instructions.

## Source uncertainties and extraction notices

- **missing-source-type** (table-3, .EN (Enable) Bit 31): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-3, .DN (Done) Bit 29): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-3, .ER (Error) Bit 28): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/motion_multiaxis_coordinated_motion/mcsd.html` — SHA-256 `28c2e3163502444f249627bd926993ebb2be251722c6e80a8869fc4d339a6a11`
  - Instruction Set → motion_multiaxis_coordinated_motion → Motion Coordinated Shutdown (MCSD)
