# Motion Calculate Slave Values (MCSV)

Logix Designer v38 · instruction

Use the Motion Calculate Slave Values (MCSV) instruction to calculate the slave value, the slope value, and the derivative of the slope for a given cam profile and a master value.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram; Ladder Diagram and Structured Text |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text; Ladder Diagram and Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified |  |  |
| ST | instruction | table-1 | table-2 |

## Source syntax

**ST**

```text
MCSV(MotionControl,CamProfile,MasterValue,SlaveValue,SlopeValue,SlopeDerivative)
```

| MCSV argument | Position | Matching source fields |
| --- | --- | --- |
| MotionControl | 1 | table-1 row 1 |
| CamProfile | 2 | table-1 row 2 |
| MasterValue | 3 | table-1 row 3 |
| SlaveValue | 4 | table-1 row 4 |
| SlopeValue | 5 | table-1 row 5 |
| SlopeDerivative | 6 | table-1 row 6 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram and Structured Text — operands (table-1)

Language: shared or unspecified; form: instruction; instruction: MCSV.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Motion Control | MOTION_INSTRUCTION | Tag | Structure used to access block status parameters. |
| Cam Profile | CAM_PROFILE, CAM_PROFILE_EXTENDED Note: CAM_PROFILE_EXTENDED is supported by Compact GuardLogix 5580, and CompactLogix 5380 controllers only. | Array Tag | An array of elements with the array index set to 0. It defines the cam profile used in calculating the slave values. Use the CAM_PROFILE_EXTENDED type for this operand to enable access to double-precision (64-bit LREAL) cam data members. |
| Master Value | SINT, INT, DINT, or REAL | Immediate or Tag | The exact value along the master axis of the cam profile that is used in calculating the slave values. |
| Slave Value | REAL | Tag | The value along the slave axis of the cam profile with the master at the specified master value. |
| Slope Value | REAL | Tag | The first derivative of the value along the slave axis of the cam profile with the master at the specified master value. |
| Slope Derivative | REAL | Tag | The second derivative of the value along the slave axis of the cam profile with the master at the specified master value. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Motion Control | unknown | unknown | unknown | not stated | — | — |
| Cam Profile | unknown | unknown | unknown | not stated | — | — |
| Master Value | unknown | unknown | unknown | not stated | — | — |
| Slave Value | unknown | unknown | unknown | not stated | — | — |
| Slope Value | unknown | unknown | unknown | not stated | — | — |
| Slope Derivative | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Motion Control — members (table-2)

Language: shared or unspecified; form: instruction; instruction: MCSV.

| Mnemonic | Description |
| --- | --- |
| .EN (Enable) Bit 31 | The Enable Bit sets when the rung transitions from false to true. It resets when the rung goes from true to false. |
| .DN (Done) Bit 29 | The Done Bit sets when the slave values have been calculated successfully. It resets when the rung transitions from false to true. |
| .ER (Error) Bit 28 | The Error Bit sets when the slave values have not been calculated successfully. It resets when the rung transitions from false to true. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN (Enable) Bit 31 | unknown | unknown | unknown | not stated | — | — |
| .DN (Done) Bit 29 | unknown | unknown | unknown | not stated | — | — |
| .ER (Error) Bit 28 | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction. See Data Conversions.
- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Source uncertainties and extraction notices

- **missing-source-type** (table-2, .EN (Enable) Bit 31): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-2, .DN (Done) Bit 29): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-2, .ER (Error) Bit 28): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/motion-move-instructions/motion-calculate-slave-values--mcsv-.html` — SHA-256 `0b76f5d895d6a638cf09b8aaa83660e48ade5e7010fa4698109bf96ed73f3645`
  - Instruction Set → motion-move-instructions → Motion Calculate Slave Values (MCSV)
