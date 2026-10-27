# Ramp/Soak (RMPS)

Logix Designer v34 · instruction

The RMPS instruction provides for a number of segments of alternating ramp and soak periods.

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
| FBD | unspecified | table-1 |  |
| ST | instruction | table-2 | table-3, table-4 |

## Source syntax

**ST**

```text
RMPS(RMPS_tag,RampValue,SoakValue,SoakTime);
```

| RMPS argument | Position | Matching source fields |
| --- | --- | --- |
| RMPS_tag | 1 | table-1 row 1; table-2 row 1 |
| RampValue | 2 | table-1 row 2; table-2 row 2 |
| SoakValue | 3 | table-1 row 3; table-2 row 3 |
| SoakTime | 4 | table-1 row 4; table-2 row 4 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: RMPS.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| RMPS tag | RAMP_SOAK | structure | RMPS structure |
| RampValue | REAL | array | Ramp Value array. Enter a ramp value for each segment (0 to NumberOfSegs-1). Ramp values are entered as time in minutes or as a rate in units/minute. The TimeRate parameter reflects which method is used to specify the ramp. If a ramp value is invalid, the instruction sets the appropriate bit in Status and changes to Operator Manual or Program Hold mode. The array must be at least as large as NumberOfSegs. Valid = 0.0 to maximum positive float |
| SoakValue | REAL | array | Soak Value array. Enter a soak value for each segment (0 to NumberOfSegs-1). The array must be at least as large as NumberOfSegs. Valid = any float |
| SoakTime | REAL | array | Soak Time array. Enter a soak time for each segment (0 to NumberOfSegs-1). Soak times are entered in minutes. If a soak value is invalid, the instruction sets the appropriate bit in Status and changes to Operator Manual or Program Hold mode. The array must be at least as large as NumberOfSegs. Valid = 0.0 to maximum positive float |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| RMPS tag | unknown | unknown | unknown | not stated | — | — |
| RampValue | unknown | unknown | unknown | not stated | — | Valid = 0.0 to maximum positive float |
| SoakValue | unknown | unknown | unknown | not stated | — | Valid = any float |
| SoakTime | unknown | unknown | unknown | not stated | — | Valid = 0.0 to maximum positive float |

<a id="table-2"></a>

### Structured Text — operands (table-2)

Language: ST; form: instruction; instruction: RMPS.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| RMPS tag | RAMP_SOAK | structure | RMPS structure |
| RampValue | REAL | array | Ramp Value array. Enter a ramp value for each segment (0 to NumberOfSegs-1). Ramp values are entered as time in minutes or as a rate in units/minute. The TimeRate parameter reflects which method is used to specify the ramp. If a ramp value is invalid, the instruction sets the appropriate bit in Status and changes to Operator Manual or Program Hold mode. The array must be at least as large as NumberOfSegs. Valid = 0.0 to maximum positive float |
| SoakValue | REAL | array | Soak Value array. Enter a soak value for each segment (0 to NumberOfSegs-1). The array must be at least as large as NumberOfSegs. Valid = any float |
| SoakTime | REAL | array | Soak Time array. Enter a soak time for each segment (0 to NumberOfSegs-1). Soak times are entered in minutes. If a soak value is invalid, the instruction sets the appropriate bit in Status and changes to Operator Manual or Program Hold mode. The array must be at least as large as NumberOfSegs. Valid = 0.0 to maximum positive float |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| RMPS tag | unknown | unknown | unknown | not stated | — | — |
| RampValue | unknown | unknown | unknown | not stated | — | Valid = 0.0 to maximum positive float |
| SoakValue | unknown | unknown | unknown | not stated | — | Valid = any float |
| SoakTime | unknown | unknown | unknown | not stated | — | Valid = 0.0 to maximum positive float |

<a id="table-3"></a>

### RMPS Structure — members (table-3)

