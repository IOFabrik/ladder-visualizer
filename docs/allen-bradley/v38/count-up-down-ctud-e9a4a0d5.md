# Count Up/Down (CTUD)

Logix Designer v38 · instruction

The CTUD instruction counts up by one when CUEnable transitions from clear to set.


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
CTUD(CTUD_tag)
```

| CTUD argument | Position | Matching source fields |
| --- | --- | --- |
| CTUD_tag | 1 | table-3 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-3"></a>

### Function Block — operands (table-3)

Language: FBD; form: unspecified; instruction: CTUD.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| CTUD tag | FBD_COUNTER | Structure | CTUD structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| CTUD tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### FBD_COUNTER Structure — members (table-4)

Language: FBD; form: unspecified; instruction: CTUD; structure: FBD_COUNTER.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | If cleared, the instruction does not execute and outputs are not updated. If set, the instruction executes. Default is set. |
| CUEnable | BOOL | Enable up count. When input toggles from clear to set, accumulator counts up by one. Default is cleared |
| CDEnable | BOOL | Enable down count. When input toggles from clear to set, accumulator counts down by one. Default is cleared |
| PRE | DINT | Counter preset value. This is the value the accumulated value must reach before DN is set. Valid = any integer Default is 0 |
| Reset | BOOL | Request to reset the timer. When set, the counter resets. Default is cleared |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| CUEnable | input | read | source-label | not stated | Default is cleared | — |
| CDEnable | input | read | source-label | not stated | Default is cleared | — |
| PRE | input | read | source-label | not stated | Default is 0 | Valid = any integer Default is 0 |
| Reset | input | read | source-label | not stated | Default is cleared | — |

<a id="table-5"></a>

### FBD_COUNTER Structure — members (table-5)

Language: FBD; form: unspecified; instruction: CTUD; structure: FBD_COUNTER.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | The instruction produced a valid result. |
| ACC | DINT | Accumulated value. |
| CU | BOOL | Count up enabled. |
| CD | BOOL | Count down enabled. |
| DN | BOOL | Counting done. Set when accumulated value is greater than or equal to preset. |
| OV | BOOL | Counter overflow. Indicates the counter exceeded the upper limit of 2,147,483,647. The counter then rolls over to -2,147,483,648 and begins counting down again. |
| UN | BOOL | Counter underflow. Indicates the counter exceeded the lower limit of -2,147,483,648. The counter then rolls over to 2,147,483,647 and begins counting down again. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| ACC | output | write | source-label | not stated | — | — |
| CU | output | write | source-label | not stated | — | — |
| CD | output | write | source-label | not stated | — | — |
| DN | output | write | source-label | not stated | — | — |
| OV | output | write | source-label | not stated | — | — |
| UN | output | write | source-label | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/timer-counter/count-up-down--ctud-.html` — SHA-256 `078bd8732f313b101ebec2c03e650afc4b1fe9e6b341ba1cbc26b48781d9a319`
  - Instruction Set → timer-counter → Count Up/Down (CTUD)
