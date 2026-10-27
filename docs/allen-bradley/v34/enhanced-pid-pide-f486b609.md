# Enhanced PID (PIDE)

Logix Designer v34 · instruction

The PIDE instruction provides enhanced capabilities over the standard PID instruction.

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
| FBD | unspecified | table-1 |  |
| ST | instruction | table-2 | table-3, table-4 |

## Source syntax

**ST**

```text
PIDE(PIDE_tag);
```

| PIDE argument | Position | Matching source fields |
| --- | --- | --- |
| PIDE_tag | 1 | table-1 row 1; table-2 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: PIDE.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PIDE tag | PID_ENHANCED | structure | PIDE structure |
| autotune tag | PIDE_AUTOTUNE | structure | (optional) autotune structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PIDE tag | unknown | unknown | unknown | not stated | — | — |
| autotune tag | unknown | unknown | unknown | no | — | — |

<a id="table-2"></a>

### Structured Text — operands (table-2)

Language: ST; form: instruction; instruction: PIDE.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PIDE tag | PID_ENHANCED | structure | PIDE structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PIDE tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### PIDE Structure — members (table-3)

Language: ST; form: instruction; instruction: PIDE; structure: PIDE.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| PV | REAL | Scaled process variable input. This value is typically read from an analog input module. Valid = any float Default = 0.0 |
| PVFault | BOOL | PV bad health indicator. If PV is read from an analog input, then PVFault is normally controlled by the analog input fault status. When PVFault is true, it indicates the input signal has an error. Default is false = "good health" |
| PVEUMax | REAL | Maximum scaled value for PV. The value of PV and SP which corresponds to 100 percent span of the Process Variable. Valid = PVEUMin &lt; PVEUMax maximum positive float Default = 100.0 |
| PVEUMin | REAL | Minimum scaled value for PV. The value of PV and SP which corresponds to 0 percent span of the Process Variable. Valid = maximum negative float PVEUMin &lt; PVEUMax Default = 0.0 |
| SPProg | REAL | SP program value, scaled in PV units. SP is set to this value when in Program control and not Cascade/Ratio mode. If the value of SPProg &lt; SPLLimit or &gt; SPHLimit, the instruction sets the appropriate bit in Status and limits the value used for SP. Valid = SPLLimit to SPHLimit Default = 0.0 |
| SPOper | REAL | SP operator value, scaled in PV units. SP is set to this value when in Operator control and not Cascade/Ratio mode. If the value of SPOper &lt; SPLLimit or &gt; SPHLimit, the instruction sets the appropriate bit in Status and limits the value used for SP. Valid = SPLLimit to SPHLimit Default = 0.0 |
| SPCascade | REAL | SP Cascade value, scaled in PV units. If CascadeRatio is true and UseRatio is false, then SP = SPCascade. This is typically the CVEU of a primary loop. If CascadeRatio and UseRatio are true, then SP = (SPCascade x Ratio). If the value of SPCascade &lt; SPLLimit or &gt; SPHLimit, set the appropriate bit in Status and limit the value used for SP. Valid = SPLLimit to SPHLimit Default = 0.0 |
| SPHLimit | REAL | SP high limit value, scaled in PV units. If SPHLimit &gt; PVEUMax, the instruction sets the appropriate bit in Status. Valid = SPLLimit to PVEUMax Default = 100.0 |
| SPLLimit | REAL | SP low limit value, scaled in PV units. If SPLLimit &lt; PVEUMin, the instruction sets the appropriate bit in Status. If SPHLimit &lt; SPLLimit, the instruction sets the appropriate bit in Status and limits SP using the value of SPLLimit. Valid = PVEUMin to SPHLimit Default = 0.0 |
| UseRatio | BOOL | Allow ratio control permissive. Set to true to enable ratio control when in Cascade/Ratio mode. Default is false. |
| RatioProg | REAL | Ratio program multiplier. Ratio and RatioOper are set equal to this value when in Program control. If RatioProg &lt; RatioLLimit or &gt; RatioHLimit, the instruction sets the appropriate bit in Status and limits the value used for Ratio. Valid = RatioLLimit to RatioHLimit Default = 1.0 |
| RatioOper | REAL | Ratio operator multiplier. Ratio is set equal to this value when in Operator control. If RatioOper &lt; RatioLLimit or &gt; RatioHLimit, the instruction sets the appropriate bit in Status and limits the value used for Ratio. Valid = RatioLLimit to RatioHLimit Default = 1.0 |
| RatioHLimit | REAL | Ratio high limit value. Limits the value of Ratio obtained from RatioProg or RatioOper. If RatioHLimit &lt; RatioLLimit, the instruction sets the appropriate bit in Status and limits Ratio using the value of RatioLLimit. Valid = RatioLLimit to maximum positive float Default = 1.0 |
| RatioLLimit | REAL | Ratio low limit value. Limits the value of Ratio obtained from RatioProg or RatioOper. If RatioLLimit &lt; 0, the instruction sets the appropriate bit in Status and limits the value to zero. If RatioHLimit &lt; RatioLLimit, the instruction sets the appropriate bit in Status and limits Ratio using the value of RatioLLimit. Valid = 0.0 to RatioHLimit Default = 1.0 |
| CVFault | BOOL | Control variable bad health indicator. If CVEU controls an analog output, then CVFault normally comes from the analog output’s fault status. When true, CVFault indicates an error on the output module and the instruction sets the appropriate bit in Status. Default is false = "good health" |
| CVInitReq | BOOL | CV initialization request. This signal is normally controlled by the "In Hold" status on the analog output module controlled by CVEU or from the InitPrimary output of a secondary PID loop. Default is false. |
| CVInitValue | REAL | CVEU initialization value, scaled in CVEU units. When CVInitializing is true, CVEU = CVInitValue and CV equals the corresponding percentage value. CVInitValue comes from the feedback of the analog output controlled by CVEU or from the setpoint of a secondary loop. Instruction initialization is disabled when CVFaulted or CVEUSpanInv is true. Valid = any float Default = 0.0 |
| CVProg | REAL | CV program manual value. CV equals this value when in Program Manual mode. If CVProg &lt; 0 or &gt; 100, or &lt; CVLLimit or &gt; CVHLimit when CVManLimiting is true, the instruction sets the appropriate bit in Status and limits the CV value. Valid = 0.0 to 100.0 Default = 0.0 |
| CVOper | REAL | CV operator manual value. CV equals this value when in Operator Manual mode. If not Operator Manual mode, the instruction sets CVOper = CV at the end of each instruction execution. If CVOper &lt; 0 or &gt; 100, or &lt; CVLLimit or &gt; CVHLimit when CVManLimiting is true, the instruction sets the appropriate bit in Status and limits the CV value. Valid = 0.0 to 100.0 Default = 0.0 |
| CVOverride | REAL | CV override value. CV equals this value when in override mode. This value should correspond to a safe state output of the PID loop. If CVOverride &lt; 0 or &gt;100, the instruction sets the appropriate bit in Status and limits the CV value. Valid = 0.0 to 100.0 Default = 0.0 |
| CVPrevious | REAL | CVn-1 value. If CVSetPrevious is set, CVn-1 equals this value. CVn-1 is the value of CV from the previous execution. CVPrevious is ignored when in manual, override or hand mode or when CVInitializing is set. If CVPrevious &lt; 0 or &gt; 100, or &lt; CVLLimit or &gt; CVHLimit when in Auto or cascade/ratio mode, the instruction sets the appropriate bit in Status and limits the CVn-1 value. Valid = 0.0 to 100.0 Default = 0.0 |
| CVSetPrevious | BOOL | Request to use CVPrevious. If true, CVn-1 = CVPrevious Default is false. |
| CVManLimiting | BOOL | Limit CV in manual mode request. If Manual mode and CVManLimiting is true, CV is limited by the CVHLimit and CVLLimit values. Default is false. |
| CVEUMax | REAL | Maximum value for CVEU. The value of CVEU which corresponds to 100 percent CV. If CVEUMax = CVEUMin, the instruction sets the appropriate bit in Status. Valid = any float Default = 100.0 |
| CVEUMin | REAL | Minimum value of CVEU. The value of CVEU which corresponds to 0 percent CV. If CVEUMax = CVEUMin, the instruction sets the appropriate bit in Status. Valid = any float Default = 0.0 |
| CVHLimit | REAL | CV high limit value. This is used to set the CVHAlarm output. It is also used for limiting CV when in Auto or Cascade/Ratio mode, or Manual mode if CVManLimiting is true. If CVHLimit &gt; 100 or &lt; CVLLimit, the instruction sets the appropriate bit in Status. If CVHLimit &lt; CVLLimit, the instruction limits CV using the value of CVLLimit. Valid = CVLLimit &lt; CVHLimit 100.0 Default = 100.0 |
| CVLLimit | REAL | CV low limit value. This is used to set the CVLAlarm output. It is also used for limiting CV when in Auto or Cascade/Ratio mode, or Manual mode if CVManLimiting is true. If CVLLimit &lt; 0 or CVHLimit &lt; CVLLimit, the instruction sets the appropriate bit in Status. If CVHLimit &lt; CVLLimit, the instruction limits CV using the value of CVLLimit. Valid = 0.0 CVLLimit &lt; CVHLimit Default = 0.0 |
| CVROCLimit | REAL | CV rate of change limit, in percent per second. Rate of change limiting is only used when in Auto or Cascade/Ratio modes or Manual mode if CVManLimiting is true. Enter 0 to disable CV ROC limiting. If CVROCLimit &lt; 0, the instruction sets the appropriate bit in Status and disables CV ROC limiting. Valid = 0.0 to maximum positive float Default = 0.0 |
| FF | REAL | Feed forward value. The value of feed forward is summed with CV after the zero-crossing deadband limiting has been applied to CV. Therefore changes in FF are always reflected in the final output value of CV. If FF &lt; -100 or &gt; 100, the instruction sets the appropriate bit in Status and limits the value used for FF. Valid = -100.0 to 100.0 Default = 0.0 |
| FFPrevious | REAL | FFn-1 value. If FF SetPrevous is set, the instruction sets FFn-1 = FFPrevious. FFn-1 is the valu eof FF from the previous execution. If FFPrevious &lt; -100 or &gt; 100, the instruction sets the appropriate bit in Status and limits value used for FFn-1 Valid = -100.0 to 100.0 Default - 0.0 |
| FFSetPrevious | BOOL | Request to use FFPrevious. If true, FFn-1 = FFPrevious. Default is false. |
| HandFB | REAL | CV Hand feedback value. CV equals this value when in Hand mode and HandFBFault is false (good health). This value typically comes from the output of a field mounted hand/ auto station and is used to generate a bumpless transfer out of hand mode. If HandFB &lt; 0 or &gt; 100, the instruction sets the appropriate bit in Status and limits the value used for CV. Valid = 0.0 to 100.0 Default = 0.0 |
| HandFBFault | BOOL | HandFB value bad health indicator. If the HandFB value is read from an analog input, then HandFBFault is typically controlled by the status of the analog input channel. When true, HandFBFault indicates an error on the input module and the instruction sets the appropriate bit in Status. Default is false = "good health" |
| WindupHIn | BOOL | Windup high request. When true, the CV cannot integrate in a positive direction. The signal is typically obtained from the WindupHOut output from a secondary loop. Default is false. |
| WindupLIn | BOOL | Windup low request. When true, the CV cannot integrate in a negative direction. This signal is typically obtained from the WindupLOut output from a secondary loop. Default is false. |
| ControlAction | BOOL | Control action request. Set to true to calculate error as E = PV - SP; clear to false to calculate error as E = SP - PV. Default is false. |
| DependIndepend | BOOL | Dependent/independent control request. When true, use the dependent form of the PID equation; when false, use the independent form of the equations. Default is false. |
| PGain | REAL | Proportional gain. When the independent form of the PID algorithm is selected, enter the unitless proportional gain into this value. When the dependent PID algorithm is selected, enter the unitless controller gain into this value. Enter 0 to disable the proportional control. If PGain &lt; 0, the instruction sets the appropriate bit in Status and uses a value of PGain = 0. Valid = 0.0 to maximum positive float Default = 0.0 |
| IGain | REAL | Integral gain. When the independent form of the PID algorithm is selected, enter the integral gain in units of 1/minutes into this value. When the dependent PID algorithm is selected, enter the integral time constant in units of minutes/repeat into this value. Enter 0 to disable the integral control. If IGain &lt; 0, the instruction sets the appropriate bit in Status and uses a value of IGain = 0. Valid = 0.0 to maximum positive float Default = 0.0 |
| DGain | REAL | Derivative gain. When the independent form of the PID algorithm is selected, enter the derivative gain in units of minutes into this value. When the dependent PID algorithm is used, enter the derivative time constant in units of minutes into this value. Enter 0 to disable the derivative control. If DGain &lt; 0, the instruction sets the appropriate bit in Status and uses a value of DGain = 0. Valid = 0.0 to maximum positive float Default = 0.0 |
| PVEProportional | BOOL | Proportional PV control request. When true, calculate the proportional term (DeltaPTerm) using the change in process variable (PVPercent). When false, use the change in error (EPercent). Default is false. |
| PVEDerivative | BOOL | Derivative PV control request. When true, calculate the derivative term (DeltaDTerm) using the change in process variable (PVPercent). When false, use the change in error (EPercent). Default is true. |
| DSmoothing | BOOL | Derivative Smoothing request. When true, changes in the derivative term are smoothed. Derivative smoothing causes less output "jitters" as a result of a noisy PV signal but also limits the effectiveness of high derivative gains. Default is false. |
| PVTracking | BOOL | SP track PV request. Set to true to cause SP to track PV when in manual mode. Ignored when in Cascade/Ratio or Auto mode. Default is false. |
| ZCDeadband | REAL | Zero crossing deadband range, scaled in PV units. Defines the zero crossing deadband range. Enter 0 to disable the zero crossing deadband checking. If ZCDeadband &lt; 0, the instruction sets the appropriate bit in Status and disables zero crossing deadband checking. Valid = 0.0 to maximum positive float Default = 0.0 |
| ZCOff | BOOL | Zero crossing disable request. Set to true to disable zero crossing for the deadband calculation. Default is false. |
| PVHHLimit | REAL | PV high-high alarm limit value, scaled in PV units. Valid = any float Default = maximum positive float |
| PVHLimit | REAL | PV high alarm limit value, scaled in PV units. Valid = any float Default = maximum positive float |
| PVLLimit | REAL | PV low alarm limit value, scaled in PV units. Valid = any float Default = maximum negative float |
| PVLLLimit | REAL | PV low-low alarm limit value, scaled in PV units. Valid = any float Default = maximum negative float |
| PVDeadband | REAL | PV alarm limit deadband value, scaled in PV units. Deadband is the delta value between the turn-on and turn-off value for each of the PV alarm limits. If PVDeadband &lt; 0.0, the instruction sets the appropriate bit in Status and limits PVDeadband to zero. Valid = 0.0 to maximum positive float Default = 0.0 |
| PVROCPosLimit | REAL | PV positive rate of change alarm limit. The limit value for a positive (increasing) change in PV, scaled in PV units per seconds. Enter 0.0 to disable positive PVROC alarm checking. If PVROCPosLimit &lt; 0.0, the instruction sets the appropriate bit in Status and disables positive PVROC checking. Valid = 0.0 to maximum positive float Default = 0.0 PV/second |
| PVROCNegLimit | REAL | PV negative rate of change alarm limit. The limit value for a negative (decreasing) change in PV, scaled in PV units per seconds. Enter 0.0 to disable negative PVROC alarm checking. If PVROCNegLimit &lt; 0, the instruction sets the appropriate bit in Status and disables negative PVROC checking. Valid = 0.0 to maximum positive float Default = 0.0 |
| PVROCPeriod | REAL | PV rate of change sample period. The time period, in seconds, over which the rate of change for PV is evaluated. Enter 0 to disable PVROC alarm checking If PVROCPeriod &lt; 0.0, the instruction sets the appropriate bit in Status, and disables positive and negative PVROC checking. Valid = any float 0.0 Default = 0.0 seconds |
| DevHHLimit | REAL | Deviation high-high alarm limit value, scaled in PV units. Deviation is the difference in value between the process variable (PV) and the setpoint (SP). Deviation alarming alerts the operator to a discrepancy between the process variable and the setpoint value. If DevHHLimit &lt; 0.0, the instruction sets the appropriate bits in Status and sets DevHHLimit = 0.0. Valid = 0.0 to maximum positive float Default = maximum positive float |
| DevHLimit | REAL | Deviation high alarm limit value, scaled in PV units. Deviation is the difference in value between the process variable (PV) and the setpoint (SP). Deviation alarming alerts the operator to a discrepancy between the process variable and the setpoint value. If DevHLimit &lt; 0.0, the instruction sets the appropriate bit in Status and sets DevHLimit = 0.0. Valid = 0.0 to maximum positive float Default = maximum positive float |
| DevLLimit | REAL | Deviation low alarm limit value, scaled in PV units. Deviation is the difference in value between the process variable (PV) and the setpoint (SP). Deviation alarming alerts the operator to a discrepancy between the process variable and the setpoint value. If DevLLimit &lt; 0.0, the instruction sets the appropriate bit in Status and sets DevLLimit = 0.0. Valid = 0.0 to maximum positive float Default = maximum positive float |
| DevLLLimit | REAL | Deviation low-low alarm limit value, scaled in PV units. Deviation is the difference in value between the process variable (PV) and the setpoint (SP). Deviation alarming alerts the operator to a discrepancy between the process variable and the setpoint value. If DevLLLimit &lt; 0.0, the instruction sets the appropriate bit in Status and sets DevLLLimit = 0.0. Valid = 0.0 to maximum positive float Default = maximum positive float |
| DevDeadband | REAL | The deadband value for the Deviation alarm limits, scaled in PV units. Deadband is the delta value between the turn-on and turn-off value for each of the Deviation alarm limits. If DevDeadband &lt; 0.0, the instruction sets the appropriate bit in Status and sets DevDeadband = 0.0. Valid = 0.0 to maximum positive float Default = 0.0 |
| AllowCasRat | BOOL | Allow cascade/ratio mode permissive. Set to true to allow Cascade/Ratio mode to be selected using either ProgCasRatReq or OperCasRatReq. Default is false. |
| ManualAfterInit | BOOL | Manual mode after initialization request. When true, the instruction is placed in Manual mode when CVInitializing is true, unless the current mode is Override or Hand. When ManualAfterInit is false, the instruction’s mode is not changed, unless requested to do so. Default is false. |
| ProgProgReq | BOOL | Program program request. Set to true by the user program to request Program control. Ignored if ProgOperReq is true. Holding this true and ProgOperReq false locks the instruction in Program control. When ProgValueReset is true, the instruction clears this input to false at each execution. Default is false. |
| ProgOperReq | BOOL | Program operator request. Set to true by the user program to request Operator control. Holding this true locks the instruction in Operator control. When ProgValueReset is true, the instruction clears this input to false at each execution. Default is false. |
| ProgCasRatReq | BOOL | Program cascade/ratio mode request. Set to true by the user program to request Cascade/Ratio mode. When ProgValueReset is true, the instruction clears this input to false at each execution. Default is false. |
| ProgAutoReq | BOOL | Program auto mode request. Set to true by the user program to request Auto mode. When ProgValueReset is true, the instruction clears this input to false at each execution. Default is false. |
| ProgManualReq | BOOL | Program manual mode request. Set to true by the user program to request Manual mode. When ProgValueReset is true, the instruction clears this input to false ateach execution. Default is false. |
| ProgOverrideReq | BOOL | Program override mode request. Set to true by the user program to request Override mode. When ProgValueReset is true, the instruction clears this input to false at each execution. Default is false. |
| ProgHandReq | BOOL | Program hand mode request. Set to true by the user program to request Hand mode. This value is usually read as a digital input from a hand/auto station. When ProgValueReset is true, the instruction clears this input to false at each execution. Default is false. |
| OperProgReq | BOOL | Operator program request. Set to true by the operator interface to request Program control. The instruction clears this input to false at each execution. Default is false. |
| OperOperReq | BOOL | Operator operator request. Set to true by the operator interface to request Operator control. The instruction clears this input to false at each execution. Default is false. |
| OperCasRatReq | BOOL | Operator cascade/ratio mode request. Set to true by the operator interface to request Cascade/ Ratio mode. The instruction clears this input to false at each execution. Default is false. |
| OperAutoReq | BOOL | Operator auto mode request. Set to true by the operator interface to request Auto mode. The instruction clears this input to false at each execution. Default is false. |
| OperManualReq | BOOL | Operator manual mode request. Set to true by the operator interface to request Manual mode. The instruction clears this input to false at each execution. Default is false. |
| ProgValueReset | BOOL | Reset program control values. When true, all the program request inputs are cleared to false by the instruction at each execution. When true and in Operator control, the instruction sets SPProgram = SP and CVProgram = CV. Default is false. |
| TimingMode | DINT | Selects timing execution mode. 0 = Periodic mode 1 = Oversample mode 2 = Real time sampling mode For more information about timing modes, see Function Block Attributes. Valid = 0 to 2 Default = 0 |
| OversampleDT | REAL | Execution time for oversample mode. Valid = 0 to 4194.303 seconds Default = 0 |
| RTSTime | DINT | Module update period for real time sampling mode Valid = 1 to 32,767ms Default = 1 |
| RTSTimeStamp | DINT | Module time stamp value for real time sampling mode. Valid = 0 to 32,767ms Default = 0 |
| AtuneAcquire | BOOL | Acquire PIDE AtuneData request. Default is false. |
| AtuneStart | BOOL | Start Autotune request. Default is false. |
| AtuneUseGains | BOOL | Use Autotune gains request. Default is false. |
| AtuneAbort | BOOL | Abort Autotune request. Default is false. |
| AtuneUnacquire | BOOL | Unacquire PIDE AtuneData request. Default is false. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| PV | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| PVFault | input | read | source-label | not stated | Default is false = "good health" | — |
| PVEUMax | input | read | source-label | not stated | Default = 100.0 | Valid = PVEUMin &lt; PVEUMax maximum positive float Default = 100.0 |
| PVEUMin | input | read | source-label | not stated | Default = 0.0 | Valid = maximum negative float PVEUMin &lt; PVEUMax Default = 0.0 |
| SPProg | input | read | source-label | not stated | Default = 0.0 | Valid = SPLLimit to SPHLimit Default = 0.0 |
| SPOper | input | read | source-label | not stated | Default = 0.0 | Valid = SPLLimit to SPHLimit Default = 0.0 |
| SPCascade | input | read | source-label | not stated | Default = 0.0 | Valid = SPLLimit to SPHLimit Default = 0.0 |
| SPHLimit | input | read | source-label | not stated | Default = 100.0 | Valid = SPLLimit to PVEUMax Default = 100.0 |
| SPLLimit | input | read | source-label | not stated | Default = 0.0 | Valid = PVEUMin to SPHLimit Default = 0.0 |
| UseRatio | input | read | source-label | not stated | Default is false. | — |
| RatioProg | input | read | source-label | not stated | Default = 1.0 | Valid = RatioLLimit to RatioHLimit Default = 1.0 |
| RatioOper | input | read | source-label | not stated | Default = 1.0 | Valid = RatioLLimit to RatioHLimit Default = 1.0 |
| RatioHLimit | input | read | source-label | not stated | Default = 1.0 | Valid = RatioLLimit to maximum positive float Default = 1.0 |
| RatioLLimit | input | read | source-label | not stated | Default = 1.0 | Valid = 0.0 to RatioHLimit Default = 1.0 |
| CVFault | input | read | source-label | not stated | Default is false = "good health" | — |
| CVInitReq | input | read | source-label | not stated | Default is false. | — |
| CVInitValue | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| CVProg | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 to 100.0 Default = 0.0 |
| CVOper | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 to 100.0 Default = 0.0 |
| CVOverride | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 to 100.0 Default = 0.0 |
| CVPrevious | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 to 100.0 Default = 0.0 |
| CVSetPrevious | input | read | source-label | not stated | Default is false. | — |
| CVManLimiting | input | read | source-label | not stated | Default is false. | — |
| CVEUMax | input | read | source-label | not stated | Default = 100.0 | Valid = any float Default = 100.0 |
| CVEUMin | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| CVHLimit | input | read | source-label | not stated | Default = 100.0 | Valid = CVLLimit &lt; CVHLimit 100.0 Default = 100.0 |
| CVLLimit | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 CVLLimit &lt; CVHLimit Default = 0.0 |
| CVROCLimit | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 to maximum positive float Default = 0.0 |
| FF | input | read | source-label | not stated | Default = 0.0 | Valid = -100.0 to 100.0 Default = 0.0 |
| FFPrevious | input | read | source-label | not stated | Default - 0.0 | Valid = -100.0 to 100.0 Default - 0.0 |
| FFSetPrevious | input | read | source-label | not stated | Default is false. | — |
| HandFB | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 to 100.0 Default = 0.0 |
| HandFBFault | input | read | source-label | not stated | Default is false = "good health" | — |
| WindupHIn | input | read | source-label | not stated | Default is false. | — |
| WindupLIn | input | read | source-label | not stated | Default is false. | — |
| ControlAction | input | read | source-label | not stated | Default is false. | — |
| DependIndepend | input | read | source-label | not stated | Default is false. | — |
| PGain | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 to maximum positive float Default = 0.0 |
| IGain | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 to maximum positive float Default = 0.0 |
| DGain | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 to maximum positive float Default = 0.0 |
| PVEProportional | input | read | source-label | not stated | Default is false. | — |
| PVEDerivative | input | read | source-label | not stated | Default is true. | — |
| DSmoothing | input | read | source-label | not stated | Default is false. | — |
| PVTracking | input | read | source-label | not stated | Default is false. | — |
| ZCDeadband | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 to maximum positive float Default = 0.0 |
| ZCOff | input | read | source-label | not stated | Default is false. | — |
| PVHHLimit | input | read | source-label | not stated | Default = maximum positive float | Valid = any float Default = maximum positive float |
| PVHLimit | input | read | source-label | not stated | Default = maximum positive float | Valid = any float Default = maximum positive float |
| PVLLimit | input | read | source-label | not stated | Default = maximum negative float | Valid = any float Default = maximum negative float |
| PVLLLimit | input | read | source-label | not stated | Default = maximum negative float | Valid = any float Default = maximum negative float |
| PVDeadband | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 to maximum positive float Default = 0.0 |
| PVROCPosLimit | input | read | source-label | not stated | Default = 0.0 PV/second | Valid = 0.0 to maximum positive float Default = 0.0 PV/second |
| PVROCNegLimit | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 to maximum positive float Default = 0.0 |
| PVROCPeriod | input | read | source-label | not stated | Default = 0.0 seconds | Valid = any float 0.0 Default = 0.0 seconds |
| DevHHLimit | input | read | source-label | not stated | Default = maximum positive float | Valid = 0.0 to maximum positive float Default = maximum positive float |
| DevHLimit | input | read | source-label | not stated | Default = maximum positive float | Valid = 0.0 to maximum positive float Default = maximum positive float |
| DevLLimit | input | read | source-label | not stated | Default = maximum positive float | Valid = 0.0 to maximum positive float Default = maximum positive float |
| DevLLLimit | input | read | source-label | not stated | Default = maximum positive float | Valid = 0.0 to maximum positive float Default = maximum positive float |
| DevDeadband | input | read | source-label | not stated | Default = 0.0 | Valid = 0.0 to maximum positive float Default = 0.0 |
| AllowCasRat | input | read | source-label | not stated | Default is false. | — |
| ManualAfterInit | input | read | source-label | not stated | Default is false. | — |
| ProgProgReq | input | read | source-label | not stated | Default is false. | — |
| ProgOperReq | input | read | source-label | not stated | Default is false. | — |
| ProgCasRatReq | input | read | source-label | not stated | Default is false. | — |
| ProgAutoReq | input | read | source-label | not stated | Default is false. | — |
| ProgManualReq | input | read | source-label | not stated | Default is false. | — |
| ProgOverrideReq | input | read | source-label | not stated | Default is false. | — |
| ProgHandReq | input | read | source-label | not stated | Default is false. | — |
| OperProgReq | input | read | source-label | not stated | Default is false. | — |
| OperOperReq | input | read | source-label | not stated | Default is false. | — |
| OperCasRatReq | input | read | source-label | not stated | Default is false. | — |
| OperAutoReq | input | read | source-label | not stated | Default is false. | — |
| OperManualReq | input | read | source-label | not stated | Default is false. | — |
| ProgValueReset | input | read | source-label | not stated | Default is false. | — |
| TimingMode | input | read | source-label | not stated | Default = 0 | Valid = 0 to 2 Default = 0 |
| OversampleDT | input | read | source-label | not stated | Default = 0 | Valid = 0 to 4194.303 seconds Default = 0 |
| RTSTime | input | read | source-label | not stated | Default = 1 | Valid = 1 to 32,767ms Default = 1 |
| RTSTimeStamp | input | read | source-label | not stated | Default = 0 | Valid = 0 to 32,767ms Default = 0 |
| AtuneAcquire | input | read | source-label | not stated | Default is false. | — |
| AtuneStart | input | read | source-label | not stated | Default is false. | — |
| AtuneUseGains | input | read | source-label | not stated | Default is false. | — |
| AtuneAbort | input | read | source-label | not stated | Default is false. | — |
| AtuneUnacquire | input | read | source-label | not stated | Default is false. | — |

