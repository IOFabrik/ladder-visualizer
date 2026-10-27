# Timer Off Delay with Reset (TOFR)

Logix Designer v38 · instruction

The TOFR instruction is a non-retentive timer that accumulates time when TimerEnable is cleared.


## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available in ladder diagram. |
| FBD | documented | Function Block |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction |  |  |
| FBD | unspecified | table-3 | table-4, table-5 |
| ST | instruction |  |  |

## Source syntax

**ST**

```text
TOFR(TOFR_tag)
```

| TOFR argument | Position | Matching source fields |
| --- | --- | --- |
| TOFR_tag | 1 | table-3 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-3"></a>

### Function Block — operands (table-3)

Language: FBD; form: unspecified; instruction: TOFR.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| TOFR tag | FBD_TIMER | Structure | TOFR structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| TOFR tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### FBD_TIMER Structure — members (table-4)

Language: FBD; form: unspecified; instruction: TOFR; structure: FBD_TIMER.

| Input Parameters | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | If cleared, the instruction does not execute and outputs are not updated. If set, the instruction executes. Default is set. |
| TimerEnable | BOOL | If cleared, this enables the timer to run and accumulate time. Default is cleared. |
| PRE | DINT | Timer preset value. This is the value in 1 msec units that ACC must reach before timing is finished. If invalid, the instruction sets the appropriate bit in Status and the timer does not execute. Valid = 0 to maximum positive integer |
| Reset | BOOL | Request to reset the timer. When set, the timer resets. Default is cleared. When the Reset input parameter is set, the instruction clears EN, TT and DN and sets ACC = PRE. Note that this is different than using a RES instruction on a TOF instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| TimerEnable | input | read | source-label | not stated | Default is cleared. | — |
| PRE | input | read | source-label | not stated | — | Valid = 0 to maximum positive integer |
| Reset | input | read | source-label | not stated | Default is cleared. | — |

<a id="table-5"></a>

### FBD_TIMER Structure — members (table-5)

Language: FBD; form: unspecified; instruction: TOFR; structure: FBD_TIMER.

| Output Parameters | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | The instruction produced a valid result. |
| ACC | BOOL | Accumulated time in milliseconds. |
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

## Source uncertainties and extraction notices

- **source-type-inconsistency** (table-5, ACC): Source declares BOOL while describing accumulated time in milliseconds. Preserved without correction.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/timer-counter/timer-off-delay-with-reset--tofr-.html` — SHA-256 `dc9bf9b461810afbfea92a33b84434834c52e84bd98f10bd0692c13b3344f3cb`
  - Instruction Set → timer-counter → Timer Off Delay with Reset (TOFR)
