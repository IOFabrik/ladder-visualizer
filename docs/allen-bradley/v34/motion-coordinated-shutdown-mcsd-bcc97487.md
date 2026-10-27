# Motion Coordinated Shutdown (MCSD)

Logix Designer v34 · instruction

Use the Motion Coordinated Shutdown (MCSD) instruction to perform a controlled shutdown of all the axes in the named coordinate system.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram; Ladder Diagram and Structured Text |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text; Ladder Diagram and Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-3 | table-4 |
| FBD | unspecified |  |  |
| ST | instruction | table-3 | table-4 |

## Source syntax

**ST**

```text
MCSD(CoordinateSystem, MotionControl);
```

| MCSD argument | Position | Matching source fields |
| --- | --- | --- |
| CoordinateSystem | 1 | table-3 row 1 |
| MotionControl | 2 | table-3 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-3"></a>

### Ladder Diagram and Structured Text — operands (table-3)

Language: shared or unspecified; form: instruction; instruction: MCSD.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Coordinate System | COORDINATE_SYSTEM | Tag | Coordinated group of axes. |
| Motion Control | MOTION_INSTRUCTION | Tag | Structure used to access instruction status parameters. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Coordinate System | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### Motion Control — members (table-4)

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
- Shared / instruction: When the coordinate system is shut down:

## Source uncertainties and extraction notices

- **missing-source-type** (table-4, .EN (Enable) Bit 31): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .DN (Done) Bit 29): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .ER (Error) Bit 28): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `15048.htm` — SHA-256 `b2c4ea6b1d666133e91e480d7cc2fd5129b2cd56c81eb93ffc257ac42493e439`
  - Instruction Set → Multi-Axis Coordinated Motion Instructions → Motion Coordinated Shutdown (MCSD)
- `21429.htm` — SHA-256 `96b00383c63b0adfa4fafb7d7cd60d4b065787ce552306aef8089be8c3d3535c`
  - Instruction Set → Multi-Axis Coordinated Motion Instructions → Motion Coordinated Shutdown (MCSD)
