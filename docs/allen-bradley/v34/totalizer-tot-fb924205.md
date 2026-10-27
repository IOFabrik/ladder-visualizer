# Totalizer (TOT)

Logix Designer v34 · instruction

The TOT instruction provides a time-scaled accumulation of an analog input value.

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
TOT(TOT_tag)
```

| TOT argument | Position | Matching source fields |
| --- | --- | --- |
| TOT_tag | 1 | table-1 row 1; table-2 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: TOT.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| TOT tag | TOTALIZER | Structure | TOT structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| TOT tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Structured Text — operands (table-2)

Language: ST; form: instruction; instruction: TOT.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| TOT tag | TOTALIZER | Structure | TOT structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| TOT tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### TOTALIZER Structure — members (table-3)

Language: ST; form: instruction; instruction: TOT; structure: TOTALIZER.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| In | REAL | The analog signal input to the instruction. Valid = any float Default = 0.0 |
| InFault | BOOL | Bad health indicator of In. If true, it indicates the input signal has an error, the instruction sets the appropriate bit in Status, the control algorithm is not executed, and Total is not updated. Default is false. |
| TimeBase | DINT | The timebase input. The time base of the totalization based on the In engineering units. 0 = Seconds 1 = Minutes 2 = Hours 3 = Days For example, use TimeBase = minutes if In has units of gal/min. If this value is invalid, the instruction sets the appropriate bit in Status and does not update the Total. For more information about timing modes, see Function Block Attributes. Valid = 0 to 3 Default = 0 |
| Gain | REAL | The multiplier of the incremental totalized value. The user can use the Gain to convert the units of totalization. For example, use the Gain to convert gal/min to a total in barrels. Valid = any float Default = 1.0 |
| ResetValue | REAL | The reset value input. The reset value of Total when OperResetReq or ProgResetReq transitions from false to true. Valid = any float Default = 0.0 |
| Target | REAL | The target value for the totalized In. Valid = any float Default = 0.0 |
| TargetDev1 | REAL | The large deviation pre-target value of the Total compared to the Target. This value is expressed as a deviation from the Target. Valid = any float Default = 0.0 |
| TargetDev2 | REAL | The small deviation pre-target value of the Total compared to the Target. This value is expressed as a deviation from the Target. Valid = any float Default = 0.0 |
| LowInCutoff | REAL | The instruction low input cutoff input. When the In is at or below the LowInCutoff value, totalization ceases. Valid = any float Default = 0.0 |
| ProgProgReq | BOOL | Program program request. Set to true to request Program control. Ignored if ProgOperReq is true. Holding this true and ProgOperReq false locks the instruction in Program control. Default is false. |
| ProgOperReq | BOOL | Program operator request. Set to true to request Operator control. Holding this true locks the instruction in Operator control. Default is false. |
| ProgStartReq | BOOL | The program start request input. Set to true to request totalization to start. Default is false. |
| ProgStopReq | BOOL | The program stop request input. Set to true to request totalization to stop. Default is false. |
| ProgResetReq | BOOL | The program reset request input. Set to true to request the Total to reset to the ResetValue. Default is false. |
| OperProgReq | BOOL | Operator program request. Set to true by the operator interface to request Program control. The instruction clears this input to false. Default is false. |
| OperOperReq | BOOL | Operator operator request. Set to true by the operator interface to request Operator control. The instruction clears this input to false. Default is false. |
| OperStartReq | BOOL | The operator start request input. Set to true by the operator interface to request totalization to start. The instruction clears this input to false. Default is false. |
| OperStopReq | BOOL | The operator stop request input. Set to true by the operator interface to request totalization to stop. The instruction clears this input to false. Default is false. |
| OperResetReq | BOOL | The operator reset request input. Set to true by the operator interface to request totalization to reset. The instruction clears this input to false. Default is false. |
| ProgValueReset | BOOL | Reset program control values. When true, clear all the program request inputs to false at each execution of the instruction. Default is false. |
| TimingMode | DINT | Selects timing execution mode. 0 = Period mode 1 = Oversample mode 2 = Real time sampling mode For more information about timing modes, see Function Block Attributes. Valid = 0 to 2 Default = 0 |
| OversampleDT | REAL | Execution time for oversample mode. Valid = 0 to 4194.303 seconds Default = 0 |
| RTSTime | DINT | Module update period for real time sampling mode Valid = 1 to 32,767ms Default = 1 |
| RTSTimeStamp | DINT | Module time stamp value for real time sampling mode. Valid = 0 to 32,767ms Default = 0 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| In | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| InFault | input | read | source-label | not stated | Default is false. | — |
| TimeBase | input | read | source-label | not stated | Default = 0 | Valid = 0 to 3 Default = 0 |
| Gain | input | read | source-label | not stated | Default = 1.0 | Valid = any float Default = 1.0 |
| ResetValue | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| Target | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| TargetDev1 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| TargetDev2 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| LowInCutoff | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| ProgProgReq | input | read | source-label | not stated | Default is false. | — |
| ProgOperReq | input | read | source-label | not stated | Default is false. | — |
| ProgStartReq | input | read | source-label | not stated | Default is false. | — |
| ProgStopReq | input | read | source-label | not stated | Default is false. | — |
| ProgResetReq | input | read | source-label | not stated | Default is false. | — |
| OperProgReq | input | read | source-label | not stated | Default is false. | — |
| OperOperReq | input | read | source-label | not stated | Default is false. | — |
| OperStartReq | input | read | source-label | not stated | Default is false. | — |
| OperStopReq | input | read | source-label | not stated | Default is false. | — |
| OperResetReq | input | read | source-label | not stated | Default is false. | — |
| ProgValueReset | input | read | source-label | not stated | Default is false. | — |
| TimingMode | input | read | source-label | not stated | Default = 0 | Valid = 0 to 2 Default = 0 |
| OversampleDT | input | read | source-label | not stated | Default = 0 | Valid = 0 to 4194.303 seconds Default = 0 |
| RTSTime | input | read | source-label | not stated | Default = 1 | Valid = 1 to 32,767ms Default = 1 |
| RTSTimeStamp | input | read | source-label | not stated | Default = 0 | Valid = 0 to 32,767ms Default = 0 |

<a id="table-4"></a>

### TOTALIZER Structure — members (table-4)

Language: ST; form: instruction; instruction: TOT; structure: TOTALIZER.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. Cleared to false if Total overflows. |
| Total | REAL | The totalized value if In. |
| OldTotal | REAL | The value of the total before a reset occurred. You can monitor this value to read the exact total just before the last reset. |
| ProgOper | BOOL | Program/operator control indicator. True when in Program control. False when in Operator control. |
| RunStop | BOOL | The indicator of the operational state of the totalizer. True when the TOT instruction is running. False when the TOT instruction is stopped. |
| ProgResetDone | BOOL | The indicator that the TOT instruction has completed a program reset request. Set to true when the instruction resets as a result of ProgResetReq. You can monitor this to determine that a reset successfully completed. Cleared to false when ProgResetReq is false. |
| TargetFlag | BOOL | The flag for Total. Set to true when Total Target. |
| TargetDev1Flag | BOOL | The flag for TargetDev1. Set to true when Total Target - TargetDev1. |
| TargetDev2Flag | BOOL | The flag for TargetDev2. Set to true when Total Target - TargetDev2. |
| LowInCutoffFlag | BOOL | The instruction low input cutoff flag output. Set to true when In £ LowInCutoff. |
| DeltaT | REAL | Elapsed time between updates. This is the elapsed time in seconds used by the control algorithm to calculate the process output. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| InFaulted (Status.1) | BOOL | In value faulted. |
| TimeBaseInv (Status.2) | BOOL | Invalid TimeBase value. |
| TimingModeInv (Status.27) | BOOL | Invalid TimingMode value. |
| RTSMissed (Status.28) | BOOL | Only used in real time sampling mode. Set to true when ABS(DeltaT – RTSTime) &gt; 1 millisecond. |
| RTSTimeInv (Status.29) | BOOL | Invalid RTSTime value. |
| RTSTimeStampInv (Status.30) | BOOL | Invalid RTSTimeStamp value. |
| DeltaTInv (Status.31) | BOOL | Invalid DeltaT value. This can occur if OversampleDT is invalid in oversample timing mode. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Total | output | write | source-label | not stated | — | — |
| OldTotal | output | write | source-label | not stated | — | — |
| ProgOper | output | write | source-label | not stated | — | — |
| RunStop | output | write | source-label | not stated | — | — |
| ProgResetDone | output | write | source-label | not stated | — | — |
| TargetFlag | output | write | source-label | not stated | — | — |
| TargetDev1Flag | output | write | source-label | not stated | — | — |
| TargetDev2Flag | output | write | source-label | not stated | — | — |
| LowInCutoffFlag | output | write | source-label | not stated | — | — |
| DeltaT | output | write | source-label | not stated | — | — |
| Status | output | write | source-label | not stated | — | — |
| InstructFault (Status.0) | output | write | source-label | not stated | — | — |
| InFaulted (Status.1) | output | write | source-label | not stated | — | — |
| TimeBaseInv (Status.2) | output | write | source-label | not stated | — | — |
| TimingModeInv (Status.27) | output | write | source-label | not stated | — | — |
| RTSMissed (Status.28) | output | write | source-label | not stated | — | — |
| RTSTimeInv (Status.29) | output | write | source-label | not stated | — | — |
| RTSTimeStampInv (Status.30) | output | write | source-label | not stated | — | — |
| DeltaTInv (Status.31) | output | write | source-label | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14822.htm` — SHA-256 `b0e10e59df5f1eb5423cd933c4bcb540364e476ba5e9e130d93c1936d9997851`
  - Instruction Set → Process Control Instructions → Totalizer (TOT)
- `19523.htm` — SHA-256 `bff611c40dc2114a571c5b2ec1034439bac45bd203e74797b60f0e3bab38058e`
  - Instruction Set → Process Control Instructions → Totalizer (TOT)
