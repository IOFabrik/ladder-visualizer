# Motion Disarm Watch (MDW)

Logix Designer v38 · instruction

Use the Motion Disarm Watch (MDW) instruction to disarm watch-position event-checking for an axis.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers. Controller differences are noted where applicable.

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

**RLL**

```text
Use the Motion Disarm Watch (MDW) instruction to disarm watch-position event-checking for an axis. This instruction has the affect of clearing both the Watch Event Status and Watch Armed Status bits in the axis data structure. Executing this instruction also clears the In Process bit associated with the controlling Motion Arm Watch (MAW) instruction.
```

**ST**

```text
MDW(Axis,MotionControl);
```

| MDW argument | Position | Matching source fields |
| --- | --- | --- |
| Axis | 1 | table-2 row 1 |
| MotionControl | 2 | table-2 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram and Structured Text — operands (table-2)

Language: shared or unspecified; form: instruction; instruction: MDW.

| Operand | Type CompactLogix 5370, Compact GuardLogix 5370, Compact GuardLogix 5380, CompactLogix 5380 | Type ControlLogix 5570, GuardLogix 5570, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Axis | AXIS_CIP_DRIVE | AXIS_CIP_DRIVE AXIS_SERVO AXIS_SERVO_DRIVE AXIS_GENERIC_DRIVE AXIS_GENERIC Tip: AXIS_GENERIC is supported by the ControlLogix 5570 and the GuardLogix 5570 controllers only. | Tag | Name of the axis on which to perform operation. For controllers that support the REF_TO motion data types, the supported axis operand type can be replaced by an equivalent REF_TO type. |
| Motion Control | MOTION_INSTRUCTION | MOTION_INSTRUCTION | Tag | Structure used to access instruction status parameters. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Axis | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### MOTION_INSTRUCTION Structure — members (table-3)

Language: shared or unspecified; form: instruction; instruction: MDW; structure: MOTION_INSTRUCTION.

| Mnemonic | Description |
| --- | --- |
| .EN (Enable) Bit 31 | It is set to true when the rung makes a false-to-true transition and remains set to true until the servo message transaction is completed and the rung goes false. |
| .DN (Done) Bit 29 | It is set to true when the axis watch event checking has been successfully disarmed. |
| .ER (Error) Bit 28 | It is set to true to indicate that the instruction detected an error, such as if you specified an unconfigured axis. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN (Enable) Bit 31 | unknown | unknown | unknown | not stated | — | — |
| .DN (Done) Bit 29 | unknown | unknown | unknown | not stated | — | — |
| .ER (Error) Bit 28 | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Source uncertainties and extraction notices

- **missing-source-type** (table-3, .EN (Enable) Bit 31): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-3, .DN (Done) Bit 29): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-3, .ER (Error) Bit 28): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/motion_motion_event/mdw.html` — SHA-256 `786d2f65018bbfbf13f3f52c8c23a0a890d46d4fceda862532914e8ef7c877fe`
  - Instruction Set → motion_motion_event → Motion Disarm Watch (MDW)
