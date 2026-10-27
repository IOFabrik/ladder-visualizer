# Second-Order Controller (SOC)

Logix Designer v34 · instruction

The SOC instruction is designed for use in closed loop control systems in a similar manner to the PI instruction.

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
| FBD | unspecified | table-1 | table-2, table-3 |
| ST | instruction | table-4 | table-2, table-3 |

## Source syntax

**ST**

```text
SOC(SOC_tag);
```

| SOC argument | Position | Matching source fields |
| --- | --- | --- |
| SOC_tag | 1 | table-1 row 1; table-4 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: SOC.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| SOC tag | SEC_ORDER_CONTROLLER | Structure | SOC structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SOC tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### SEC_ORDER_CONTROLLER Structure — members (table-2)

Language: FBD; form: unspecified; instruction: SOC; structure: SEC_ORDER_CONTROLLER.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If cleared, the instruction does not execute and outputs are not updated. Default is set. |
| In | REAL | The analog signal input to the instruction. Valid = any float Default = 0.0 |
| Initialize | BOOL | The instruction initialization command. When set, Out and internal integrator are set equal to the value of InitialValue. Default is cleared. |
| InitialValue | REAL | The initial value input. When Initialize is set, Out and integrator are set to the value of InitialValue. The value of InitialValue is limited using HighLimit and LowLimit. Valid = any float Default = 0.0 |
| Gain | REAL | The proportional gain for the instruction. If the value is out of range, the instruction limits the value and sets the appropriate bit in Status. Valid = any float &gt; 0.0 Default = minimum positive float |
| WLag | REAL | First order lag corner frequency in radians/second. If the value is out of range, the instruction limits the value and sets the appropriate bit in Status. Valid = see the Description section below for valid ranges Default = 0.0 |
| WLead | REAL | Second order lead corner frequency in radians/second. If the value is out of range, the instruction limits the value and sets the appropriate bit in Status. Valid = see the Description section below for valid ranges Default = 0.0 |
| ZetaLead | REAL | Second order lead damping factor. If the value is out of range, the instruction limits the value and sets the appropriate bit in Status. Valid = 0.0 to 10.0 Default = 0.0 |
| HighLimit | REAL | The high limit value. This is the maximum value for Out. If HighLimitLowLimit, the instruction sets HighAlarm and LowAlarm, sets the appropriate bit in Status, and sets Out = LowLimit. Valid = LowLimit &lt; HighLimit maximum positive float Default = maximum positive float |
| LowLimit | REAL | The low limit value. This is the minimum value for Out. If HighLimit LowLimit, the instruction sets HighAlarm and LowAlarm, sets the appropriate bit in Status, and sets Out = LowLimit. Valid = maximum negative float LowLimit &lt; HighLimit Default = maximum negative float |
| HoldHigh | BOOL | The hold high command. When set, the value of the internal integrator is not allowed to increase in value. Default is cleared. |
| HoldLow | BOOL | The hold low command. When set, the value of the internal integrator is not allowed to decrease in value. Default is cleared. |
| TimingMode | DINT | Selects timing execution mode. 0 = Periodic mode 1 = Oversample mode 2 = Real time sampling mode For more information about timing modes, see Function Block Attributes. Valid = 0 to 2 Default = 0 |
| OversampleDT | REAL | Execution time for oversample mode. Valid = 0 to 4194.303 seconds Default = 0 |
| RTSTime | DINT | Module update period for real time sampling mode Valid = 1 to 32,767ms Default = 1 |
| RTSTimeStamp | DINT | Module time stamp value for real time sampling mode. Valid = 0 to 32,767ms Default = 0 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| In | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| Initialize | input | read | source-label | not stated | Default is cleared. | — |
| InitialValue | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| Gain | input | read | source-label | not stated | Default = minimum positive float | Valid = any float &gt; 0.0 Default = minimum positive float |
| WLag | input | read | source-label | not stated | Default = 0.0 | Valid = see the Description section below for valid ranges Default = 0.0 |
| WLead | input | read | source-label | not stated | Default = 0.0 | Valid = see the Description section below for valid ranges Default = 0.0 |
| ZetaLead | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 to 10.0 Default = 0.0 |
| HighLimit | input | read | source-label | not stated | Default = maximum positive float | Valid = LowLimit &lt; HighLimit maximum positive float Default = maximum positive float |
| LowLimit | input | read | source-label | not stated | Default = maximum negative float | Valid = maximum negative float LowLimit &lt; HighLimit Default = maximum negative float |
| HoldHigh | input | read | source-label | not stated | Default is cleared. | — |
| HoldLow | input | read | source-label | not stated | Default is cleared. | — |
| TimingMode | input | read | source-label | not stated | Default = 0 | Valid = 0 to 2 Default = 0 |
| OversampleDT | input | read | source-label | not stated | Default = 0 | Valid = 0 to 4194.303 seconds Default = 0 |
| RTSTime | input | read | source-label | not stated | Default = 1 | Valid = 1 to 32,767ms Default = 1 |
| RTSTimeStamp | input | read | source-label | not stated | Default = 0 | Valid = 0 to 32,767ms Default = 0 |

