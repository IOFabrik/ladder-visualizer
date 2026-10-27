# Motion Drive Start (MDS)

Logix Designer v34 · instruction

Use the Motion Drive Start (MDS) instruction to activate the drive control loops for the specified axis and run the motor at the specified speed.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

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
MDS(Axis,MotionControl,Speed,Unitspersec);
```

| MDS argument | Position | Matching source fields |
| --- | --- | --- |
| Axis | 1 | table-2 row 1 |
| MotionControl | 2 | table-2 row 2 |
| Speed | 3 | table-2 row 3 |
| Unitspersec | 4 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram and Structured Text — operands (table-2)

Language: shared or unspecified; form: instruction; instruction: MDS.

| Operand | Type CompactLogix 5370, Compact GuardLogix 5370, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480 | Type ControlLogix 5570, GuardLogix 5570, ControlLogix 5580, and GuardLogix 5580 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Axis | AXIS_CIP_DRIVE | AXIS_CIP_DRIVE | Tag | Motion Axis of data type AXIS_CIP_DRIVE only. |
| Motion Control | MOTION_INSTRUCTION | MOTION_INSTRUCTION | Tag | Structure used to control execution of the motion instruction. |
| Speed | SINT INT DINT REAL | SINT INT DINT REAL | Immediate or Tag | Defines the initial speed for the DirectVelocityControlStatus Command attribute. |
| Speed Units | SINT INT DINT | SINT INT DINT | Immediate | Which units do you want to use for the speed? 0 = % of Maximum 1 = Units per Sec |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Axis | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |
| Speed | unknown | unknown | unknown | not stated | — | — |
| Speed Units | unknown | unknown | unknown | not stated | — | Maximum 1 = Units per Sec |

<a id="table-3"></a>

### MOTION_INSTRUCTION Structure — members (table-3)

Language: shared or unspecified; form: instruction; instruction: MDS; structure: MOTION_INSTRUCTION.

| Mnemonic | Description |
| --- | --- |
| .EN (Enable) Bit 31 | It is set when the rung makes a false-to-true transition and remains set until the rung makes a true-to-false transition and drive messaging is complete. |
| .DN (Done) Bit 29 | It is set when the drive has been successfully enabled and remains set until the rung makes a false-to-true transition. |
| .ER (Error) Bit 28 | It is set when the instruction encounters an error condition. The error condition can be a direct result of the initial conditions or may result during the instruction’s execution. The bit remains set until the rung makes a false-to-true transition. |
| .IP (In process) Bit 26 | It is set when the instruction has been successfully initiated and remains set until: another MDS instruction supersedes the initial instruction another instruction terminates the initial instruction a drive fault occurs. |
| STATE | Reflects the state of the instruction. 0 = Sending a request to the drive module to turn the drive on 1 = Waiting for the drive enable and servo action status bits to be set |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN (Enable) Bit 31 | unknown | unknown | unknown | not stated | — | — |
| .DN (Done) Bit 29 | unknown | unknown | unknown | not stated | — | — |
| .ER (Error) Bit 28 | unknown | unknown | unknown | not stated | — | — |
| .IP (In process) Bit 26 | unknown | unknown | unknown | not stated | — | — |
| STATE | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Source uncertainties and extraction notices

- **missing-source-type** (table-3, .EN (Enable) Bit 31): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-3, .DN (Done) Bit 29): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-3, .ER (Error) Bit 28): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-3, .IP (In process) Bit 26): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-3, STATE): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14980.htm` — SHA-256 `57fc357c199494158d1a4818bb86d40a18da729aaff758a615c1a6948caacaf3`
  - Instruction Set → Motion State Instructions → Motion Drive Start (MDS)
- `19720.htm` — SHA-256 `6fbbed2164891a9a3dc669da1f494f5a6f28ff8e871be7fffefde37fdaa01de4`
  - Instruction Set → Motion State Instructions → Motion Drive Start (MDS)
