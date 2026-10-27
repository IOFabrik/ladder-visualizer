# Proportional + Integral (PI)

Logix Designer v34 · instruction

The PI instruction provides two methods of operation.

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
| FBD | unspecified | table-1 | table-3, table-4 |
| ST | instruction | table-2 | table-3, table-4 |

## Source syntax

**ST**

```text
PI(PI_tag);
```

| PI argument | Position | Matching source fields |
| --- | --- | --- |
| PI_tag | 1 | table-1 row 1; table-2 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: PI.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PI tag | PROP_INT | structure | PI structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PI tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Structured Text — operands (table-2)

Language: ST; form: instruction; instruction: PI.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PI tag | PROP_INT | structure | PI structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PI tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### PROP_INT Structure — members (table-3)

Language: ST; form: instruction; instruction: PI; structure: PROP_INT.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If cleared, the instruction does not execute and outputs are not updated. Default is set. |
| In | REAL | The process error signal input. This is the difference between setpoint and feedback. Valid = any float Default = 0.0 |
| Initialize | BOOL | The instruction initialization command. When set, Out and internal integrator are set equal to the value of InitialValue. Default is cleared. |
| InitialValue | REAL | The initial value input. When Initialize is set, Out and integrator are set to the value of InitialValue. The value of InitialValue is limited using HighLimit and LowLimit. Valid = any float Default = 0 |
| Kp | REAL | The proportional gain. This affects the calculated value for both the proportional and integral control algorithms. If invalid, the instruction clamps Kp at the limits and sets the appropriate bit in Status. Valid = any float &gt; 0.0 Default = minimum positive float |
| Wld | REAL | The lead frequency in radians/second. This affects the calculated value of the integral control algorithm. If invalid, the instruction clamps Wld at the limits and sets the appropriate bit in Status. Valid = see the Description section below for valid ranges Default = 0.0 |
| HighLimit | REAL | The high limit value. This is the maximum value for Out. If HighLimit LowLimit, the instruction sets HighAlarm and LowAlarm, sets the appropriate bit in Status, and sets Out = LowLimit. Valid = LowLimit &lt; HighLimit maximum positive float Default = maximum positive float |
| LowLimit | REAL | The low limit value. This is the minimum value for Out. If HighLimit LowLimit, the instruction sets HighAlarm and LowAlarm, sets the appropriate bit in Status, and sets Out = LowLimit. Valid = maximum negative float LowLimit &lt; HighLimit Default = maximum negative float |
| HoldHigh | BOOL | The hold high command. When set, the value of the internal integrator is not allowed to increase in value. Default is cleared. |
| HoldLow | BOOL | The hold low command. When set, the value of the internal integrator is not allowed to decrease in value. Default is cleared. |
| ShapeKpPlus | REAL | The positive Kp shaping gain multiplier. Used when In is 0. If invalid, the instruction clamps ShapeKpPlus at the limits and sets the appropriate bit in Status. Not used when NonLinearMode is cleared. Valid = 0.1 to 10.0 Default = 1.0 |
| ShapeKpMinus | REAL | The negative Kp shaping gain multiplier. Used when In is &lt; 0. If invalid, the instruction clamps ShapeKpMinus at the limits and sets the appropriate bit in Status. Not used when NonLinearMode is cleared. Valid = 0.1 to 10.0 Default = 1.0 |
| KpInRange | REAL | The proportional gain shaping range. Defines the range of In (error) over which the proportional gain increases or decreases as a function of the ratio of \| In \| / KpInRange. When \| In \| &gt; KpInRange, the instruction calculates the change in proportional error using entered the Kp shaping gain x (In - KpInRange). If invalid, the instruction clamps KpInRange at the limits and sets the appropriate bit in Status. Not used when NonLinearMode is cleared. Valid = any float &gt; 0.0 Default = maximum positive float |
| ShapeWldPlus | REAL | The positive Wld shaping gain multiplier. Used when In is 0. If invalid, the instruction clamps ShapeWldPlus at the limits and sets the appropriate bit in Status. Not used when NonLinearMode is cleared. Valid = 0.0 to 10.0 Default = 1.0 |
| ShapeWldMinus | REAL | The negative Wld shaping gain multiplier. Used when In is &lt; 0. If invalid, the instruction clamps ShapeWldMinus at the limits and sets the appropriate bit in Status. Not used when NonLinearMode is cleared. Valid = 0.0 to 10.0 Default = 1.0 |
| WldInRange | REAL | The integral gain shaping range. Defines the range of In (error) over which integral gain increases or decreases as a function of the ratio of \| In \| / WldInRange. When \|In\| &gt; WldInRange, the instruction limits In to WldInRange when calculating integral error. If invalid, the instruction clamps WldInRange at the limits and sets the appropriate bit in Status. Not used when NonLinearMode is cleared. Valid = any float &gt; 0.0 Default = maximum positive float |
| NonLinearMode | BOOL | Enable the non-linear gain mode. When set, the instruction uses the non-linear gain mode selected by ParabolicLinear to compute the actual proportional and integral gains. When cleared, the instruction disables the non-linear gain mode and uses the Kp and Wld values as the proportional and integral gains. Default is cleared. |
| ParabolicLinear | BOOL | Selects the non-linear gain mode. The modes are linear or parabolic. When set, the instruction uses the parabolic gain method of y=a * x2 + b to calculate the actual proportional and integral gains. If cleared, the instruction uses the linear gain method of y=a * x + b. Default is cleared. |
| TimingMode | DINT | Selects timing execution mode. 0 = Periodic mode 1 = Oversample mode 2 = Real time sampling mode For more information about timing modes, see Function Block Attributes. Valid = 0 to 2 Default = 0 |
| OversampleDT | REAL | Execution time for oversample mode. Valid = 0 to 4194.303 seconds Default = 0 |
| RTSTime | DINT | Module update period for real time sampling mode Valid = 1 to 32,767ms Default = 1 |
| RTSTimeStamp | DINT | Module time stamp value for real time sampling mode. Valid = 0 to 32,767ms Default = 0 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| In | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| Initialize | input | read | source-label | not stated | Default is cleared. | — |
| InitialValue | input | read | source-label | not stated | Default = 0 | Valid = any float Default = 0 |
| Kp | input | read | source-label | not stated | Default = minimum positive float | Valid = any float &gt; 0.0 Default = minimum positive float |
| Wld | input | read | source-label | not stated | Default = 0.0 | Valid = see the Description section below for valid ranges Default = 0.0 |
| HighLimit | input | read | source-label | not stated | Default = maximum positive float | Valid = LowLimit &lt; HighLimit maximum positive float Default = maximum positive float |
| LowLimit | input | read | source-label | not stated | Default = maximum negative float | Valid = maximum negative float LowLimit &lt; HighLimit Default = maximum negative float |
| HoldHigh | input | read | source-label | not stated | Default is cleared. | — |
| HoldLow | input | read | source-label | not stated | Default is cleared. | — |
| ShapeKpPlus | input | read | source-label | not stated | Default = 1.0 | Valid = 0.1 to 10.0 Default = 1.0 |
| ShapeKpMinus | input | read | source-label | not stated | Default = 1.0 | Valid = 0.1 to 10.0 Default = 1.0 |
| KpInRange | input | read | source-label | not stated | Default = maximum positive float | Valid = any float &gt; 0.0 Default = maximum positive float |
| ShapeWldPlus | input | read | source-label | not stated | Default = 1.0 | Valid = 0.0 to 10.0 Default = 1.0 |
| ShapeWldMinus | input | read | source-label | not stated | Default = 1.0 | Valid = 0.0 to 10.0 Default = 1.0 |
| WldInRange | input | read | source-label | not stated | Default = maximum positive float | Valid = any float &gt; 0.0 Default = maximum positive float |
| NonLinearMode | input | read | source-label | not stated | Default is cleared. | — |
| ParabolicLinear | input | read | source-label | not stated | Default is cleared. | — |
| TimingMode | input | read | source-label | not stated | Default = 0 | Valid = 0 to 2 Default = 0 |
| OversampleDT | input | read | source-label | not stated | Default = 0 | Valid = 0 to 4194.303 seconds Default = 0 |
| RTSTime | input | read | source-label | not stated | Default = 1 | Valid = 1 to 32,767ms Default = 1 |
| RTSTimeStamp | input | read | source-label | not stated | Default = 0 | Valid = 0 to 32,767ms Default = 0 |