<a id="table-4"></a>

### PIDE Structure — members (table-4)

Language: ST; form: instruction; instruction: PIDE; structure: PIDE.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. Cleared to false if CVEU overflows. |
| CVEU | REAL | Scaled control variable output. Scaled using CVEUMax and CVEUMin, where CVEUMax corresponds to 100 percent and CVEUMin corresponds to 0 percent. This output typically controls an analog output module or a secondary loop. CVEU = (CV x CVEUSpan / 100) + CVEUMin CVEU span calculation: CVEUSpan = (CVEUMax - CVEUMin) |
| CV | REAL | Control variable output. This value is expressed as 0 to 100 percent. CV is limited by CVHLimit and CVLLimit when in auto or cascade/ratio mode or manual mode if CVManLimiting is true. Otherwise this value is limited by 0 and 100 percent. |
| CVInitializing | BOOL | Initialization mode indicator. CVInitializing is set to true when CVInitReq is true, during instruction first scan, and on a true to false transition of CVHealth (bad to good). CVInitializing is cleared to false after the instruction has been initialized and CVInitReq is false. |
| CVHAlarm | BOOL | CV high alarm indicator. Set to true when the calculated value of CV &gt; 100 or CVHLimit. |
| CVLAlarm | BOOL | CV low alarm indicator. Set to true when the calculated value of CV &lt; 0 or CVLLimit. |
| CVROCAlarm | BOOL | CV rate of change alarm indicator. Set to true when the calculated rate of change for CV exceeds CVROCLimit. |
| SP | REAL | Current setpoint value. The value of SP is used to control CV when in Auto or Cascade/ Ratio mode. |
| SPPercent | REAL | The value of SP expressed in percent of span of PV. SPPercent = ((SP - PVEUMin) x 100) / PVSpan PV Span calculation: PVSpan = (PVEUMax - PVEUMin) |
| SPHAlarm | BOOL | SP high alarm indicator. Set to true when the SP &gt; SPHLimit. |
| SPLAlarm | BOOL | SP low alarm indicator. Set to true when the SP &lt; SPLLimit. |
| PVPercent | REAL | PV expressed in percent of span. PVPercent = ((PV- PVEUMin) x 100) / PVSpan PV Span calculation: PVSpan = (PVEUMax - PVEUMin) |
| E | REAL | Process error. Difference between SP and PV, scaled in PV units. |
| EPercent | REAL | The error expressed as a percent of span. |
| InitPrimary | BOOL | Initialize primary loop command. Set to true when not in Cascade/Ratio mode or when CVInitializing is true. This signal is normally used by the CVInitReq input of a primary PID loop. |
| WindupHOut | BOOL | Windup high indicator. Set to true when CV high or CV low limit (depending on the control action) or SP high limit has been reached. This signal is typically used by the WindupHIn input to prevent the windup of the CV output on a primary loop. |
| WindupLOut | BOOL | Windup low indicator. Set to true when CV high or CV low limit (depending on the control action) or SP low limit has been reached. This signal is typically used by the WindupLIn input to prevent the windup of the CV output on a primary loop. |
| Ratio | REAL | Current ratio multiplier. |
| RatioHAlarm | BOOL | Ratio high alarm indicator. Set to true when Ratio &gt; RatioHLimit. |
| RatioLAlarm | BOOL | Ratio low alarm indicator. Set to true when Ratio &lt; RatioLLimit. |
| ZCDeadbandOn | BOOL | Zero crossing deadband indicator. When true the value of CV does not change. If ZCOff is true, then ZCDeadbandOn is set to true when \| E \| is within the ZCDeadband range. If ZCOff is false, then ZCDeadbandOn is set to true when \| E \| crosses zero and remains within the ZCDeadband range. ZCDeadbandOn is cleared to false when \| E \| exceeds the deadband range or when ZCDeadband = 0. |
| PVHHAlarm | BOOL | PV high-high alarm indicator. Set to true when PV PVHHLimit. Cleared to false when PV &lt; (PVHHLimit - PVDeadband) |
| PVHAlarm | BOOL | PV high alarm indicator. Set to true when PV PVHLimit. Cleared to false when PV &lt; (PVHLimit - PVDeadband) |
| PVLAlarm | BOOL | PV low alarm indicator. Set to true when PV PVLLimit. Cleared to false when PV &gt; (PVLLimit + PVDeadband) |
| PVLLAlarm | BOOL | PV low-low alarm indicator. Set to true when PV PVLLLimit. Cleared to false when PV &gt; (PVLLLimit + PVDeadband) |
| PVROCPosAlarm | BOOL | PV positive rate-of-change alarm indicator. Set to true when calculated PV rate-of-change PVROCPosLimit. |
| PVROCNegAlarm | BOOL | PV negative rate-of-change alarm indicator. Set to true when calculated PV rate-of-change (PVROCNegLimit x -1). |
| DevHHAlarm | BOOL | Deviation high-high alarm indicator. Set to true when PV (SP + DevHHLimit). Cleared to false when PV &lt; (SP + DevHHLimit - DevDeadband) |
| DevHAlarm | BOOL | Deviation high alarm indicator. Set to true when PV (SP + DevHLimit). Cleared to false when PV &lt; (SP + DevHLimit - DevDeadband) |
| DevLAlarm | BOOL | Deviation low alarm indicator. Set to true when PV (SP - DevLLimit). Cleared to false when PV &gt; (SP - DevLLimit + DevDeadband) |
| DevLLAlarm | BOOL | Deviation low-low alarm indicator. Set to true when PV (SP - DevLLLimit). Cleared to false when PV &gt; (SP - DevLLLimit + DevDeadband) |
| ProgOper | BOOL | Program/operator control indicator. Set to true when in Program control. Cleared to false when in Operator control. |
| CasRat | BOOL | Cascade/ratio mode indicator. Set to true when in the Cascade/Ratio mode. |
| Auto | BOOL | Auto mode indicator. Set to true when in the Auto mode. |
| Manual | BOOL | Manual mode indicator. Set to true when in the Manual mode. |
| Override | BOOL | Override mode indicator. Set to true when in the Override mode. |
| Hand | BOOL | Hand mode indicator. Set to true when in the Hand mode. |
| DeltaT | REAL | Elapsed time between updates. This is the elapsed time in seconds used by the control algorithm to calculate the process output. |
| AtuneReady | BOOL | Set to true when the specified AtuneData has been acquired by the PIDE instruction. |
| AtuneOn | BOOL | Set to true when auto tuning has been initiated. |
| AtuneDone | BOOL | Set to true when auto tuning has completed. |
| AtuneAborted | BOOL | Set to true when auto tuning has been aborted by the user or due to errors that occurred during the auto tuning operation. |
| AtuneBusy | BOOL | Set to true when the specified AtuneData could not be acquired because it is currently acquired by another PIDE instruction. |
| Status1 | DINT | Status of the function block. |
| InstructFault (Status1.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| PVFaulted (Status1.1) | BOOL | Process variable (PV) health bad. |
| CVFaulted (Status1.2) | BOOL | Control variable (CV) health bad. |
| HandFBFaulted (Status1.3) | BOOL | HandFB value health bad. |
| PVSpanInv (Status1.4) | BOOL | Invalid span of PV. PVEUMax £ PVEUMin. |
| SPProgInv (Status1.5) | BOOL | SPProg &lt; SPLLimit or SPProg &gt; SPHLimit. The instruction uses the limited value for SP. |
| SPOperInv (Status1.6) | BOOL | SPOper &lt; SPLLimit or SPOper &gt; SPHLimit. The instruction uses the limited value for SP. |
| SPCascadeInv (Status1.7) | BOOL | SPCascade &lt; SPLLimit or SPCascade &gt; SPHLimit. The instruction uses the limited value for SP. |
| SPLimitsInv (Status1.8) | BOOL | Limits invalid: SPLLimit &lt; PVEUMin, SPHLimit &gt; PVEUMax, or SPHLimit &lt; SPLLimit. If SPHLimit &lt; SPLLimit, the instruction limits the value using SPLLimit |
| RatioProgInv (Status1.9) | BOOL | RatioProg &lt; RatioLLimit or RatioProg &gt; RatioHLimit. The instruction limits the value for Ratio. |
| RatioOperInv (Status1.10) | BOOL | RatioOper &lt; RatioLLimit or RatioOper &gt; RatioHLimit. The instruction limits the value for Ratio. |
| RatioLimitsInv (Status1.11) | BOOL | RatioLLimit &lt; 0 or RatioHLimit &lt; RatioLLimit. |
| CVProgInv (Status1.12) | BOOL | CVProg &lt; 0 or CVProg &gt; 100, or CVProg &lt; CVLLimit or CVProg &gt; CVHLimit when CVManLimiting is true. The instruction limits the value for CV. |
| CVOperInv (Status1.13) | BOOL | CVOper &lt; 0 or CVOper &gt; 100, or CVOper &lt; CVLLimit or CVOper &gt; CVHLimit when CVManLimiting is true. The instruction limits the value for CV. |
| CVOverrideInv (Status1.14) | BOOL | CVOverride &lt; 0 or CVOverride &gt; 100. The instruction limits the value for CV. |
| CVPreviousInv (Status1.15) | BOOL | CVPrevious &lt; 0 or CVPrevious &gt; 100, or CVPrevious &lt; CVLLimit or CVPrevious &gt; CVHLimit when in Auto or Cascade/Ratio mode. The instruction limits the value of CVn-1. |
| CVEUSpanInv (Status1.16) | BOOL | Invalid CVEU span. The instruction uses a value of CVEUMax = CVEUMin. |
| CVLimitsInv (Status1.17) | BOOL | CVLLimit &lt; 0, CVHLimit &gt; 100, or CVHLimit &lt; CVLLimit. If CVHLimit &lt; CVLLimit, the instruction limits CV using CVLLimit. |
| CVROCLimitInv (Status1.18) | BOOL | CVROCLimit &lt; 0. The instruction disables ROC limiting. |
| FFInv (Status1.19) | BOOL | FF &lt; -100 or FF &gt; 100. The instruction uses the limited value for FF. |
| FFPreviousInv (Status1.20) | BOOL | FFPrevious &lt; - 100 or FFPrevious &gt; 100. The instruction uses the limited value for FFn-1. |
| HandFBInv (Status1.21) | BOOL | HandFB &lt; 0 or HandFB &gt; 100. The instruction uses the limited value for CV. |
| PGainInv (Status1.22) | BOOL | PGain &lt; 0. The instruction uses a value of PGain = 0. |
| IGainInv (Status1.23) | BOOL | IGain &lt; 0. The instruction uses a value of IGain = 0. |
| DGainInv (Status1.24) | BOOL | DGain &lt; 0. The instruction uses a value of DGain = 0. |
| ZCDeadbandInv (Status1.25) | BOOL | ZCDeadband &lt; 0. The instruction disables zero crossing deadband. |
| PVDeadbandInv (Status1.26) | BOOL | PVDeadband &lt; 0. The instruction limits PVDeadband to zero. |
| PVROCLimitsInv (Status1.27) | BOOL | PVROCPosLimit &lt; 0, PVROCNegLimit &lt; 0, or PVROCPeriod &lt; 0. |
| DevHLLimitsInv (Status1.28) | BOOL | Deviation high-low limits invalid. Low-low limit &lt; 0, low limit &lt; 0, high limit &lt; 0, or high-high limit &lt; 0. The instruction uses 0 for the invalid limit. |
| DevDeadbandInv (Status1.29) | BOOL | Deviation deadband &lt; 0. The instruction uses a value of DevDeadband = 0. |
| Status2 | DINT | Timing status of the function block. |
| TimingModeInv (Status2.27) | BOOL | Invalid TimingMode value. For more information about timing modes, see Function Block Attributes. |
| RTSMissed (Status2.28) | BOOL | Only used in real time sampling mode. Set to true when ABS \| DeltaT - RTSTime \| &gt; 1 (.001 second). |
| RTSTimeInv (Status2.29) | BOOL | Invalid RTSTime value. |
| RTSTimeStampInv (Status2.30) | BOOL | Invalid RTSTimeStamp value. |
| DeltaTInv (Status2.31) | BOOL | Invalid DeltaT value. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| CVEU | output | write | source-label | not stated | — | — |
| CV | output | write | source-label | not stated | — | — |
| CVInitializing | output | write | source-label | not stated | — | — |
| CVHAlarm | output | write | source-label | not stated | — | — |
| CVLAlarm | output | write | source-label | not stated | — | — |
| CVROCAlarm | output | write | source-label | not stated | — | — |
| SP | output | write | source-label | not stated | — | — |
| SPPercent | output | write | source-label | not stated | — | — |
| SPHAlarm | output | write | source-label | not stated | — | — |
| SPLAlarm | output | write | source-label | not stated | — | — |
| PVPercent | output | write | source-label | not stated | — | — |
| E | output | write | source-label | not stated | — | — |
| EPercent | output | write | source-label | not stated | — | — |
| InitPrimary | output | write | source-label | not stated | — | — |
| WindupHOut | output | write | source-label | not stated | — | — |
| WindupLOut | output | write | source-label | not stated | — | — |
| Ratio | output | write | source-label | not stated | — | — |
| RatioHAlarm | output | write | source-label | not stated | — | — |
| RatioLAlarm | output | write | source-label | not stated | — | — |
| ZCDeadbandOn | output | write | source-label | not stated | — | — |
| PVHHAlarm | output | write | source-label | not stated | — | — |
| PVHAlarm | output | write | source-label | not stated | — | — |
| PVLAlarm | output | write | source-label | not stated | — | — |
| PVLLAlarm | output | write | source-label | not stated | — | — |
| PVROCPosAlarm | output | write | source-label | not stated | — | — |
| PVROCNegAlarm | output | write | source-label | not stated | — | — |
| DevHHAlarm | output | write | source-label | not stated | — | — |
| DevHAlarm | output | write | source-label | not stated | — | — |
| DevLAlarm | output | write | source-label | not stated | — | — |
| DevLLAlarm | output | write | source-label | not stated | — | — |
| ProgOper | output | write | source-label | not stated | — | — |
| CasRat | output | write | source-label | not stated | — | — |
| Auto | output | write | source-label | not stated | — | — |
| Manual | output | write | source-label | not stated | — | — |
| Override | output | write | source-label | not stated | — | — |
| Hand | output | write | source-label | not stated | — | — |
| DeltaT | output | write | source-label | not stated | — | — |
| AtuneReady | output | write | source-label | not stated | — | — |
| AtuneOn | output | write | source-label | not stated | — | — |
| AtuneDone | output | write | source-label | not stated | — | — |
| AtuneAborted | output | write | source-label | not stated | — | — |
| AtuneBusy | output | write | source-label | not stated | — | — |
| Status1 | output | write | source-label | not stated | — | — |
| InstructFault (Status1.0) | output | write | source-label | not stated | — | — |
| PVFaulted (Status1.1) | output | write | source-label | not stated | — | — |
| CVFaulted (Status1.2) | output | write | source-label | not stated | — | — |
| HandFBFaulted (Status1.3) | output | write | source-label | not stated | — | — |
| PVSpanInv (Status1.4) | output | write | source-label | not stated | — | — |
| SPProgInv (Status1.5) | output | write | source-label | not stated | — | — |
| SPOperInv (Status1.6) | output | write | source-label | not stated | — | — |
| SPCascadeInv (Status1.7) | output | write | source-label | not stated | — | — |
| SPLimitsInv (Status1.8) | output | write | source-label | not stated | — | — |
| RatioProgInv (Status1.9) | output | write | source-label | not stated | — | — |
| RatioOperInv (Status1.10) | output | write | source-label | not stated | — | — |
| RatioLimitsInv (Status1.11) | output | write | source-label | not stated | — | — |
| CVProgInv (Status1.12) | output | write | source-label | not stated | — | — |
| CVOperInv (Status1.13) | output | write | source-label | not stated | — | — |
| CVOverrideInv (Status1.14) | output | write | source-label | not stated | — | — |
| CVPreviousInv (Status1.15) | output | write | source-label | not stated | — | — |
| CVEUSpanInv (Status1.16) | output | write | source-label | not stated | — | — |
| CVLimitsInv (Status1.17) | output | write | source-label | not stated | — | — |
| CVROCLimitInv (Status1.18) | output | write | source-label | not stated | — | — |
| FFInv (Status1.19) | output | write | source-label | not stated | — | — |
| FFPreviousInv (Status1.20) | output | write | source-label | not stated | — | — |
| HandFBInv (Status1.21) | output | write | source-label | not stated | — | — |
| PGainInv (Status1.22) | output | write | source-label | not stated | — | — |
| IGainInv (Status1.23) | output | write | source-label | not stated | — | — |
| DGainInv (Status1.24) | output | write | source-label | not stated | — | — |
| ZCDeadbandInv (Status1.25) | output | write | source-label | not stated | — | — |
| PVDeadbandInv (Status1.26) | output | write | source-label | not stated | — | — |
| PVROCLimitsInv (Status1.27) | output | write | source-label | not stated | — | — |
| DevHLLimitsInv (Status1.28) | output | write | source-label | not stated | — | — |
| DevDeadbandInv (Status1.29) | output | write | source-label | not stated | — | — |
| Status2 | output | write | source-label | not stated | — | — |
| TimingModeInv (Status2.27) | output | write | source-label | not stated | — | — |
| RTSMissed (Status2.28) | output | write | source-label | not stated | — | — |
| RTSTimeInv (Status2.29) | output | write | source-label | not stated | — | — |
| RTSTimeStampInv (Status2.30) | output | write | source-label | not stated | — | — |
| DeltaTInv (Status2.31) | output | write | source-label | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14799.htm` — SHA-256 `fdd22a1faa8a2581df505abde9392167e4fbb57c09f7290b60d6f34681c93f98`
  - Instruction Set → Process Control Instructions → Enhanced PID (PIDE)
- `19281.htm` — SHA-256 `cef716a724349a89157df67c484e19112e2f363a5aee3a72580607fcf59d352e`
  - Instruction Set → Process Control Instructions → Enhanced PID (PIDE)