Language: ST; form: instruction; instruction: RMPS; structure: RMPS.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| PV | REAL | The scaled analog temperature signal input to the instruction. Valid = any float Default = 0.0 |
| PVFault | BOOL | Bad health indicator of PV. If true, the input is invalid, the instruction is placed in Program Hold or Operator Manual mode, and the instruction sets the appropriate bit in Status. Default is false. |
| NumberOfSegs | DINT | Number of segments. Specify the number of ramp/soak segments used by the instruction. The arrays for RampValue, SoakValue, and SoakTime must be at least as large as NumberOfSegs. If this value is invalid, the instruction is placed into Operator Manual or Program Hold mode and the instruction sets the appropriate bit in Status. Valid = 1 to (minimum size of RampValue, SoakValue, or SoakTime arrays) Default = 1 |
| ManHoldAftInit | BOOL | Manual/Hold after initialization. If true, the ramp/soak is in Operator Manual or Program Hold mode after initialization completes. Otherwise, the ramp/soak remains is in its previous mode after initialization completes. Default is false. |
| CyclicSingle | BOOL | Cyclic/single execution. True for cyclic action or false for single action. Cyclic action continuously repeats the ramp/soak profile. Single action performs the ramp/ soak profile once and then stops. Default is false. |
| TimeRate | BOOL | Time/rate ramp value configuration. True if the RampValue parameters are entered as a time in minutes to reach the soak temperature. False if the RampValue parameters are entered as a rate in units/minute. Default is false. |
| GuarRamp | BOOL | Guaranteed ramp. If true and the instruction is in Auto, ramping is temporarily suspended if the PV differs from the Output by more than RampDeadband. Default is cleared. |
| RampDeadband | REAL | Guaranteed ramp deadband. Specify the amount in engineering units that PV is allowed to differ from the output when GuarRamp is on. If this value is invalid, the instruction sets RampDeadband = 0.0 and the instruction sets the appropriate bit in Status. Valid = any float 0.0 Default = 0.0 |
| GuarSoak | BOOL | Guaranteed soak. If true and the instruction is in auto, the soak timer is cleared if the PV differs from the Output by more than SoakDeadband. Default is false. |
| SoakDeadband | REAL | Guaranteed soak deadband. Specify the amount in engineering units that the PV is allowed to differ from the output when GuarSoak is on. If this value is invalid, the instruction sets SoakDeadband = 0.0 and the instruction sets the appropriate bit in Status. Valid = any float 0.0 Default = 0.0 |
| CurrentSegProg | DINT | Current segment program. The user program writes a requested value for the CurrentSeg into this input. This value is used if the ramp/soak is in Program Manual mode. If this value is invalid, the instruction sets the appropriate bit in Status. Valid = 0 to NumberOfSegs-1 Default = 0 |
| OutProg | REAL | Output program. The user program writes a requested value for the Out into this input. This value is used as the Out when the ramp/soak is in Program Manual mode. Valid = any float Default = 0.0 |
| SoakTimeProg | REAL | Soak time program. The user program writes a requested value for the SoakTimeLeft into this input. This value is used if the ramp/soak is in Program Manual mode. If this value is invalid, the instruction sets the appropriate bit in Status. Valid = 0.0 to maximum positive float Default = 0.0 |
| CurrentSegOper | DINT | Current segment operator. The operator interface writes a requested value for the CurrentSeg into this input. This value is used if the ramp/soak is in Operator Manual mode. If this value is invalid, the instruction sets the appropriate bit in Status. Valid = 0 to NumberOfSegs-1 Default = 0 |
| OutOper | REAL | Output operator. The operator interface writes a requested value for the Out into this input. This value is used as the Out when the ramp/soak is in Operator Manual mode. Valid = any float Default = 0.0 |
| SoakTimeOper | REAL | Soak time operator. The operator interface writes a requested value for the SoakTimeLeft into this input. This value is used if the ramp/soak is in Operator Manual mode. If this value is invalid, the instruction sets the appropriate bit in Status. Valid = 0.0 to maximum positive float Default = 0.0 |
| ProgProgReq | BOOL | Program program request. Set to true by the user program to request Program control. Ignored if ProgOperReq is true. Holding this true and ProgOperReq false locks the instruction in Program control. Default is false. |
| ProgOperReq | BOOL | Program operator request. Set to true by the user program to request Operator control. Holding this true locks the instruction in Operator control. Default is false. |
| ProgAutoReq | BOOL | Program auto mode request. Set to true by the user program to request the ramp/soak to enter Auto mode. Ignored if the loop is in Operator control, if ProgManualReq is true, or if ProgHoldReq is true. Default is false. |
| ProgManualReq | BOOL | Program manual mode request. Set to true by the user program to request the ramp/soak to enter Manual mode. Ignored if the ramp/soak is in Operator control or if ProgHoldReq is true. Default is false. |
| ProgHoldReq | BOOL | Program hold mode request. Set to true by the user program to request to stop the ramp/ soak without changing the Out, CurrentSeg, or SoakTimeLeft. Also useful when a PID loop getting its setpoint from the ramp/soak leaves cascade. An operator can accomplish the same thing by placing the ramp/soak into Operator Manual mode. Default is false. |
| OperProgReq | BOOL | Operator program request. Set to true by the operator interface to request Program control. Ignored if ProgOperReq is true. The instruction clears this input to false. Default is false. |
| OperOperReq | BOOL | Operator operator request. Set to true by the operator interface to request Operator control. Ignored if ProgProgReq is true and ProgOperReq is false. The instruction clears this input to false. Default is false. |
| OperAutoReq | BOOL | Operator auto mode request. Set to true by the operator interface to request the ramp/soak to enter Auto mode. Ignored if the loop is in Program control or if OperManualReq is true. The instruction clears this input to false. Default is false. |
| OperManualReq | BOOL | Operator manual mode request. Set to true by the operator interface to request the ramp/soak to enter Manual mode. Ignored if the loop is in Program control. The instruction clears this input to false. Default is false. |
| Initialize | BOOL | Initialize program and operator values. When true and in manual, the instruction sets CurrentSegProg = 0, CurrentSegOper = 0, SoakTimeProg = SoakTime[0], and SoakTimeOper = SoakTime[0]. Initialize is ignored when in Auto or Hold mode. The instruction clears this parameter to false. Default is false. |
| ProgValueReset | BOOL | Reset program control values. When true, the instruction clears ProgProgReq, ProgOperReq, ProgAutoReq, ProgHoldReq, and ProgManualReq to false. Default is false. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| PV | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| PVFault | input | read | source-label | not stated | Default is false. | — |
| NumberOfSegs | input | read | source-label | not stated | Default = 1 | Valid = 1 to (minimum size of RampValue, SoakValue, or SoakTime arrays) Default = 1 |
| ManHoldAftInit | input | read | source-label | not stated | Default is false. | — |
| CyclicSingle | input | read | source-label | not stated | Default is false. | — |
| TimeRate | input | read | source-label | not stated | Default is false. | — |
| GuarRamp | input | read | source-label | not stated | Default is cleared. | — |
| RampDeadband | input | read | source-label | not stated | Default = 0.0 | Valid = any float 0.0 Default = 0.0 |
| GuarSoak | input | read | source-label | not stated | Default is false. | — |
| SoakDeadband | input | read | source-label | not stated | Default = 0.0 | Valid = any float 0.0 Default = 0.0 |
| CurrentSegProg | input | read | source-label | not stated | Default = 0 | Valid = 0 to NumberOfSegs-1 Default = 0 |
| OutProg | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| SoakTimeProg | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 to maximum positive float Default = 0.0 |
| CurrentSegOper | input | read | source-label | not stated | Default = 0 | Valid = 0 to NumberOfSegs-1 Default = 0 |
| OutOper | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| SoakTimeOper | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 to maximum positive float Default = 0.0 |
| ProgProgReq | input | read | source-label | not stated | Default is false. | — |
| ProgOperReq | input | read | source-label | not stated | Default is false. | — |
| ProgAutoReq | input | read | source-label | not stated | Default is false. | — |
| ProgManualReq | input | read | source-label | not stated | Default is false. | — |
| ProgHoldReq | input | read | source-label | not stated | Default is false. | — |
| OperProgReq | input | read | source-label | not stated | Default is false. | — |
| OperOperReq | input | read | source-label | not stated | Default is false. | — |
| OperAutoReq | input | read | source-label | not stated | Default is false. | — |
| OperManualReq | input | read | source-label | not stated | Default is false. | — |
| Initialize | input | read | source-label | not stated | Default is false. | — |
| ProgValueReset | input | read | source-label | not stated | Default is false. | — |

