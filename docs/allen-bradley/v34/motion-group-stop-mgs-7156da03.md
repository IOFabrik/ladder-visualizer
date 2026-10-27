# Motion Group Stop (MGS)

Logix Designer v34 · instruction

The Motion Group Stop (MGS) instruction initiates a stop of all motion in progress on all axes in the specified group by a method configured individually for each axis or as a group via the Stop Mode of the MGS instruction.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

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
MGS(Group,MotionControl, StopMode);
```

| MGS argument | Position | Matching source fields |
| --- | --- | --- |
| Group | 1 | table-1 row 1 |
| MotionControl | 2 | table-1 row 2 |
| StopMode | 3 | table-1 row 3 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram and Structured Text — operands (table-1)

Language: shared or unspecified; form: instruction; instruction: MGS.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Group | MOTION_GROUP | Tag | Name of the group of axes to perform operation on |
| Motion Control | MOTION_INSTRUCTION | Tag | Structure used to access instruction status parameters. |
| Stop Mode | UDINT | Immediate | Controls how the axes in the group are stopped. Select one of the following methods: 0 = Programmed - each axis is stopped according to how the individual axis has been configured. 1 = Fast Stop - each axis in the group is decelerated at the Maximum Deceleration rate and the stopped axis is left in the Servo Active state. 2 = Fast Disable - each axis in the group is decelerated at the Maximum Deceleration rate and the stopped axis is placed in the Axis Ready state. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Group | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |
| Stop Mode | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### MOTION_INSTRUCTION Structure — members (table-3)

Language: shared or unspecified; form: instruction; instruction: MGS; structure: MOTION_INSTRUCTION.

| Mnemonic | Description |
| --- | --- |
| .DN (Done) Bit 29 | It is set when the group Programmed Stop has been successfully initiated for all axes in the group. |
| .ER (Error) Bit 28 | It is set to indicate that the instruction detected an error, such as if you specified an unconfigured group. |
| .IP (In Process) Bit 26 | It is set on positive rung transition and cleared after the Motion Group Stop is complete. |
| .PC (Process Complete) Bit 27 | It is set after all the axes in group have been successfully brought to a stop according to each axis’ Programmed Stop Mode configuration. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .DN (Done) Bit 29 | unknown | unknown | unknown | not stated | — | — |
| .ER (Error) Bit 28 | unknown | unknown | unknown | not stated | — | — |
| .IP (In Process) Bit 26 | unknown | unknown | unknown | not stated | — | — |
| .PC (Process Complete) Bit 27 | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.
- Shared / instruction: For the operands that require you to select from available options, enter your selection as:

## Source uncertainties and extraction notices

- **missing-source-type** (table-3, .DN (Done) Bit 29): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-3, .ER (Error) Bit 28): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-3, .IP (In Process) Bit 26): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-3, .PC (Process Complete) Bit 27): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Motion Drive Start (MDS)](motion-drive-start-mds-2db19472.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `15044.htm` — SHA-256 `6b12470d0f22e75c841a1d5c11eca67c6dcab4435adda2540083302667bdcc44`
  - Instruction Set → Motion Group Instructions → Motion Group Stop (MGS)
- `19724.htm` — SHA-256 `4552b4cbd60fe5b76f3becdbdc5d1d7d9ed5503e5e9bade033d683a3452b4db0`
  - Instruction Set → Motion Group Instructions → Motion Group Stop (MGS)
