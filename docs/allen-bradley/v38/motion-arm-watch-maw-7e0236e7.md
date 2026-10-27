# Motion Arm Watch (MAW)

Logix Designer v38 · instruction

Use the Motion Arm Watch (MAW) instruction to arm motion module watch position event checking for the specified axis.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers. Controller differences are noted where applicable.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram; Ladder Diagram and Structured Text |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text; Ladder Diagram and Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 | table-4 |
| FBD | unspecified |  |  |
| ST | instruction | table-2 | table-4 |

## Source syntax

**ST**

```text
MAW(Axis,MotionControl, TriggerCondition,Position);
```

| MAW argument | Position | Matching source fields |
| --- | --- | --- |
| Axis | 1 | table-2 row 1 |
| MotionControl | 2 | table-2 row 2 |
| TriggerCondition | 3 | table-2 row 3 |
| Position | 4 | table-2 row 4 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram and Structured Text — operands (table-2)

Language: shared or unspecified; form: instruction; instruction: MAW.

| Operand | Type CompactLogix 5370, Compact GuardLogix 5370, Compact GuardLogix 5380, CompactLogix 5380 | Type ControlLogix 5570, GuardLogix 5570, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Axis | AXIS_CIP_DRIVE | AXIS_CIP_DRIVE AXIS_SERVO AXIS_SERVO_DRIVE AXIS_GENERIC_DRIVE AXIS_GENERIC Tip: AXIS_GENERIC is supported by the ControlLogix 5570 and the GuardLogix 5570 controllers only. | Tag | Name of the axis on which to perform operation. For controllers that support the REF_TO motion data types, the supported axis operand type can be replaced by an equivalent REF_TO type. |
| Motion Control | MOTION_INSTRUCTION | MOTION_INSTRUCTION | Tag | Structure used to access instruction status parameters. |
| Trigger Condition | BOOLEAN | BOOLEAN | Immediate | Select the watch-event trigger condition: 0 = forward – the servo module looks for the actual position to change from less than the watch position to greater than the watch position. 1 = reverse – the servo module looks for the actual position to change from greater than the watch position to less than the watch position. |
| Position | REAL | REAL | Immediate or Tag | The new value for the watch position. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Axis | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |
| Trigger Condition | unknown | unknown | unknown | not stated | — | — |
| Position | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### MOTION_INSTRUCTION Structure — members (table-4)

Language: shared or unspecified; form: instruction; instruction: MAW; structure: MOTION_INSTRUCTION.

| Mnemonic | Description |
| --- | --- |
| .EN (Enable) Bit 31 | It is set to true when the rung makes a false-to-true transition and remains set to true until the servo message transaction is completed and the rung goes false. |
| .DN (Done) Bit 29 | It is set to true when the axis watch event checking has been successfully armed. |
| .ER (Error) Bit 28 | It is set to true to indicate that the instruction detected an error, such as if you specified an unconfigured axis. |
| .IP (In Process) Bit 26 | It is set to true on positive rung transition and cleared to false after the watch event has occurred, or has been superseded by another Motion Arm Watch, or terminated by a Motion Disarm Watch command. |
| .PC (Process Complete) Bit 27 | It is set to true when a watch event occurs. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN (Enable) Bit 31 | unknown | unknown | unknown | not stated | — | — |
| .DN (Done) Bit 29 | unknown | unknown | unknown | not stated | — | — |
| .ER (Error) Bit 28 | unknown | unknown | unknown | not stated | — | — |
| .IP (In Process) Bit 26 | unknown | unknown | unknown | not stated | — | — |
| .PC (Process Complete) Bit 27 | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.
- Shared / instruction: For the operands that require you to select from available options, enter your selection as:

## Source uncertainties and extraction notices

- **missing-source-type** (table-4, .EN (Enable) Bit 31): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .DN (Done) Bit 29): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .ER (Error) Bit 28): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .IP (In Process) Bit 26): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .PC (Process Complete) Bit 27): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/motion_motion_event/maw.html` — SHA-256 `44a250c043d9164d870eae64e7b1c2e99c886df1e61082f736267c51880c1e12`
  - Instruction Set → motion_motion_event → Motion Arm Watch (MAW)
