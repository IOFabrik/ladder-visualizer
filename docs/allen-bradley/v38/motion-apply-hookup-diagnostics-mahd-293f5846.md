# Motion Apply Hookup Diagnostics (MAHD)

Logix Designer v38 · instruction

The Motion Apply Hookup Diagnostics (MAHD) instruction is used to apply the results of a previously run the Motion Run Hookup Diagnostics (MRHD) instruction to generate a new set of encoder and servo polarities based on the Observed Direction of motion during the test.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, ControlLogix 5580, and ControlLogix 5590 controllers.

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
| Axis | AXIS_SERVO AXIS_SERVO_DRIVE REF_TO_AXIS_SERVO REF_TO_AXIS_SERVO_DRIVE | Tag | Name of the axis on which to perform the operation. For controllers that support the REF_TO motion data types, the supported axis operand type can be replaced by an equivalent REF_TO type. |
| Motion Control | MOTION_INSTRUCTION | Tag | Structure used to access instruction status parameters. |
| Diagnostic Test | UDINT | Immediate | Selects the specific test for the motion module to run: 0 = motor/encoder hookup test 1 = encoder hookup test 2 = encoder marker test 3 = commutation test |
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

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/motion_motion_configuration/mahd.html` — SHA-256 `5d7aa28a77d690ae39aa438834ff0225a637f6d436fcdce6df3fe2ff35b5d104`
  - Instruction Set → motion_motion_configuration → Motion Apply Hookup Diagnostics (MAHD)
