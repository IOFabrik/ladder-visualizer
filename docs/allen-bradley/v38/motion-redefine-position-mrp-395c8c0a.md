# Motion Redefine Position (MRP)

Logix Designer v38 · instruction

Use the Motion Redefine Position (MRP) instruction to change the command or actual position of an axis.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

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
MRP(Axis,MotionControl,Type,PositionSelect,Position);
```

| MRP argument | Position | Matching source fields |
| --- | --- | --- |
| Axis | 1 | table-2 row 1 |
| MotionControl | 2 | table-2 row 2 |
| Type | 3 | table-2 row 3 |
| PositionSelect | 4 | table-2 row 4 |
| Position | 5 | table-2 row 5 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram and Structured Text — operands (table-2)

Language: shared or unspecified; form: instruction; instruction: MRP.

| Operand | Type Tip: AXIS_CONSUMED is supported by Compact GuardLogix 5580, and CompactLogix 5380 controllers only. | Type Tip: AXIS_GENERIC is supported by the ControlLogix 5570 and the GuardLogix 5570 controllers only. | Format | Description |
| --- | --- | --- | --- | --- |
| Axis | AXIS_CIP_DRIVE AXIS_VIRTUAL | AXIS_CIP_DRIVE AXIS_VIRTUAL AXIS_SERVO AXIS_SERVO_DRIVE | Tag | Name of the axis on which to perform the operation. For controllers that support the REF_TO motion data types, the supported axis operand type can be replaced by an equivalent REF_TO type. |
| Motion Control | MOTION_INSTRUCTION |  | Tag | Structure used to access instruction parameters. |
| Type | BOOLEAN |  | Immediate | The way you want the redefinition operation to work. Select either: 0 = absolute 1 = relative |
| Position Select | BOOLEAN |  | Immediate | Choose what position to perform the redefinition operation on. Select either: 0 = actual position 1 = command position |
| Position | REAL |  | Immediate or Tag | The value to use to change the axis position to or offset to current position. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Axis | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |
| Type | unknown | unknown | unknown | not stated | — | — |
| Position Select | unknown | unknown | unknown | not stated | — | — |
| Position | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### MOTION_INSTRUCTION Structure — members (table-4)

Language: shared or unspecified; form: instruction; instruction: MRP; structure: MOTION_INSTRUCTION.

| Mnemonic | Description |
| --- | --- |
| .EN (Enable) Bit 31 | It is set when the rung makes a false-to-true transition and remains set until the servo message transaction is completed and the rung goes false. |
| .DN (Done) Bit 29 | It is set when the axis' position action has been successfully redefined. |
| .ER (Error) Bit 28 | It is set to indicate that the instruction detected an error, such as if you specified an unconfigured axis. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN (Enable) Bit 31 | unknown | unknown | unknown | not stated | — | — |
| .DN (Done) Bit 29 | unknown | unknown | unknown | not stated | — | — |
| .ER (Error) Bit 28 | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.
- Shared / instruction: For the operands that require you to select from available options, enter your selection as:

## Source uncertainties and extraction notices

- **missing-source-type** (table-4, .EN (Enable) Bit 31): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .DN (Done) Bit 29): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-4, .ER (Error) Bit 28): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/motion-move-instructions/motion-redefine-position--mrp-.html` — SHA-256 `081fe7310a3e55f254065e0390641076541ec3307fd98ea3485972d4c700190e`
  - Instruction Set → motion-move-instructions → Motion Redefine Position (MRP)
