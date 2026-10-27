# Timer On Delay (TON)

Logix Designer v38 · instruction

The TON instruction is a non-retentive timer that accumulates time when the instruction is enabled.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1, table-2 | table-3, table-4 |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: TON.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Timer | TIMER | tag | Timer structure |
| Preset | DINT | immediate | Value of Timer.PRE |
| Accum | DINT | immediate | Value of Timer.ACC |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Timer | unknown | unknown | unknown | not stated | — | — |
| Preset | unknown | unknown | unknown | not stated | — | — |
| Accum | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: TON.

| Operand | CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers Data Type | Format | Description |
| --- | --- | --- | --- |
| Timer | TIMER_T | tag | Timer_t structure |
| Accum | TIME | immediate | Value of Timer.ACC |
| Preset | TIME | immediate | Value of Timer.PRE |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Timer | unknown | unknown | unknown | not stated | — | — |
| Accum | unknown | unknown | unknown | not stated | — | — |
| Preset | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### TIMER Structure — members (table-3)

Language: RLL; form: instruction; instruction: TON; structure: TIMER.

| Mnemonic | Data Type | Description |
| --- | --- | --- |
| .EN | BOOL | The enable bit contains rung-condition-in when the instruction was last executed. |
| .TT | BOOL | The timing bit when set indicates the timing operation is in process. |
| .DN | BOOL | The done bit when set indicates the timing operation is complete (or paused). |
| .PRE | DINT | The preset value specifies the value (1 millisecond units) which the accumulated value must reach before the instruction indicates it is done. |
| .ACC | DINT | The accumulated value specifies the number of milliseconds that have elapsed since the TON instruction was enabled. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN | unknown | unknown | unknown | not stated | — | — |
| .TT | unknown | unknown | unknown | not stated | — | — |
| .DN | unknown | unknown | unknown | not stated | — | — |
| .PRE | unknown | unknown | unknown | not stated | — | — |
| .ACC | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### TIMER_T Structure — members (table-4)

Language: RLL; form: instruction; instruction: TON; structure: TIMER_T.

| Mnemonic | Data Type | Description |
| --- | --- | --- |
| .EN | BOOL | The enable bit contains rung-condition-in when the instruction was last executed. |
| .TT | BOOL | The timing bit when set indicates the timing operation is in process. |
| .DN | BOOL | The done bit when set indicates the timing operation is complete (or paused). |
| .ACC | TIME | The accumulated value specifies the elapsed time with microsecond fidelity since the instruction was enabled. |
| .PRE | TIME | The preset value specifies with microsecond fidelity the accumulated value that must be reached before the instruction indicates it is done. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN | unknown | unknown | unknown | not stated | — | — |
| .TT | unknown | unknown | unknown | not stated | — | — |
| .DN | unknown | unknown | unknown | not stated | — | — |
| .ACC | unknown | unknown | unknown | not stated | — | — |
| .PRE | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Except when specified, structure operands are shared by multiple instructions.
- RLL / instruction: Preset and Accum (corresponding to .PRE and .ACC in the timer tag) are pseudo-operands. For details, see Pseudo-operand initialization.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/timer-counter/timer-on-delay--ton-.html` — SHA-256 `f7c3b3c4bee1e321639017acad31691a6c8ea894d0305546360888d1430aacf9`
  - Instruction Set → timer-counter → Timer On Delay (TON)
