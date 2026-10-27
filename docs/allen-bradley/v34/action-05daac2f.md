# Action

Logix Designer v34 · language-construct

In a sequential function chart (SFC), an action represents a functional division of a step.


## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; Not Available |
| FBD | unavailable | Function Block; Not Available |
| SFC | documented | Sequential Function Chart |
| ST | unavailable | Structured Text; Not Available |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | construct |  |  |
| FBD | unspecified |  |  |
| SFC | element | table-2 | table-4 |
| ST | construct |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Sequential Function Chart — operands (table-2)

Language: SFC; form: element; instruction: shared or unspecified.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Action | SFC_ACTION | tag ST logic | A functional division of a step. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Action | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### Description — members (table-4)

Language: shared or unspecified; form: element; instruction: shared or unspecified.

| If you want to | Then check or set this number | Data Type | Details | Details |
| --- | --- | --- | --- | --- |
| determine when the action is active | Q | BOOL | The status of the Q bit depends on whether the action is a Boolean action or not a Boolean action. | The status of the Q bit depends on whether the action is a Boolean action or not a Boolean action. |
| determine when the action is active | Q | BOOL | If the action is | Then the Q bit is |
| determine when the action is active | Q | BOOL | Boolean | on (1) when the action is active. |
| determine when the action is active | Q | BOOL | not Boolean | off (0) at the last scan of the action. |
| determine when the action is active | Q | BOOL | Typically, to use a bit to determine when an action is active, use the Q bit. | Typically, to use a bit to determine when an action is active, use the Q bit. |
| determine when the action is active | A | BOOL | The A bit is on when the action is active. | The A bit is on when the action is active. |
| determine how long as action has been active (milliseconds) | T | DINT | When a action becomes active, the Timer (T) value resets and then starts to count up in milliseconds. The timer continues to count up until the action goes inactive, regardless of the Preset (PRE) value. | When a action becomes active, the Timer (T) value resets and then starts to count up in milliseconds. The timer continues to count up until the action goes inactive, regardless of the Preset (PRE) value. |
| use one of these time-based qualifiers: L, SL, D, DS, SD | PRE | DINT | Enter the time limit or delay in the Preset (PRE) member. The action starts or stops when the Timer (T) reaches the Preset value. | Enter the time limit or delay in the Preset (PRE) member. The action starts or stops when the Timer (T) reaches the Preset value. |
| determine how many times an action has become active | Count | DINT | This is not a count of scans of the action. The count increments each time the action becomes active. It increments again only after the action goes inactive and then active again. | This is not a count of scans of the action. The count increments each time the action becomes active. It increments again only after the action goes inactive and then active again. |
| use one tag for the various status bits of this action | Status | DINT | For this member | Use this bit |
| use one tag for the various status bits of this action | Status | DINT | Q | 30 |
| use one tag for the various status bits of this action | Status | DINT | A | 31 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Q | unknown | unknown | unknown | not stated | — | — |
| A | unknown | unknown | unknown | not stated | — | — |
| T | unknown | unknown | unknown | not stated | — | — |
| PRE | unknown | unknown | unknown | not stated | — | — |
| Count | unknown | unknown | unknown | not stated | — | — |
| Status | unknown | unknown | unknown | not stated | — | — |

## Operators, constructs and qualifiers

### Qualifier (table-5)

| If you want the action to | And | Then assign this qualifier | Which Means |
| --- | --- | --- | --- |
| start when the step is activated | stop when the step is deactivated | N | Non-Stored |
| start when the step is activated | execute only once | P1 | Pulse (Rising Edge) |
| start when the step is activated | stop before the step is deactivated | L | Time Limited |
| start when the step is activated | stay active until a Reset action turns off this action | S | Stored |
| start when the step is activated | continue for a specific time, even if the step is deactivated | SL | Stored and Time Limited |
| start a specific time after the step is activated (step must still be active) | stop when the step is deactived | D | Time Delayed |
| start a specific time after the step is activated (step must still be active) | stay active until a Reset action turns off this action | DS | Delayed and Stored |
| start a specific time after the step is activated, even if the step is deactivated before this time | stay active until a Reset action turns off this action | SD | Stored and Time Delayed |
| execute once when the step is activated | execute once when the step is deactivated | P | Pulse |
| start when the step is deactived | execute only once | PO | Pulse (Falling Edge) |
| turn off (reset) one of these actions of another step: S Stored SL Stored and Time Limited DS Delayed and Stored SD Stored and Time Delayed |  | R | Reset |

## Related reference topics

- [Boolean Action](boolean-action-0688f4d0.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `23495.htm` — SHA-256 `7e1b0ccedc169123d2331481823c54248d865162e49d5e115a8918994e329b01`
  - Instruction Set → Sequential Function Chart (SFC) Instructions → Action
