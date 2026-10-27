# Motion Apply Axis Tuning (MAAT)

Logix Designer v34 · instruction

The Motion Apply Axis Tuning (MAAT) instruction is used to compute a complete set of servo gains and dynamic limits based on the results of a previously run Motion Run Axis Tuning (MRAT) instruction and update the motion module with these new gain parameters.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, and ControlLogix 5580 controllers.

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
MAAT(Axis,MotionControl);
```

| MAAT argument | Position | Matching source fields |
| --- | --- | --- |
| Axis | 1 | table-1 row 1 |
| MotionControl | 2 | table-1 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram and Structured Text — operands (table-1)

Language: shared or unspecified; form: instruction; instruction: MAAT.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Axis | AXIS_SERV0 AXIS_SERV0_DRIVE | Tag | Name of the axis to perform operation on |
| Motion Control | MOTION_INSTRUCTION | Tag | Structure used to access instruction status parameters. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Axis | unknown | unknown | unknown | not stated | — | — |
| Motion Control | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### MOTION_INSTRUCTION Structure — members (table-2)

Language: shared or unspecified; form: instruction; instruction: MAAT; structure: MOTION_INSTRUCTION.

| Mnemonic | Description |
| --- | --- |
| .EN (Enable) Bit 31 | The enable bit indicates when the instruction is enabled. It remains set until servo messaging completes and the Rung-condition-in goes false. |
| .DN (Done) Bit 29 | The done bit indicates when the instruction completes an apply axis-tuning process. |
| .ER (Error) Bit 28 | The error bit indicates when the instruction detects an error, such as if the axis is not configured. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN (Enable) Bit 31 | unknown | unknown | unknown | not stated | — | — |
| .DN (Done) Bit 29 | unknown | unknown | unknown | not stated | — | — |
| .ER (Error) Bit 28 | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction. See Data Conversions.
- Shared / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Source uncertainties and extraction notices

- **missing-source-type** (table-2, .EN (Enable) Bit 31): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-2, .DN (Done) Bit 29): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-2, .ER (Error) Bit 28): The source has no separate data-type value for this field; consult its description and format.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14969.htm` — SHA-256 `404e0dbd86f87bb8bd12755d8192a812a9691f58dc5e4000df568a4c577bbff8`
  - Instruction Set → Motion Configuration Instructions → Motion Apply Axis Tuning (MAAT)
- `19611.htm` — SHA-256 `663962fddca3a686504d706cba08b7ff6829a5117a85092f8899a95d1f6de916`
  - Instruction Set → Motion Configuration Instructions → Motion Apply Axis Tuning (MAAT)
