# Timer On Delay with Reset (TONR)

Logix Designer v34 · instruction

The TONR instruction is a non-retentive timer that accumulates time when TimerEnable is set.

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
| ST | instruction | table-1 | table-3, table-4 |

## Source syntax

**ST**

```text
TONR(TONR_tag);
```

| TONR argument | Position | Matching source fields |
| --- | --- | --- |
| TONR_tag | 1 | table-1 row 1; table-2 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Structured Text — operands (table-1)

Language: ST; form: instruction; instruction: TONR.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| TONR tag | FBD_TIMER | Structure | TONR structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| TONR tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Function Block — operands (table-2)

Language: FBD; form: unspecified; instruction: TONR.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| TONR tag | FBD_TIMER | Structure | TONR structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| TONR tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### FBD_TIMER Structure — members (table-3)

Language: FBD; form: unspecified; instruction: TONR; structure: FBD_TIMER.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | If cleared, the instruction does not execute and outputs are not updated. If set, the instruction executes. Default is set. |
| TimerEnable | BOOL | If set, this enables the timer to run and accumulate time. Default is cleared. |
| PRE | DINT | Timer preset value. This is the value in 1 msec units that ACC must reach before timing is finished. If invalid, the instruction sets the appropriate bit in Status and the timer does not execute. Valid = 0 to maximum positive integer |
| Reset | BOOL | Request to reset the timer. When set, the timer resets. Default is cleared. When the Reset input parameter is set, the instruction clears EN, TT and DN and sets ACC = 0. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| TimerEnable | input | read | source-label | not stated | Default is cleared. | — |
| PRE | input | read | source-label | not stated | — | Valid = 0 to maximum positive integer |
| Reset | input | read | source-label | not stated | Default is cleared. | — |

<a id="table-4"></a>

### FBD_TIMER Structure — members (table-4)

Language: FBD; form: unspecified; instruction: TONR; structure: FBD_TIMER.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | The instruction produced a valid result. |
| ACC | BOOL | Accumulated time in milliseconds. |
| ENF | BOOL | Timer enabled output. Indicates the timer instruction is enabled. |
| TT | BOOL | Timer timing output. When set, a timing operation is in progress. |
| DN | BOOL | Timing done output. Indicates when accumulated time is greater than or equal to preset. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| PresetInv (Status.1) | BOOL | The preset value is invalid. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| ACC | output | write | source-label | not stated | — | — |
| ENF | output | write | source-label | not stated | — | — |
| TT | output | write | source-label | not stated | — | — |
| DN | output | write | source-label | not stated | — | — |
| Status | output | write | source-label | not stated | — | — |
| InstructFault (Status.0) | output | write | source-label | not stated | — | — |
| PresetInv (Status.1) | output | write | source-label | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Source uncertainties and extraction notices

- **source-type-inconsistency** (table-4, ACC): Source declares BOOL while describing accumulated time in milliseconds. Preserved without correction.

## Related reference topics

- [Timer On Delay (TON)](timer-on-delay-ton-03b6c665.md)
- [Reset (RES)](reset-res-fc80d195.md)
- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14743.htm` — SHA-256 `4d524d3dd3da60dac2a200c143576ee38cc03800bb96e7e8260499e3a9d26192`
  - Instruction Set → Timer and Counter Instructions → Timer On Delay with Reset (TONR)
- `19996.htm` — SHA-256 `746f3fec118b4246b415ef1b8dc766425cf1b88066055417e2415f9a50a3cc1d`
  - Instruction Set → Timer and Counter Instructions → Timer On Delay with Reset (TONR)
