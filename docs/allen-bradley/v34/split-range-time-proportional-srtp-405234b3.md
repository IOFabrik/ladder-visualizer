# Split Range Time Proportional (SRTP)

Logix Designer v34 · instruction

The SRTP instruction takes the 0-100% output of a PID loop and drives heating and cooling digital output contacts with a periodic pulse.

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
SRTP(SRTP_tag)
```

| SRTP argument | Position | Matching source fields |
| --- | --- | --- |
| SRTP_tag | 1 | table-1 row 1; table-2 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: SRTP.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| SRTP tag | SPLIT_RANGE | Structure | SRTP structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SRTP tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Structured Text — operands (table-2)

Language: ST; form: instruction; instruction: SRTP.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| SRTP tag | SPLIT_RANGE | Structure | SRTP structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SRTP tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### SPLIT_RANGE Structure — members (table-3)

Language: ST; form: instruction; instruction: SRTP; structure: SPLIT_RANGE.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| In | REAL | The analog signal input asking for heating or cooling. This input typically comes from the CVEU of a PID loop. Valid = any float |
| CycleTime | REAL | The period of the output pulses in seconds. A value of zero turns off both heat and cool outputs. If this value is invalid, the instruction assumes a value of zero and sets the appropriate bit in Status. Valid = any positive float Default = 0.0 |
| MaxHeatIn | REAL | Maximum heat input. This value specifies the percentage of the In which will cause maximum heating. This is typically 100% for a heat/cool loop. Valid = any float Default = 100.0 |
| MinHeatIn | REAL | Minimum heat input. Specify the percent of In that represents the start of the heating range and causes minimum heating. This is typically 50% for a heat/cool loop. Valid = any float Default = 50.0 |
| MaxCoolIn | REAL | Maximum cool input. Specify the percent of In that causes maximum cooling. This is typically 0% for a heat/cool loop. Valid = any float Default = 0.0 |
| MinCoolIn | REAL | Minimum cool input. Specify the percent of In that causes minimum cooling. This is typically 50% for a heat/cool loop. Valid = any float Default = 50.0 |
| MaxHeatTime | REAL | Maximum heat time in seconds. Specify the maximum time in seconds that a heating pulse can be on. If the instruction calculates HeatTime to be greater than this value, HeatTime is limited to MaxHeatTime. If MaxHeatTime is invalid, the instruction assumes a value of CycleTime and sets the appropriate bit in Status. Valid = 0.0 to CycleTime Default = CycleTime |
| MinHeatTime | REAL | Minimum heat time in seconds. Specify the minimum time in seconds that a heating pulse can be on. If the instruction calculates HeatTime to be less than this value, HeatTime is set to zero. If MinHeatTime is invalid, the instruction assumes a value of zero and sets the appropriate bit in Status. Valid = 0.0 to MaxHeatTime Default = 0.0 |
| MaxCoolTime | REAL | Maximum cool time in seconds. Specify the maximum time in seconds that a cooling pulse can be on. If the instruction calculates CoolTime to be larger than this value, CoolTime is limited to MaxCoolTime. If MaxCoolTime is invalid, the instruction assumes a value of CycleTime and sets the appropriate bit in Status. Valid = 0.0 to CycleTime Default = CycleTime |
| MinCoolTime | REAL | Minimum cool time in seconds. Specify the minimum time in seconds that a cooling pulse can be on. If the instruction calculates CoolTime to be less than this value, CoolTime is set to zero. If MinCoolTime is invalid, the instructions assumes a value of zero and sets the appropriate bit in Status. Valid = 0.0 to MaxCoolTime Default = 0.0 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| In | input | read | source-label | not stated | — | Valid = any float |
| CycleTime | input | read | source-label | not stated | Default = 0.0 | Valid = any positive float Default = 0.0 |
| MaxHeatIn | input | read | source-label | not stated | Default = 100.0 | Valid = any float Default = 100.0 |
| MinHeatIn | input | read | source-label | not stated | Default = 50.0 | Valid = any float Default = 50.0 |
| MaxCoolIn | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| MinCoolIn | input | read | source-label | not stated | Default = 50.0 | Valid = any float Default = 50.0 |
| MaxHeatTime | input | read | source-label | not stated | Default = CycleTime | Valid = 0.0 to CycleTime Default = CycleTime |
| MinHeatTime | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 to MaxHeatTime Default = 0.0 |
| MaxCoolTime | input | read | source-label | not stated | Default = CycleTime | Valid = 0.0 to CycleTime Default = CycleTime |
| MinCoolTime | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 to MaxCoolTime Default = 0.0 |

<a id="table-4"></a>

### SPLIT_RANGE Structure — members (table-4)

Language: ST; form: instruction; instruction: SRTP; structure: SPLIT_RANGE.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. Cleared to false if HeatTimePercent or CoolTimePercent overflows. |
| HeatOut | BOOL | Heating output pulse. The instruction pulses this output for the heating contact. |
| CoolOut | BOOL | Cooling output pulse. The instruction pulses this output for the cooling contact. |
| HeatTimePercent | REAL | Heating output pulse time in percent. This value is the calculated percent of the current cycle that the HeatingOutput will be on. This allows you to use the instruction with an analog output for heating if required. |
| CoolTimePercent | REAL | Cooling output pulse time in percent. This value is the calculated percent of the current cycle that the CoolingOutput will be on. This allows you to use the instruction with an analog output for cooling if required. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| CycleTimeInv (Status.1) | BOOL | Invalid CycleTime value. The instruction uses zero. |
| MaxHeatTimeInv (Status.2) | BOOL | Invalid MaxHeatTime value. The instruction uses the CycleTime value. |
| MinHeatTimeInv (Status.3) | BOOL | Invalid MinHeatTime value. The instruction uses zero. |
| MaxCoolTimeInv (Status.4) | BOOL | Invalid MaxCoolTime value. The instruction uses the CycleTime value. |
| MinCoolTimeInv (Status.5) | BOOL | Invalid MinCoolTime value. The instruction uses zero. |
| HeatSpanInv (Status.6) | BOOL | MaxHeatIn = MinHeatIn. |
| CoolSpanInv (Status.7) | BOOL | MaxCoolIn = MinCoolIn. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| HeatOut | output | write | source-label | not stated | — | — |
| CoolOut | output | write | source-label | not stated | — | — |
| HeatTimePercent | output | write | source-label | not stated | — | — |
| CoolTimePercent | output | write | source-label | not stated | — | — |
| Status | output | write | source-label | not stated | — | — |
| InstructFault (Status.0) | output | write | source-label | not stated | — | — |
| CycleTimeInv (Status.1) | output | write | source-label | not stated | — | — |
| MaxHeatTimeInv (Status.2) | output | write | source-label | not stated | — | — |
| MinHeatTimeInv (Status.3) | output | write | source-label | not stated | — | — |
| MaxCoolTimeInv (Status.4) | output | write | source-label | not stated | — | — |
| MinCoolTimeInv (Status.5) | output | write | source-label | not stated | — | — |
| HeatSpanInv (Status.6) | output | write | source-label | not stated | — | — |
| CoolSpanInv (Status.7) | output | write | source-label | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14815.htm` — SHA-256 `d3b306045142b02fe09c0e3af144ef8a7d9219bdae6c5855cbda249f5334b6cd`
  - Instruction Set → Process Control Instructions → Split Range Time Proportional (SRTP)
- `19516.htm` — SHA-256 `f0da6195e9aa8e161cd7d775523986b55c5f577d878536858c1e0aa1f8de4ce1`
  - Instruction Set → Process Control Instructions → Split Range Time Proportional (SRTP)