<a id="table-4"></a>

### RMPS Structure — members (table-4)

Language: ST; form: instruction; instruction: RMPS; structure: RMPS.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. Cleared to false if Out overflows. |
| Out | REAL | The output of the ramp/soak instruction. |
| CurrentSeg | DINT | Current segment number. Displays the current segment number in the ramp/soak cycle. Segments start numbering at 0. |
| SoakTimeLeft | REAL | Soak time left. Displays the soak time remaining for the current soak. |
| GuarRampOn | BOOL | Guaranteed ramp status. Set to true if the Guaranteed Ramp feature is in use and the ramp is temporarily suspended because the PV differs from the output by more than the RampDeadband. |
| GuarSoakOn | BOOL | Guaranteed soak status. Set to true if the Guaranteed Soak feature is in use and the soak timer is cleared because the PV differs from the output by more than the SoakDeadband. |
| ProgOper | BOOL | Program/Operator control indicator. True when in Program control. False when in Operator control. |
| Auto | BOOL | Auto mode. True when the ramp/soak is in Program Auto or Operator Auto mode. |
| Manual | BOOL | Manual mode. True when the ramp/soak is in Program Manual or Operator Manual mode. |
| Hold | BOOL | Hold mode. True when the ramp/soak is in program Hold mode. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| PVFaulted (Status.1) | BOOL | PVHealth is bad. |
| NumberOfSegsInv (Status.2) | BOOL | The NumberOfSegs value is invalid value or is not compatible with an array size. |
| RampDeadbandInv (Status.3) | BOOL | Invalid RampDeadband value. |
| SoakDeadbandInv (Status.4) | BOOL | Invalid SoakDeadband value. |
| CurrSegProgInv (Status.5) | BOOL | Invalid CurrSegProg value. |
| SoakTimeProgInv (Status.6) | BOOL | Invalid SoakTimeProg value. |
| CurrSegOperInv (Status.7) | BOOL | Invalid CurrSegOper value. |
| SoakTimeOperInv (Status.8) | BOOL | Invalid SoakTimeOper value. |
| RampValueInv (Status.9) | BOOL | Invalid RampValue value. |
| SoakTimeInv (Status.10) | BOOL | Invalid SoakTime value |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Out | output | write | source-label | not stated | — | — |
| CurrentSeg | output | write | source-label | not stated | — | — |
| SoakTimeLeft | output | write | source-label | not stated | — | — |
| GuarRampOn | output | write | source-label | not stated | — | — |
| GuarSoakOn | output | write | source-label | not stated | — | — |
| ProgOper | output | write | source-label | not stated | — | — |
| Auto | output | write | source-label | not stated | — | — |
| Manual | output | write | source-label | not stated | — | — |
| Hold | output | write | source-label | not stated | — | — |
| Status | output | write | source-label | not stated | — | — |
| InstructFault (Status.0) | output | write | source-label | not stated | — | — |
| PVFaulted (Status.1) | output | write | source-label | not stated | — | — |
| NumberOfSegsInv (Status.2) | output | write | source-label | not stated | — | — |
| RampDeadbandInv (Status.3) | output | write | source-label | not stated | — | — |
| SoakDeadbandInv (Status.4) | output | write | source-label | not stated | — | — |
| CurrSegProgInv (Status.5) | output | write | source-label | not stated | — | — |
| SoakTimeProgInv (Status.6) | output | write | source-label | not stated | — | — |
| CurrSegOperInv (Status.7) | output | write | source-label | not stated | — | — |
| SoakTimeOperInv (Status.8) | output | write | source-label | not stated | — | — |
| RampValueInv (Status.9) | output | write | source-label | not stated | — | — |
| SoakTimeInv (Status.10) | output | write | source-label | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.
- ST / instruction: Specify a unique RMPS structure for each instruction.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14817.htm` — SHA-256 `b07d1f830ba059c26eb03563ff44b94a687c14464c506233366934843c32ff50`
  - Instruction Set → Process Control Instructions → Ramp/Soak (RMPS)
- `19491.htm` — SHA-256 `87ecab2ba0ca2044322efe827fc55c053e83537bac8c9e90ab301d4af3553b3e`
  - Instruction Set → Process Control Instructions → Ramp/Soak (RMPS)
