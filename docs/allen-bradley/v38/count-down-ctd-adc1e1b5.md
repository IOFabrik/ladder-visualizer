# Count Down (CTD)

Logix Designer v38 · instruction

The CTD instruction counts downward each time the rung-condition-in transitions from false to true.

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

Language: RLL; form: instruction; instruction: CTD.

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

Language: RLL; form: instruction; instruction: CTD; structure: COUNTER.

| Mnemonic | Data Type | Description |
| --- | --- | --- |
| .CD | BOOL | The countdown enable bit contains rung-condition-in when the instruction was last executed. |
| .DN | BOOL | The done bit when clear indicates the counting operation is complete. |
| .OV | BOOL | The overflow bit when set indicates the counter incremented past the upper limit of 2,147,483,647. |
| .UN | BOOL | The underflow when set indicates the counter decremented past the lower limit of -2,147,483,648. |
| .PRE | DINT | The preset value specifies the value which the accumulated value must reach before the instruction indicates it is done. |
| .ACC | DINT | The accumulated value specifies the number of transitions the instruction has counted. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .CD | unknown | unknown | unknown | not stated | — | — |
| .DN | unknown | unknown | unknown | not stated | — | — |
| .OV | unknown | unknown | unknown | not stated | — | — |
| .UN | unknown | unknown | unknown | not stated | — | — |
| .PRE | unknown | unknown | unknown | not stated | — | — |
| .ACC | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Except when specified, structure operands are shared by multiple instructions.
- RLL / instruction: Preset and Accum (corresponding to .PRE and .ACC in the counter tag) are pseudo-operands. For details, see Pseudo-operand initialization.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/timer-counter/count-down--ctd-.html` — SHA-256 `4d3e5163022a044e6d08aac15cb4d6d1f58ec117c5d51a5b7cb4d9224a08c963`
  - Instruction Set → timer-counter → Count Down (CTD)
