# Motion Calculate Cam Profile (MCCP)

Logix Designer v34 · instruction

The Motion Calculate Cam Profile (MCCP) instruction calculates a cam profile based on an array of cam points.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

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
MCCP(MotionControl,Cam,Length,StartSlope,EndSlope,CamProfile);
```

| MCCP argument | Position | Matching source fields |
| --- | --- | --- |
| MotionControl | 1 | table-1 row 1 |
| Cam | 2 | table-1 row 2 |
| Length | 3 | table-1 row 3; table-2 row 3 |
| StartSlope | 4 | table-1 row 4 |
| EndSlope | 5 | table-1 row 5 |
| CamProfile | 6 | table-1 row 6 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: MCCP.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Motion Control | MOTION_INSTRUCTION | Tag | Structure used to access block status parameters. |
| Cam | CAM, CAM_EXTENDED Tip: CAM_EXTENDED is supported by Compact GuardLogix 5580, CompactLogix 5380, and CompactLogix 5480 controllers only. | Array | Tag name of the cam array used to compute the cam profile. The numerical array index indicates the starting cam element in the array used in the cam profile calculation. Ellipsis launches Cam Profile Editor. Use the CAM_EXTENDED type for this operand to enable access to double-precision (64-bit LREAL) cam data members. If used, the Cam Profile operand must be of type CAM_PROFILE_EXTENDED. |
| Length | UINT | Immediate or Tag | Determines the number of cam elements in the array used in the cam profile calculation. |
| Start Slope | REAL | Immediate or Tag | This is the boundary condition for the initial slope of the profile. It is valid only for a cubic first segment and specifiesa slope through the first point. |
| End Slope | REAL | Immediate or Tag | This is the boundary condition for the ending slope of the profile. It is valid only for a cubic last segment and is used to specifies a slope through the last point. |
| Cam Profile | CAM_PROFILE, CAM_PROFILE_EXTENDED Tip: CAM_PROFILE_EXTENDED is supported by Compact GuardLogix 5580, CompactLogix 5380, and CompactLogix 5480 controllers only. | Array | Tag name of the calculated cam profile (Cam Profile) array used as input to MAPC and MATC instructions. Only the zero array element ([0]) is allowed for the Cam Profile array. Ellipsis launches Cam Profile Editor. Use the CAM_PROFILE_EXTENDED type for this operand to enable access to double-precision (64-bit LREAL) cam data members. If used, the Cam operand must be of type CAM_EXTENDED. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Motion Control | unknown | unknown | unknown | not stated | — | — |
| Cam | unknown | unknown | unknown | not stated | — | — |
| Length | unknown | unknown | unknown | not stated | — | — |
| Start Slope | unknown | unknown | unknown | not stated | — | — |
| End Slope | unknown | unknown | unknown | not stated | — | — |
| Cam Profile | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Structured Text — operands (table-2)

Language: ST; form: instruction; instruction: MCCP.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Source | SINT INT DINT REAL STRING structure | tag | Initial element to copy Important: The Source and Destination operands should be the same data type, or unexpected results may occur. |
| Destination | SINT INT DINT REAL STRING LINT structure | tag | Initial element to be overwritten by the Source Important: The Source and Destination operands should be the same data type, or unexpected results may occur. |
| Length | DINT | immediate tag | Number of Destination elements to copy. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | input | read | derived | not stated | — | — |
| Destination | output | write | derived | not stated | — | — |
| Length | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### MOTION_INSTRUCTION Structure — members (table-3)

Language: ST; form: instruction; instruction: MCCP; structure: MOTION_INSTRUCTION.

| Mnemonic | Description |
| --- | --- |
| .EN (Enable) Bit 31 | The Enable bit is set when the rung transitions from false-to-true and stays set until the done bit is set and the rung goes false. |
| .DN (Done) Bit 29 | The Done bit is set when the calculate cam instruction has been executed and the Cam Profile array calculated. |
| .ER (Error) Bit 28 | The error bit indicates when the instruction detects an error, such as if the cam array is of an illegal length. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN (Enable) Bit 31 | unknown | unknown | unknown | not stated | — | — |
| .DN (Done) Bit 29 | unknown | unknown | unknown | not stated | — | — |
| .ER (Error) Bit 28 | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.
- ST / instruction: The operands are the same as those for the relay ladder MCCP instruction. For the array operands, you do not have to include the array index. If you do not include the index, the instruction starts with the first element in the array ([0]).

## Source uncertainties and extraction notices

- **missing-source-type** (table-3, .EN (Enable) Bit 31): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-3, .DN (Done) Bit 29): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-3, .ER (Error) Bit 28): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `15029.htm` — SHA-256 `8b7022aa67508c57cc7dae66e94a56a15956407e1cc9700371421bbb8bb32780`
  - Instruction Set → Motion Move Instructions → Motion Calculate Cam Profile (MCCP)
- `19710.htm` — SHA-256 `e935e10440e1f53a21cd758e1c3f79832933fd0462fc4c8b162bc5ddbac9bd0c`
  - Instruction Set → Motion Move Instructions → Motion Calculate Cam Profile (MCCP)
