# Motion Apply Hookup Diagnostics (MAHD)

Logix Designer v34 · instruction

The Motion Apply Hookup Diagnostics (MAHD) instruction is used to apply the results of a previously run the Motion Run Hookup Diagnostics (MRHD) instruction to generate a new set of encoder and servo polarities based on the Observed Direction of motion during the test.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, and ControlLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram; Ladder Diagram and Structured Text |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text; Ladder Diagram and Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 | table-3 |
| FBD | unspecified |  |  |
| ST | instruction | table-1 | table-3 |

## Source syntax

**ST**

```text
MAHD(Axis,MotionControl,DiagnosticTest,ObservedDirection);
```

| MAHD argument | Position | Matching source fields |
| --- | --- | --- |
| Axis | 1 | table-1 row 1 |
| MotionControl | 2 | table-1 row 2 |
| DiagnosticTest | 3 | table-1 row 3 |
| ObservedDirection | 4 | table-1 row 4 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram and Structured Text — operands (table-1)

Language: shared or unspecified; form: instruction; instruction: MAHD.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Axis | AXIS_SERVO AXIS_SERVO_DRIVE | Tag | Name of the axis to perform operation on. |
| Motion Control | MOTION_INSTRUCTION | Tag | Structure used to access instruction status parameters. |
| Diagnostic Test | UDINT | Immediate | Selects the specific test for the motion module to run: 0 = motor/encoder hookup test 1 = encoder hookup test 2 = encoder marker test |
| Observed Direction | BOOLEAN | Immediate | Sets the direction of the test motion. Select either: 0 = forward 1 = reverse |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Axis | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |
| Diagnostic Test | unknown | unknown | unknown | not stated | — | — |
| Observed Direction | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### MOTION_INSTRUCTION Structure — members (table-3)

Language: shared or unspecified; form: instruction; instruction: MAHD; structure: MOTION_INSTRUCTION.

| Mnemonic | Description |
| --- | --- |
| .EN (Enable) Bit 31 | It is set when the rung makes a false-to-true transition and remains set until the servo message transaction is completed and the rung goes false. |
| .DN (Done) Bit 29 | It is set after the hookup test apply process has been successfully executed. |
| .ER (Error) Bit 28 | It is set to indicate that the instruction detected an error, such as if you specified an unconfigured axis. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN (Enable) Bit 31 | unknown | unknown | unknown | not stated | — | — |
| .DN (Done) Bit 29 | unknown | unknown | unknown | not stated | — | — |
| .ER (Error) Bit 28 | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction. See Data Conversion.
- Shared / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.
- Shared / instruction: For the operands that require you to select from available options, enter your selection as:

## Source uncertainties and extraction notices

- **missing-source-type** (table-3, .EN (Enable) Bit 31): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-3, .DN (Done) Bit 29): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-3, .ER (Error) Bit 28): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14970.htm` — SHA-256 `a9ddff8fa6ad8f7eeafd9c94f6449fe5c6217b468199f8fb8739473656aac613`
  - Instruction Set → Motion Configuration Instructions → Motion Apply Hookup Diagnostics (MAHD)
- `19612.htm` — SHA-256 `73dd8640f5dbf933f99ec8a88fa02e469d0be6a00c19bc21b11928ab23f546ae`
  - Instruction Set → Motion Configuration Instructions → Motion Apply Hookup Diagnostics (MAHD)