<a id="table-4"></a>

### PROP_INT Structure — members (table-4)

Language: ST; form: instruction; instruction: PI; structure: PROP_INT.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates the execution status of the instruction. |
| Out | REAL | The calculated output of the PI algorithm. Math status flags are set for this output. |
| HighAlarm | BOOL | The maximum limit alarm indicator. Set when the calculated value for Out HighLimit and the output and integrator are clamped at HighLimit. |
| LowAlarm | BOOL | The minimum limit alarm indicator. Set when the calculated value for Out LowLimit and output and integrator are clamped at LowLimit. |
| DeltaT | REAL | Elapsed time between updates. This is the elapsed time in seconds used by the control algorithm to calculate the process output. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| KpInv (Status.1) | BOOL | Kp &lt; minimum or Kp &gt; maximum. |
| WldInv (Status.2) | BOOL | Wld &lt; minimum or Wld &gt; maximum. |
| HighLowLimsInv (Status.3) | BOOL | HighLimit LowLimit. |
| ShapeKpPlusInv (Status.4) | BOOL | ShapeKpPlus &lt; minimum or ShapeKpPlus &gt; maximum. |
| ShapeKpMinusInv (Status.5) | BOOL | ShapeKpMinus &lt; minimum or ShapeKpMinus &gt; maximum. |
| KpInRangeInv (Status.6) | BOOL | KpInRange &lt; minimum or KpInRange &gt; maximum. |
| ShapeWldPlusInv (Status.7) | BOOL | ShapeWldPlus &lt; minimum or ShapeWldPlus &gt; maximum. |
| ShapeWldMinusInv (Status.8) | BOOL | ShapeWldMinus &lt; minimum or ShapeWldMinus &gt; maximum. |
| WldInRangeInv (Status.9) | BOOL | WldInRange &lt; minimum or WldInRange &gt; maximum. |
| TimingModeInv (Status.27) | BOOL | Invalid TimingMode. For more information about timing modes, see Function Block Attributes. |
| RTSMissed (Status.28) | BOOL | Only used in real time sampling mode. Set when ABS \| DeltaT - RTSTime \| &gt; 1 (.001 second). |
| RTSTimeInv (Status.29) | BOOL | Invalid RTSTime value. |
| RTSTimeStampInv (Status.30) | BOOL | Invalid RTSTimeStamp value. |
| DeltaT (Status.31) | BOOL | Invalid DeltaT value. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Out | output | write | source-label | not stated | — | — |
| HighAlarm | output | write | source-label | not stated | — | — |
| LowAlarm | output | write | source-label | not stated | — | — |
| DeltaT | output | write | source-label | not stated | — | — |
| Status | output | write | source-label | not stated | — | — |
| InstructFault (Status.0) | output | write | source-label | not stated | — | — |
| KpInv (Status.1) | output | write | source-label | not stated | — | — |
| WldInv (Status.2) | output | write | source-label | not stated | — | — |
| HighLowLimsInv (Status.3) | output | write | source-label | not stated | — | — |
| ShapeKpPlusInv (Status.4) | output | write | source-label | not stated | — | — |
| ShapeKpMinusInv (Status.5) | output | write | source-label | not stated | — | — |
| KpInRangeInv (Status.6) | output | write | source-label | not stated | — | — |
| ShapeWldPlusInv (Status.7) | output | write | source-label | not stated | — | — |
| ShapeWldMinusInv (Status.8) | output | write | source-label | not stated | — | — |
| WldInRangeInv (Status.9) | output | write | source-label | not stated | — | — |
| TimingModeInv (Status.27) | output | write | source-label | not stated | — | — |
| RTSMissed (Status.28) | output | write | source-label | not stated | — | — |
| RTSTimeInv (Status.29) | output | write | source-label | not stated | — | — |
| RTSTimeStampInv (Status.30) | output | write | source-label | not stated | — | — |
| DeltaT (Status.31) | output | write | source-label | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14783.htm` — SHA-256 `f01251cd9df8c55f9416ed24ba8dfbcbf5260decc0713adbdcd5e449baa4b2f1`
  - Instruction Set → Drives Instructions → Proportional + Integral (PI)
- `19448.htm` — SHA-256 `634475e573804334dd21e0fd83c1e32e6c3dc5850931bafd34315fb8f6cb4676`
  - Instruction Set → Drives Instructions → Proportional + Integral (PI)
