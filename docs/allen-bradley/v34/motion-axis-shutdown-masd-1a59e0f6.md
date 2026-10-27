# Motion Axis Shutdown (MASD)

Logix Designer v34 · instruction

Use the Motion Axis Shutdown (MASD) instruction to force a specified axis into the Shutdown state.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers. Controller differences are noted where applicable.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram; Ladder Diagram and Structured Text |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text; Ladder Diagram and Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 | table-2 |
| FBD | unspecified |  |  |
| ST | instruction | table-1 | table-2 |

## Source syntax

**ST**

```text
MASD(Axis,MotionControl);
```

| MASD argument | Position | Matching source fields |
| --- | --- | --- |
| Axis | 1 | table-1 row 1 |
| MotionControl | 2 | table-1 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram and Structured Text — operands (table-1)

Language: shared or unspecified; form: instruction; instruction: MASD.

| Operand | Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Axis | AXIS_CIP_DRIVE AXIS_VIRTUAL | AXIS_CIP_DRIVE AXIS_GENERIC AXIS_GENERIC_DRIVE AXIS_SERVO AXIS_SERVO_DRIVE AXIS_VIRTUAL Tip: AXIS_GENERIC is supported by the ControlLogix 5570 and the GuardLogix 5570 controllers only. | Tag | Name of the axis to perform operation on |
| Motion Control | MOTION_INSTRUCTION |  | Tag | Structure used to access instruction status parameters. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Axis | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### MOTION_INSTRUCTION Structure — members (table-2)

Language: shared or unspecified; form: instruction; instruction: MASD; structure: MOTION_INSTRUCTION.

| Mnemonic | Description |
| --- | --- |
| .EN (Enable) Bit 31 | It is set when the rung makes a false-to-true transition and remains set until the servo message transaction is completed and the rung goes false. |
| .DN (Done) Bit 29 | It is set when the axes have been successfully set to Shutdown state. |
| .ER (Done) Bit 28 | It is set to indicate that the instruction detected an error, such as if you specified an unconfigured axis. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN (Enable) Bit 31 | unknown | unknown | unknown | not stated | — | — |
| .DN (Done) Bit 29 | unknown | unknown | unknown | not stated | — | — |
| .ER (Done) Bit 28 | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Source uncertainties and extraction notices

- **missing-source-type** (table-2, .EN (Enable) Bit 31): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-2, .DN (Done) Bit 29): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-2, .ER (Done) Bit 28): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `15072.htm` — SHA-256 `84de8126c7a23b72b07d570893986320a749e6112a9e5724907e3650be9b0a34`
  - Instruction Set → Motion State Instructions → Motion Axis Shutdown (MASD)
- `19825.htm` — SHA-256 `e2f065b29f275cfc960b4b41b3d8026240099b6d418a5ce91d0d6ebd4aeb6fd5`
  - Instruction Set → Motion State Instructions → Motion Axis Shutdown (MASD)
