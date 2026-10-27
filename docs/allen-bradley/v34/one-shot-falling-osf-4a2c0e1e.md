# One Shot Falling (OSF)

Logix Designer v34 · instruction

The OSF instruction sets the output bit for one scan when rung-condition-in transitions from true to false.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: OSF.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Storage Bit | BOOL | tag | Stores the rung-condition-in from when the instruction was last executed. There are various operand addressing modes possible for the storage bit, see Bit Addressing for examples. |
| Output Bit | BOOL | tag | Bit to be modified. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Storage Bit | unknown | unknown | unknown | not stated | — | — |
| Output Bit | unknown | unknown | unknown | not stated | — | — |

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14583.htm` — SHA-256 `00989bbb97c3d1d783ba47768b2a518907455f4dcc523fa6d9528345a9bad048`
  - Instruction Set → Bit Instructions → One Shot Falling (OSF)
