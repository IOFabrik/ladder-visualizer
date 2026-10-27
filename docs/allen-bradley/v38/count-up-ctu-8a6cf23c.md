# Count Up (CTU)

Logix Designer v38 · instruction

The CTU instruction counts upward each time the rung-condition-in transitions from false to true.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 | table-2 |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: CTU.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Counter | COUNTER | tag | Counter structure |
| Preset | DINT | immediate | Value of Counter.PRE. |
| Accum | DINT | immediate | Value of Counter.ACC. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Counter | unknown | unknown | unknown | not stated | — | — |
| Preset | unknown | unknown | unknown | not stated | — | — |
| Accum | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### COUNTER Structure — members (table-2)

Language: RLL; form: instruction; instruction: CTU; structure: COUNTER.

| Mnemonic | Data Type | Description |
| --- | --- | --- |
| .CU | BOOL | The count up enable contains rung-condition-in when the instruction was last executed. |
| .DN | BOOL | The done bit when set indicates the counting operation is complete. |
| .OV | BOOL | The overflow bit when set indicates the counter incremented past the upper limit of 2,147,483,647. |
| .UN | BOOL | The underflow when set indicates the counter decremented past the lower limit of -2,147,483,648. |
| .PRE | DINT | The preset value specifies the value which the accumulated value must reach before the instruction indicates it is done. |
| .ACC | DINT | The accumulated value specifies the number of transitions the instruction has counted. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .CU | unknown | unknown | unknown | not stated | — | — |
| .DN | unknown | unknown | unknown | not stated | — | — |
| .OV | unknown | unknown | unknown | not stated | — | — |
| .UN | unknown | unknown | unknown | not stated | — | — |
| .PRE | unknown | unknown | unknown | not stated | — | — |
| .ACC | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- RLL / instruction: Length (corresponding to .LEN in the control tag) is a pseudo-operand. For details, see Pseudo-operand initialization.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/timer-counter/count-up--ctu-.html` — SHA-256 `347685c8b775e422daea420fafe82960b96d4106170cb0638790d6630504d86d`
  - Instruction Set → timer-counter → Count Up (CTU)
