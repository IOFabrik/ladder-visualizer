# Motion Group Shutdown (MGSD)

Logix Designer v38 · instruction

Use the Motion Group Shutdown (MGSD) instruction to force all axes in the designated group into a Shutdown state.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 | table-3 |
| FBD | unspecified |  |  |
| ST | instruction | table-2 | table-3 |

## Source syntax

**ST**

```text
MGSD(Group,MotionControl);
```

| MGSD argument | Position | Matching source fields |
| --- | --- | --- |
| Group | 1 | table-1 row 1; table-2 row 1 |
| MotionControl | 2 | table-1 row 2; table-2 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: MGSD.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Group | MOTION_GROUP | Tag | Name of the group of axes to perform operation on |
| Motion Control | MOTION_INSTRUCTION | Tag | Structure used to access instruction status parameters. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Group | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Structured Text — operands (table-2)

Language: ST; form: instruction; instruction: MGSD.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Group | MOTION_GROUP | Tag | Name of the group of axes to perform operation on |
| Motion Control | MOTION_INSTRUCTION | Tag | Structure used to access instruction status parameters. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Group | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### MOTION_INSTRUCTION Structure — members (table-3)

Language: ST; form: instruction; instruction: MGSD; structure: MOTION_INSTRUCTION.

| Mnemonic | Description |
| --- | --- |
| .EN (Enable) Bit 31 | The enable bit indicates when the instruction is enabled. It remains set until servo messaging completes and Rung-condition-in goes false. |
| .DN (Done) Bit 29 | The done bit indicates when the instruction sets the group of axes to the shutdown operating state. |
| .ER (Error) Bit 28 | The error bit indicates when the instruction detects an error, such as if messaging to the servo module failed. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN (Enable) Bit 31 | unknown | unknown | unknown | not stated | — | — |
| .DN (Done) Bit 29 | unknown | unknown | unknown | not stated | — | — |
| .ER (Error) Bit 28 | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Source uncertainties and extraction notices

- **missing-source-type** (table-3, .EN (Enable) Bit 31): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-3, .DN (Done) Bit 29): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-3, .ER (Error) Bit 28): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/motion_motion_group/mgsd.html` — SHA-256 `4f0132fb1a83f2a626242922b62a466dbf594b03570355df41a3eae30ceccd02`
  - Instruction Set → motion_motion_group → Motion Group Shutdown (MGSD)
