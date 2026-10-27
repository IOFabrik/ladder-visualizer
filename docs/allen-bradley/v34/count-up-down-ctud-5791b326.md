# Count Up/Down (CTUD)

Logix Designer v34 · instruction

The CTUD instruction counts up by one when CUEnable transitions from clear to set.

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
CTUD(CTUD_tag)
```

| CTUD argument | Position | Matching source fields |
| --- | --- | --- |
| CTUD_tag | 1 | table-2 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Function Block — operands (table-2)

Language: FBD; form: unspecified; instruction: CTUD.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| CTUD tag | FBD_COUNTER | Structure | CTUD structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| CTUD tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### FBD_COUNTER Structure — members (table-3)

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

<a id="table-4"></a>

### FBD_COUNTER Structure — members (table-4)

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

- [Count Up (CTU)](count-up-ctu-2dd9bd67.md)
- [Count Down (CTD)](count-down-ctd-36306769.md)
- [Reset (RES)](reset-res-fc80d195.md)
- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14729.htm` — SHA-256 `daa365b18748f4199466b9abd3d0398938eb5f13eba9703ca8edf6b7446a2872`
  - Instruction Set → Timer and Counter Instructions → Count Up/Down (CTUD)
- `19259.htm` — SHA-256 `01db4effa8177e920f831d54670004b0624d549f2bba79646a0c79438b5615a4`
  - Instruction Set → Timer and Counter Instructions → Count Up/Down (CTUD)
