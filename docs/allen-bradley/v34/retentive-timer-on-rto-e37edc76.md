# Retentive Timer On (RTO)

Logix Designer v34 · instruction

The RTO instruction is a retentive timer that accumulates time when the instruction is enabled.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 | table-3 |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: RTO.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Timer | TIMER | tag | Timer structure |
| Preset | DINT | immediate | Value of Timer.PRE. |
| Accum | DINT | immediate | Value of Timer.ACC. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Timer | unknown | unknown | unknown | not stated | — | — |
| Preset | unknown | unknown | unknown | not stated | — | — |
| Accum | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### TIMER Structure — members (table-3)

Language: RLL; form: instruction; instruction: RTO; structure: TIMER.

| Mnemonic | Data Type | Description |
| --- | --- | --- |
| .EN | BOOL | The enable bit contains rung-condition-in when the instruction was last executed. |
| .TT | BOOL | The timing bit when set indicates the timing operation is in process. |
| .DN | BOOL | The done bit when set indicates the timing operation is complete (or paused). |
| .PRE | DINT | The preset value specifies the value (1 millisecond units) which the accumulated value must reach before the instruction indicates it is done. |
| .ACC | DINT | The accumulated value specifies the number of milliseconds that have elapsed since the RTO instruction was enabled. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN | unknown | unknown | unknown | not stated | — | — |
| .TT | unknown | unknown | unknown | not stated | — | — |
| .DN | unknown | unknown | unknown | not stated | — | — |
| .PRE | unknown | unknown | unknown | not stated | — | — |
| .ACC | unknown | unknown | unknown | not stated | — | — |

## Related reference topics

- [Reset (RES)](reset-res-fc80d195.md)
- [Timer Off Delay (TOF)](timer-off-delay-tof-e455c747.md)
- [Timer On Delay (TON)](timer-on-delay-ton-03b6c665.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14747.htm` — SHA-256 `503161583c0cfcf638392feeffa32e433e98fcc130c65ad2ad7afb29fdf6fd20`
  - Instruction Set → Timer and Counter Instructions → Retentive Timer On (RTO)
