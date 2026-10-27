# Alarm (ALM)

Logix Designer v34 · instruction

The ALM instruction provides alarming for any analog signal.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available in ladder diagram logic. |
| FBD | documented | Function Block |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction |  |  |
| FBD | unspecified | table-1 | table-3, table-4 |
| ST | instruction | table-2 | table-3, table-4 |

## Source syntax

**ST**

```text
ALM(ALM_tag)
```

| ALM argument | Position | Matching source fields |
| --- | --- | --- |
| ALM_tag | 1 | table-1 row 1; table-2 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: ALM.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| ALM tag | ALARM | structure | ALM structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| ALM tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Structured Text — operands (table-2)

Language: ST; form: instruction; instruction: ALM.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| ALM tag | ALARM | structure | ALM structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| ALM tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### ALARM Structure — members (table-3)

Language: ST; form: instruction; instruction: ALM; structure: ALARM.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| In | REAL | The analog signal input. Valid = any float Default = 0.0 |
| HHLimit | REAL | The high-high alarm limit for the input. Valid = any real value Default = maximum positive value |
| HLimit | REAL | The high alarm limit for the input. Valid = any real value Default = maximum positive value |
| LLimit | REAL | The low alarm limit for the input. Valid = any real value Default = maximum negative value |
| LLLimit | REAL | The low-low alarm limit for the input. Valid = any real value Default = maximum negative value |
| Deadband | REAL | The alarm deadband for the high-high to low-low limits Valid = any real value 0.0 Default = 0.0 |
| ROCPosLimit | REAL | The rate-of-change alarm limit in units per second for a positive (increasing) change in the input. Set ROCPosLimit = 0 to disable ROC positive alarming. If invalid, the instruction assumes a value of 0.0 and sets the appropriate bit in Status. Valid = any real value 0.0 Default = 0.0 |
| ROCNegLimit | REAL | The rate-of-change alarm limit in units per second for a negative (decreasing) change in the input. Set ROCNegLimit = 0 to disable ROC negative alarming. If invalid, the instruction assumes a value of 0.0 and sets the appropriate bit in Status. Valid = any real value 0.0 Default = 0.0 |
| ROCPeriod | REAL | Time period in seconds for calculation (sampling interval) of the rate of change value. Each time the sampling interval expires, a new sample of In is stored, and ROC is re-calculated. Instead of an enable bit like other conditions in the analog alarm, the rate-of-change detection is enabled by putting any non-zero value in the ROCPeriod. Valid = 0.0 to 32767.0 Default = 0.0. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| In | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| HHLimit | input | read | source-label | not stated | Default = maximum positive value | Valid = any real value Default = maximum positive value |
| HLimit | input | read | source-label | not stated | Default = maximum positive value | Valid = any real value Default = maximum positive value |
| LLimit | input | read | source-label | not stated | Default = maximum negative value | Valid = any real value Default = maximum negative value |
| LLLimit | input | read | source-label | not stated | Default = maximum negative value | Valid = any real value Default = maximum negative value |
| Deadband | input | read | source-label | not stated | Default = 0.0 | Valid = any real value 0.0 Default = 0.0 |
| ROCPosLimit | input | read | source-label | not stated | Default = 0.0 | Valid = any real value 0.0 Default = 0.0 |
| ROCNegLimit | input | read | source-label | not stated | Default = 0.0 | Valid = any real value 0.0 Default = 0.0 |
| ROCPeriod | input | read | source-label | not stated | Default = 0.0. | Valid = 0.0 to 32767.0 Default = 0.0. |

<a id="table-4"></a>

### ALARM Structure — members (table-4)

Language: ST; form: instruction; instruction: ALM; structure: ALARM.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. Cleared to false if ROC overflows. |
| HHAlarm | BOOL | The high-high alarm indicator. Default = false |
| HAlarm | BOOL | The high alarm indicator. Default = false |
| LAlarm | BOOL | The low alarm indicator. Default = false |
| LLAlarm | BOOL | The low-low alarm indicator. Default = false |
| ROCPosAlarm | BOOL | The rate-of-change positive alarm indicator. Default = false |
| ROCNegAlarm | BOOL | The rate-of-change negative alarm indicator. Default = false |
| ROC | REAL | The rate-of-change output. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| DeadbandInv (Status.1) | BOOL | Invalid Deadband value. |
| ROCPosLimitInv (Status.2) | BOOL | Invalid ROCPosLimit value. |
| ROCNegLimitInv (Status.3) | BOOL | Invalid ROCNegLimit value. |
| ROCPeriodInv (Status.4) | BOOL | Invalid ROCPeriod value. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| HHAlarm | output | write | source-label | not stated | Default = false | — |
| HAlarm | output | write | source-label | not stated | Default = false | — |
| LAlarm | output | write | source-label | not stated | Default = false | — |
| LLAlarm | output | write | source-label | not stated | Default = false | — |
| ROCPosAlarm | output | write | source-label | not stated | Default = false | — |
| ROCNegAlarm | output | write | source-label | not stated | Default = false | — |
| ROC | output | write | source-label | not stated | — | — |
| Status | output | write | source-label | not stated | — | — |
| InstructFault (Status.0) | output | write | source-label | not stated | — | — |
| DeadbandInv (Status.1) | output | write | source-label | not stated | — | — |
| ROCPosLimitInv (Status.2) | output | write | source-label | not stated | — | — |
| ROCNegLimitInv (Status.3) | output | write | source-label | not stated | — | — |
| ROCPeriodInv (Status.4) | output | write | source-label | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14803.htm` — SHA-256 `ec7d68fbde21897ee910f3e5e733b7c128e03e1596ea48ff604ca118a4df216b`
  - Instruction Set → Process Control Instructions → Alarm (ALM)
- `19128.htm` — SHA-256 `0560bb9c8c443781fbb6f075ac074e00f4da5afac760f399c86818369fb4ea49`
  - Instruction Set → Process Control Instructions → Alarm (ALM)