<a id="table-3"></a>

### SEC_ORDER_CONTROLLER Structure — members (table-3)

Language: FBD; form: unspecified; instruction: SOC; structure: SEC_ORDER_CONTROLLER.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. Cleared to false if Out overflows. |
| Out | REAL | The calculated output of the algorithm. |
| HighAlarm | BOOL | The maximum limit alarm indicator. Set when the calculated value for Out HighLimit and the output is clamped at HighLimit. |
| LowAlarm | BOOL | The minimum limit alarm indicator. Set when the calculated value for Out LowLimit and the output is clamped at LowLimit. |
| DeltaT | REAL | Elapsed time between updates. This is the elapsed time in seconds used by the control algorithm to calculate the process output. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| GainInv (Status.1) | BOOL | Gain &lt; minimum positive float. |
| WLagInv (Status.2) | BOOL | WLag &gt; maximum or WLag &lt; minimum. |
| WLeadInv (Status.3) | BOOL | WLead &gt; maximum or WLead &lt; minimum. |
| ZetaLeadInv (Status.4) | BOOL | ZetaLead &gt; maximum or ZetaLead &lt; minimum. |
| HighLowLimsInv (Status.5) | BOOL | HighLimit LowLimit. |
| TimingModeInv (Status.27) | BOOL | Invalid timing mode. For more information about timing modes, see Function Block Attributes. |
| RTSMissed (Status.28) | BOOL | Only used in real time sampling mode. Set when ABS \| DeltaT - RTSTime \| &gt; 1 (.001 second). |
| RTSTimeInv (Satus.29) | BOOL | Invalid RTSTime value. |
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
| GainInv (Status.1) | output | write | source-label | not stated | — | — |
| WLagInv (Status.2) | output | write | source-label | not stated | — | — |
| WLeadInv (Status.3) | output | write | source-label | not stated | — | — |
| ZetaLeadInv (Status.4) | output | write | source-label | not stated | — | — |
| HighLowLimsInv (Status.5) | output | write | source-label | not stated | — | — |
| TimingModeInv (Status.27) | output | write | source-label | not stated | — | — |
| RTSMissed (Status.28) | output | write | source-label | not stated | — | — |
| RTSTimeInv (Satus.29) | output | write | source-label | not stated | — | — |
| RTSTimeStampInv (Status.30) | output | write | source-label | not stated | — | — |
| DeltaT (Status.31) | output | write | source-label | not stated | — | — |

<a id="table-4"></a>

### Structured Text — operands (table-4)

Language: ST; form: instruction; instruction: SOC.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| SOC tag | SEC_ORDER_CONTROLLER | structure | SOC structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SOC tag | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information of the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14791.htm` — SHA-256 `7436de2e4d5c45c835f534545deac7d0460837196c7423032770e989cea78da4`
  - Instruction Set → Drives Instructions → Second-Order Controller (SOC)
- `19508.htm` — SHA-256 `809b5b9269b34277edebc3609eebbe5f18bc8648b8c190b30e3e7de431046c51`
  - Instruction Set → Drives Instructions → Second-Order Controller (SOC)
