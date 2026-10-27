# Retentive Timer On with Reset (RTOR)

Logix Designer v34 · instruction

The RTOR instruction is a retentive timer that accumulates time when TimerEnable is set.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available in ladder diagram. |
| FBD | documented | Function Block |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction |  |  |
| FBD | unspecified | table-2 | table-3, table-4 |
| ST | instruction |  |  |

## Source syntax

**ST**

```text
RTOR(RTOR_tag)
```

| RTOR argument | Position | Matching source fields |
| --- | --- | --- |
| RTOR_tag | 1 | table-2 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Function Block — operands (table-2)

Language: FBD; form: unspecified; instruction: RTOR.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| RTOR tag | FBD_TIMER | Structure | RTOR structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| RTOR tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### FBD_TIMER Structure — members (table-3)

Language: FBD; form: unspecified; instruction: RTOR; structure: FBD_TIMER.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | If cleared, the instruction does not execute and outputs are not updated. If set, the instruction executes. Default is set. |
| TimerEnable | BOOL | If set, this enables the timer to run and accumulate time. Default is cleared. |
| PRE | DINT | Timer preset value. This is the value in 1 msec units that ACC must reach before timing is finished. If invalid, the instruction sets the appropriate bit in Status and the timer does not execute. Valid = 0 to maximum positive integer |
| Reset | BOOL | Request to reset the timer. When set, the timer resets. When the Reset input parameter is set, the instruction clears EN, TT and DN and sets ACC = 0. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| TimerEnable | input | read | source-label | not stated | Default is cleared. | — |
| PRE | input | read | source-label | not stated | — | Valid = 0 to maximum positive integer |
| Reset | input | read | source-label | not stated | — | — |

<a id="table-4"></a>

### FBD_TIMER Structure — members (table-4)

Language: FBD; form: unspecified; instruction: RTOR; structure: FBD_TIMER.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | The instruction produced a valid result. |
| ACC | DINT | Accumulated time in milliseconds. This value is retained even while the TimerEnable input is cleared. |
| EN | BOOL | Timer enabled output. Indicates the timer instruction is enabled. |
| TT | BOOL | Timer timing output. When set, a timing operation is in progress. |
| DN | BOOL | Timing done output. Indicates when accumulated time is greater than or equal to preset. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| PresetInv (Status.1) | BOOL | The preset value is invalid. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| ACC | output | write | source-label | not stated | — | — |
| EN | output | write | source-label | not stated | — | — |
| TT | output | write | source-label | not stated | — | — |
| DN | output | write | source-label | not stated | — | — |
| Status | output | write | source-label | not stated | — | — |
| InstructFault (Status.0) | output | write | source-label | not stated | — | — |
| PresetInv (Status.1) | output | write | source-label | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Retentive Timer On (RTO)](retentive-timer-on-rto-e37edc76.md)
- [Reset (RES)](reset-res-fc80d195.md)
- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14746.htm` — SHA-256 `b8e12f77cfa4e061121187b945eb3ffe4744854b2214f2ed64baf8f9ae957722`
  - Instruction Set → Timer and Counter Instructions → Retentive Timer On with Reset (RTOR)
- `19499.htm` — SHA-256 `90a007365c352467bce51363baae71bd09f1e96731836ab9105756064baa5d38`
  - Instruction Set → Timer and Counter Instructions → Retentive Timer On with Reset (RTOR)
