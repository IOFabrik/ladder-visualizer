# Integrator (INTG)

Logix Designer v38 · instruction

See Structured Text Syntax for more information on the syntax of expressions within structured text.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, CompactLogix 5380, ControlLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available in ladder diagram logic. |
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
INTG(INTG_tag);
```

| INTG argument | Position | Matching source fields |
| --- | --- | --- |
| INTG_tag | 1 | table-1 row 1; table-4 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: INTG.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| INTG tag | INTEGRATOR | Structure | INTG structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| INTG tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### INTEGRATOR Structure — members (table-2)

Language: FBD; form: unspecified; instruction: INTG; structure: INTEGRATOR.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If cleared, the instruction does not execute and outputs are not updated. Default is set. |
| In | REAL | The analog signal input to the instruction. Valid = any float Default = 0.0 |
| Initialize | BOOL | Request to initialize control algorithm. Output = InitialValue as long as Initialize is set. Valid = any float Default = 0.0 |
| InitialValue | REAL | The initial value for instruction. Output = InitialValue as long as Initialize is set. Valid = any float Default = 0.0 |
| IGain | REAL | The integral gain multiplier. If IGain &lt; 0; the instruction sets IGain = 0.0, sets the appropriate bit in Status, and leaves the Output unchanged. Valid = 0.0 to maximum positive float Default = 0.0 |
| HighLimit | REAL | The high limit value for Out. If HighLimit LowLimit, the instruction sets HighAlarm and LowAlarm, sets the appropriate bit in Status, and sets Out = LowLimit. Valid = any float Default = maximum positive float |
| LowLimit | REAL | The low limit value for Out. If HighLimit LowLimit, the instruction sets HighAlarm and LowAlarm, sets the appropriate bit in Status, and sets Out = LowLimit. Valid = any float Default = maximum negative float |
| HoldHigh | BOOL | Hold output high request. When set, Out is not allowed to increase in value. Default is cleared. |
| HoldLow | BOOL | Hold output low request. When set, Out is not allowed to decrease in value. Default is cleared. |
| TimingMode | DINT | Selects timing execution mode. 0 = Periodic mode 1 = Oversample mode 2 = Real time sampling mode For more information about timing modes, see Function Block Attributes. Valid = 0 to 2 Default = 0 |
| OversampleDT | REAL | Execution time for oversample mode. Valid = 0 to 4194.303 seconds Default = 0 |
| RTSTime | DINT | Module update period for real time sampling mode Valid = 1 to 32,767ms Default = 1 |
| RTSTimeStamp | DINT | Module time stamp value for real time sampling mode. Valid = 0 to 32,767ms Default = 0 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| In | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| Initialize | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| InitialValue | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| IGain | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 to maximum positive float Default = 0.0 |
| HighLimit | input | read | source-label | not stated | Default = maximum positive float | Valid = any float Default = maximum positive float |
| LowLimit | input | read | source-label | not stated | Default = maximum negative float | Valid = any float Default = maximum negative float |
| HoldHigh | input | read | source-label | not stated | Default is cleared. | — |
| HoldLow | input | read | source-label | not stated | Default is cleared. | — |
| TimingMode | input | read | source-label | not stated | Default = 0 | Valid = 0 to 2 Default = 0 |
| OversampleDT | input | read | source-label | not stated | Default = 0 | Valid = 0 to 4194.303 seconds Default = 0 |
| RTSTime | input | read | source-label | not stated | Default = 1 | Valid = 1 to 32,767ms Default = 1 |
| RTSTimeStamp | input | read | source-label | not stated | Default = 0 | Valid = 0 to 32,767ms Default = 0 |

<a id="table-3"></a>

### INTEGRATOR Structure — members (table-3)

Language: FBD; form: unspecified; instruction: INTG; structure: INTEGRATOR.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. Cleared to false if Out overflows. |
| Out | REAL | The calculated output of the algorithm. |
| HighAlarm | BOOL | High limit alarm indicator. When Out HighLimit, HighAlarm is set and the output is limited to the value of HighLimit. |
| LowAlarm | BOOL | Low limit alarm indicator. When Out LowLimit, LowAlarm is set and the output is limited to the value of LowLimit. |
| DeltaT | REAL | Elapsed time between updates. This is the elapsed time in seconds used by the control algorithm to calculate the process output. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| IGainInv (Status.1) | BOOL | IGain &gt; maximum or IGain &lt; minimum. |
| HighLowLimsInv (Status.2) | BOOL | HighLimit LowLimit. |
| TimingModeInv (Status.27) | BOOL | Invalid TimingMode value. For more information about timing modes, see Function Block Attributes. |
| RTSMissed (Status.28) | BOOL | Only used in real time sampling mode. Set when ABS \| DeltaT - RTSTime \| &gt; 1 (.001 second). |
| RTSTimeInv (Status.29) | BOOL | Invalid RTSTime value. |
| RTSTimeStampInv (Status.30) | BOOL | Invalid RTSTimeStamp value. |
| DeltaTInv (Status.31) | BOOL | Invalid DeltaT value. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Out | output | write | source-label | not stated | — | — |
| HighAlarm | output | write | source-label | not stated | — | — |
| LowAlarm | output | write | source-label | not stated | — | — |
| DeltaT | output | write | source-label | not stated | — | — |
| Status | output | write | source-label | not stated | — | — |
| InstructFault (Status.0) | output | write | source-label | not stated | — | — |
| IGainInv (Status.1) | output | write | source-label | not stated | — | — |
| HighLowLimsInv (Status.2) | output | write | source-label | not stated | — | — |
| TimingModeInv (Status.27) | output | write | source-label | not stated | — | — |
| RTSMissed (Status.28) | output | write | source-label | not stated | — | — |
| RTSTimeInv (Status.29) | output | write | source-label | not stated | — | — |
| RTSTimeStampInv (Status.30) | output | write | source-label | not stated | — | — |
| DeltaTInv (Status.31) | output | write | source-label | not stated | — | — |

<a id="table-4"></a>

### Structured Text — operands (table-4)

Language: ST; form: instruction; instruction: INTG.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| INTG tag | INTEGRATOR | Structure | INTG structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| INTG tag | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/proc-drives-drives/integrator--intg-_2.html` — SHA-256 `fab3a8cf422c2c4c53718e855ace95de0d68bd18bbc6fe5c9a8fc8b6750a9f07`
  - Instruction Set → proc-drives-drives → Integrator (INTG)
- `help/clinset/proc-drives-drives/integrator--intg-.html` — SHA-256 `4250354b85deed9272c2d1500c526942f071d6ad69cfc2190805a4477c8a7759`
  - Instruction Set → proc-drives-drives → Integrator (INTG)
