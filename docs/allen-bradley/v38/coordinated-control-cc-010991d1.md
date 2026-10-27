# Coordinated Control (CC)

Logix Designer v38 · instruction

The Coordinated Control (CC) instruction controls a single process variable by manipulating as many as three different control variables.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available in ladder diagram logic. |
| FBD | documented | Function Block |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction |  |  |
| FBD | unspecified | table-2, table-5 | table-3, table-4 |
| ST | instruction | table-1 |  |

## Source syntax

**ST**

```text
CC(CC_tag);
```

| CC argument | Position | Matching source fields |
| --- | --- | --- |
| CC_tag | 1 | table-1 row 1; table-2 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Structured Text — operands (table-1)

Language: ST; form: instruction; instruction: CC.

| Operands | Type | Format | Description |
| --- | --- | --- | --- |
| CC tag | COORDINATED_ CONTROL | structure | CC Structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| CC tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Function Block — operands (table-2)

Language: FBD; form: unspecified; instruction: CC.

| Operands | Type | Format | Description |
| --- | --- | --- | --- |
| CC tag | COORDINATED CONTROL | structure | CC Structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| CC tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Structure — members (table-3)

Language: FBD; form: unspecified; instruction: CC.

| Input Parameters | Data Type | Description | Valid and Default Values |
| --- | --- | --- | --- |
| EnableIn | BOOL | Enable Input. If False, the function block will not execute and outputs are not updated. | Default=TRUE |
| PV | REAL | Scaled process variable input. This value is typically read from an analog input module. | Valid = any float Default = 0.0 |
| PVFault | BOOL | PV bad health indicator. If PV is read from an analog input, then PVFault will normally be controlled by the analog input fault status. If PVFault is TRUE, it indicates an error on the input module, set bit in Status. | FALSE = Good Health Default = FALSE |
| PVEUMax | REAL | Maximum scaled value for PV. The value of PV and SP that corresponds to 100% span of the Process Variable. If PVEUMax ≤ PVEUMin, set bit in Status. | Valid = PVEUMin &lt; PVEUMax ≤ maximum positive float Default = 100.0 |
| PVEUMin | REAL | Minimum scaled value for PV. The value of PV and SP that corresponds to 0% span of the Process Variable. If PVEUMax ≤ PVEUMin, set bit in Status. | Valid = maximum negative float ≤ PVEUMin &lt; PVEUMax Default = 0.0 |
| SPProg | REAL | SP Program value, scaled in PV units. SP is set to this value when the instruction is in Program control. | Valid = SPLLimit to SPHLimit Default = 0.0 |
| SPOper | REAL | SP Operator value, scaled in PV units. SP set to this value when in Operator control. If value of SPProg or SPOper &lt; SPLLimit or &gt; SPHLimit, set bit in Status and limit value used for SP. | Valid = SPLLimit to SPHLimit Default = 0.0 |
| SPHLimit | REAL | SP high limit value, scaled in PV units. If SPHLimit &lt; SPLLimit or SPHLimit &gt; PVEUMax, set bit in Status. | Valid = SPLLimit to PVEUMax Default = 100.0 |
| SPLLimit | REAL | SP low limit value, scaled in PV units. If SPLLimit &lt; PVEUMin, or SPHLimit &lt; SPLLimit, set bit in Status and limit SP by using the value of SPLLimit. | Valid = PVEUMin to SPHLimit Default = 0.0 |
| CV1Fault | BOOL | Control variable 1 bad health indicator. If CV1EU controls an analog output, then CV1Fault will normally come from the analog output's fault status. If CV1Fault is TRUE, it indicates an error on the output module, set bit in Status. | Default = FALSE FALSE = Good Health |
| CV2Fault | BOOL | Control variable 2 bad health indicator. If CV2EU controls an analog output, then CV2Fault will normally come from the analog output's fault status. If CV2Fault is TRUE, it indicates an error on the output module, set bit in Status. | Default = FALSE FALSE = Good Health |
| CV3Fault | BOOL | Control variable 3 bad health indicator. If CV3EU controls an analog output, then CV3Fault will normally come from the analog output's fault status. If CV3Fault is TRUE, it indicates an error on the output module, set bit in Status. | Default = FALSE FALSE = Good Health |
| CV1InitReq | BOOL | CV1 initialization request. While TRUE, set CV1EU to the value of CV1InitValue. This signal will normally be controlled by the In Hold status on the analog output module controlled by CV1EU or from the InitPrimary output of a secondary loop. | Default = FALSE |
| CV2InitReq | BOOL | CV2 initialization request. While TRUE, set CV2EU to the value of CV2InitValue. This signal will normally be controlled by the In Hold status on the analog output module controlled by CV2EU or from the InitPrimary output of a secondary loop. | Default = FALSE |
| CV3InitReq | BOOL | CV3 initialization request. While TRUE, set CV3EU to the value of CV3InitValue. This signal will normally be controlled by the In Hold status on the analog output module controlled by CV32EU or from the InitPrimary output of a secondary loop. | Default = FALSE |
| CV1InitValue | REAL | CV1EU initialization value, scaled in CV1EU units. When CV1Initializing is TRUE set CV1EU equal to CV1InitValue and CV1 to the corresponding percentage value. CV1InitValue will normally come from the feedback of the analog output controlled by CV1EU or from the setpoint of a secondary loop. The instruction initialization is disabled when CVFaulted or CVEUSpanInv are TRUE. | Valid = any float Default = 0.0 |
| CV2InitValue | REAL | CV2EU initialization value, scaled in CV2EU units. When CV2Initializing is TRUE set CV2EU equal to CV2InitValue and CV2 to the corresponding percentage value. CV2InitValue will normally come from the feedback of the analog output controlled by CV2EU or from the setpoint of a secondary loop. The instruction initialization is disabled when CVFaulted or CVEUSpanInv are TRUE. | Valid = any float Default = 0.0 |
| CV3InitValue | REAL | CV3EU initialization value, scaled in CV3EU units. When CV3Initializing is TRUE set CV3EU equal to CV3InitValue and CV3 to the corresponding percentage value. CV3InitValue will normally come from the feedback of the analog output controlled by CV3EU or from the setpoint of a secondary loop. The instruction initialization is disabled when CVFaulted or CVEUSpanInv are TRUE. | Valid = any float Default = 0.0 |
| CV1Prog | REAL | CV1 Program-Manual value. CV1 is set to this value when in Program control and Manual mode. | Valid = 0.0 through 100.0 Default = 0.0 |
| CV2Prog | REAL | CV2 Program-Manual value. CV2 is set to this value when in Program control and Manual mode. | Valid = 0.0…100.0 Default = 0.0 |
| CV3Prog | REAL | CV3 Program-Manual value. CV3 is set to this value when in Program control and Manual mode. | Valid = 0.0…100.0 Default = 0.0 |
| CV1Oper | REAL | CV1 Operator-Manual value. CV1 is set to this value when in Operator control and Manual mode. If not Operator-Manual mode, set CV1Oper to the value of CV1 at the end of each function block execution. If value of CV1Oper &lt; 0 or &gt; 100, or &lt; CV1LLimit or &gt; CV1HLimit when CVManLimiting is TRUE, set unique Status bit and limit value used for CV. | Valid = 0.0…100.0 Default = 0.0 |
| CV2Oper | REAL | CV2 Operator-Manual value. CV2 is set to this value when in Operator control and Manual mode. If not Operator-Manual mode, set CV2Oper to the value of CV2 at the end of each function block execution. If value of CV2Oper &lt; 0 or &gt; 100, or &lt; CV2LLimit or &gt; CV2HLimit when CVManLimiting is TRUE, set unique Status bit and limit value used for CV. | Valid = 0.0…100.0 Default = 0.0 |
| CV3Oper | REAL | CV3 Operator-Manual value. CV3 is set to this value when in Operator control and Manual mode. If not Operator-Manual mode, set CV3Oper to the value of CV3 at the end of each function block execution. If value of CV3Oper &lt; 0 or &gt; 100, or &lt; CV3LLimit or &gt; CV3HLimit when CVManLimiting is TRUE, set unique Status bit and limit value used for CV. | Valid = 0.0…100.0 Default = 0.0 |
| CV1OverrideValue | REAL | CV1 Override value. CV1 set to this value when in Override mode. This value should correspond to a safe state output of the loop. If value of CV1OverrideValue &lt; 0 or &gt;100, set unique Status bit and limit value used for CV. | Valid = 0.0…100.0 Default = 0.0 |
| CV2OverrideValue | REAL | CV2 Override value. CV2 set to this value when in Override mode. This value should correspond to a safe state output of the loop. If value of CV2OverrideValue &lt; 0 or &gt;100, set unique Status bit and limit value used for CV. | Valid = 0.0…100.0 Default = 0.0 |
| CV3OverrideValue | REAL | CV3 Override value. CV3 set to this value when in Override mode. This value should correspond to a safe state output of the loop. If value of CV3OverrideValue &lt; 0 or &gt;100, set unique Status bit and limit value used for CV. | Valid = 0.0…100.0 Default = 0.0 |
| CV1TrackValue | REAL | CV1 track value. When CVTrackReq is enabled and the CC function block is in Manual mode, the CV1TrackValue will be ignored, and the CC internal model will update its historical data with the CV1Oper or CV1Prog value. When CVTrackReq is enabled and the CC function block is in Auto, the internal model will update its historical data based on the value of CV1TrackValue. The CV1 in this case will be allowed to move as if the CC function block was still controlling the process. This is useful in multiloop selection schemes where you want the CC function block to follow the output of a different controlling algorithm, where you would connect the output of the controlling algorithm into the CV1TrackValue. | Valid = 0.0…100.0 Default = 0.0 |
| CV2TrackValue | REAL | CV2 track value. When CVTrackReq is enabled and the CC function block is in Manual mode, the CV2TrackValue will be ignored, and the CC internal model will update its historical data with the CV2Oper or CV2Prog value. When CVTrackReq is enabled and the CC function block is in Auto, the internal model will update its historical data based on the value of CV2TrackValue. The CV2 in this case will be allowed to move as if the CC function block was still controlling the process. This is useful in multiloop selection schemes where you want the CC function block to follow the output of a different controlling algorithm, where you would connect the output of the controlling algorithm into the CV2TrackValue. | Valid = 0.0…100.0 Default = 0.0 |
| CV3TrackValue | REAL | CV3 track value. When CVTrackReq is enabled and the CC function block is in Manual mode, the CV3TrackValue will be ignored, and the CC internal model will update its historical data with the CV3Oper or CV3Prog value. When CVTrackReq is enabled and the CC function block is in Auto, the internal model will update its historical data based on the value of CV3TrackValue. The CV3 in this case will be allowed to move as if the CC function block was still controlling the process. This is useful in multiloop selection schemes where you want the CC function block to follow the output of a different controlling algorithm, where you would connect the output of the controlling algorithm into the CV3TrackValue. | Valid = 0.0…100.0 Default = 0.0 |
| CVManLimiting | BOOL | Limit CV(n), where (n) can be 1, 2, or 3, in Manual mode request. If Manual mode and CVManLimiting is TRUE, CV will be limited by the CV(n)HLimit and CV(n)LLimit values. | Default = FALSE |
| CV1EUMax | REAL | Maximum value for CV1EU. The value of CV1EU that corresponds to 100% CV1. If CV1EUMax = CV1EUMin, set bit in Status. | Valid = any float Default = 100.0 |
| CV2EUMax | REAL | Maximum value for CV2EU. The value of CV2EU that corresponds to 100% CV2. If CV2EUMax = CV2EUMin, set bit in Status. | Valid = any float Default = 100.0 |
| CV3EUMax | REAL | Maximum value for CV3EU. The value of CV3EU that corresponds to 100% CV3. If CV3EUMax = CV3EUMin, set bit in Status. | Valid = any float Default = 100.0 |
| CV1EUMin | REAL | Minimum value of CV1EU. The value of CV1EU that corresponds to 0% CV1. If CV1EUMax = CV1EUMin, set bit in Status. | Valid = any float Default = 0.0 |
| CV2EUMin | REAL | Minimum value of CV2EU. The value of CV2EU that corresponds to 0% CV2. If CV2EUMax = CV2EUMin, set bit in Status. | Valid = any float Default = 0.0 |
| CV3EUMin | REAL | Minimum value of CV3EU. The value of CV3EU that corresponds to 0% CV3. If CV3EUMax = CV3EUMin, set bit in Status. | Valid = any float Default = 0.0 |
| CV1HLimit | REAL | CV1 high limit value. This is used to set the CV1HAlarm output. It is also used for limiting CV1 when in Auto mode or in Manual if CVManLimiting is TRUE. If CV1HLimit &gt; 100, if CV1HLimit &lt; CV1LLimit, set bit in Status. If CV1HLimit &lt; CV1LLimit, limit CV1 by using the value of CV1LLimit. | Valid = CV1LLimit &lt; CV1HLimit ≤ 100.0 Default = 100.0 |
| CV2HLimit | REAL | CV2 high limit value. This is used to set the CV2HAlarm output. It is also used for limiting CV2 when in Auto mode or in Manual if CVManLimiting is TRUE. If CV2HLimit &gt; 100, if CV2HLimit &lt; CV2LLimit, set bit in Status. If CV2HLimit &lt; CV2LLimit, limit CV2 by using the value of CV2LLimit. | Valid = CV2LLimit &lt; CV2HLimit ≤ 100.0 Default = 100.0 |
| CV3HLimit | REAL | CV3 high limit value. This is used to set the CV3HAlarm output. It is also used for limiting CV3 when in Auto mode or in Manual if CVManLimiting is TRUE. If CV3HLimit &gt; 100, if CV3HLimit &lt; CV3LLimit, set bit in Status. If CV3HLimit &lt; CV3LLimit, limit CV3 by using the value of CV3LLimit. | Valid = CV3LLimit &lt; CV3HLimit ≤ 100.0 Default = 100.0 |
| CV1LLimit | REAL | CV1 low limit value. This is used to set the CV1LAlarm output. It is also used for limiting CV1 when in Auto mode or in Manual mode if CVManLimiting is TRUE. If CV1LLimit &lt; 0 set bit in Status. If CV1HLimit &lt; CV1LLimit, limit CV by using the value of CV1LLimit. | Valid = 0.0 ≤ CV1LLimit &lt; CV1HLimit Default = 0.0 |
| CV2LLimit | REAL | CV2 low limit value. This is used to set the CV2LAlarm output. It is also used for limiting CV2 when in Auto mode or in Manual mode if CVManLimiting is TRUE. If CV2LLimit &lt; 0 set bit in Status. If CV2HLimit &lt; CV2LLimit, limit CV by using the value of CV2LLimit. | Valid = 0.0 ≤ CV2LLimit &lt; CV1HLimit Default = 0.0 |
| CV3LLimit | REAL | CV3 low limit value. This is used to set the CV3LAlarm output. It is also used for limiting CV3 when in Auto mode or in Manual mode if CVManLimiting is TRUE. If CV3LLimit &lt; 0 set bit in Status. If CV3HLimit &lt; CV3LLimit, limit CV by using the value of CVLLimit. | Valid = 0.0 ≤ CV3LLimit &lt; CV1HLimit Default = 0.0 |
| CV1ROCPosLimit | REAL | CV1 rate of change limit, in percent per second. Rate of change limiting is only used when in Auto mode or in Manual mode if CVManLimiting is TRUE. A value of zero disables CV1 ROC limiting. If value of CV1ROCLimit &lt; 0, set bit in Status and disable CV1 ROC limiting. | Valid = 0.0 to maximum positive float Default = 0.0 |
| CV2ROCPosLimit | REAL | CV2 rate of change limit, in percent per second. Rate of change limiting is only used when in Auto mode or in Manual mode if CVManLimiting is TRUE. A value of zero disables CV2 ROC limiting. If value of CV2ROCLimit &lt; 0, set bit in Status and disable CV2 ROC limiting. | Valid = 0.0 to maximum positive float Default = 0.0 |
| CV3ROCPosLimit | REAL | CV3 rate of change limit, in percent per second. Rate of change limiting is only used when in Auto mode or in Manual mode if CVManLimiting is TRUE. A value of zero disables CV3 ROC limiting. If value of CV3ROCLimit &lt; 0, set bit in Status and disable CV3 ROC limiting. | Valid = 0.0 to maximum positive float Default = 0.0 |
| CV1ROCNegLimit | REAL | CV1 rate of change limit, in percent per second. Rate of change limiting is only used when in Auto mode or in Manual mode if CVManLimiting is TRUE. A value of zero disables CV1 ROC limiting. If value of CV1ROCLimit &lt; 0, set bit in Status and disable CV1 ROC limiting. | Valid = 0.0 to maximum positive float Default = 0.0 |
| CV2ROCNegLimit | REAL | CV2 rate of change limit, in percent per second. Rate of change limiting is only used when in Auto mode or in Manual mode if CVManLimiting is TRUE. A value of zero disables CV2 ROC limiting. If value of CV2ROCLimit &lt; 0, set bit in Status and disable CV2 ROC limiting. | Valid = 0.0 to maximum positive float Default = 0.0 |
| CV3ROCNegLimit | REAL | CV3 rate of change limit, in percent per second. Rate of change limiting is only used when in Auto mode or in Manual mode if CVManLimiting is TRUE. A value of zero disables CV3 ROC limiting. If value of CV3ROCLimit &lt; 0, set bit in Status and disable CV3 ROC limiting. | Valid = 0.0 to maximum positive float Default = 0.0 |
| CV1HandFB | REAL | CV1 HandFeedback value. CV1 set to this value when in Hand mode and CV1HandFBFault is FALSE (good health). This value would typically come from the output of a field mounted hand/auto station and would be used to generate a bumpless transfer out of Hand mode. If value of CV1HandFB &lt; 0 or &gt; 100, set unique Status bit and limit value used for CV1. | Valid = 0.0…100.0 Default = 0.0 |
| CV2HandFB | REAL | CV2 HandFeedback value. CV2 set to this value when in Hand mode and CV2HandFBFault is FALSE (good health). This value would typically come from the output of a field mounted hand/auto station and would be used to generate a bumpless transfer out of Hand mode. If value of CV2HandFB &lt; 0 or &gt; 100, set unique Status bit and limit value used for CV2. | Valid = 0.0…100.0 Default = 0.0 |
| CV3HandFB | REAL | CV3 HandFeedback value. CV3 set to this value when in Hand mode and CV3HandFBFault is FALSE (good health). This value would typically come from the output of a field mounted hand/auto station and would be used to generate a bumpless transfer out of Hand mode. If value of CV3HandFB &lt; 0 or &gt; 100, set unique Status bit and limit value used for CV3. | Valid = 0.0…100.0 Default = 0.0 |
| CV1HandFBFault | BOOL | CV1HandFB value bad health indicator. If the CV1HandFB value is read from an analog input, then CV1HandFBFault will normally be controlled by the status of the analog input channel. If CV1HandFBFault is TRUE, it indicates an error on the input module, set bit in Status. | FALSE = Good Health Default = FALSE |
| CV2HandFBFault | BOOL | CV2HandFB value bad health indicator. If the CV2HandFB value is read from an analog input, then CV2HandFBFault will normally be controlled by the status of the analog input channel. If CV2HandFBFault is TRUE, it indicates an error on the input module, set bit in Status. | FALSE = Good Health Default = FALSE |
| CV3HANDFBFault | BOOL | CV3HandFB value bad health indicator. If the CV3HandFB value is read from an analog input, then CV3HandFBFault will normally be controlled by the status of the analog input channel. If CV3HandFBFault is TRUE, it indicates an error on the input module, set bit in Status. | FALSE = Good Health Default = FALSE |
| CV1Target | REAL | Target value for CV1. | Valid = 0.0…100.0 Default = 0.0 |
| CV2Target | REAL | Target value for CV2. | Valid = 0.0…100.0 Default = 0.0 |
| CV3Target | REAL | Target value for CV3. | Valid = 0.0…100.0 Default = 0.0 |
| CV1WindupHIn | BOOL | CV1Windup high request. When TRUE, CV1 will not be allowed to increase in value. This signal will typically be the CV1WindupHOut output from a secondary loop. | Default = FALSE |
| CV2WindupHIn | BOOL | CV2Windup high request. When TRUE, CV2 will not be allowed to increase in value. This signal will typically be the CV2WindupHOut output from a secondary loop. | Default = FALSE |
| CV3WindupHIn | BOOL | CV3Windup high request. When TRUE, CV3 will not be allowed to increase in value. This signal will typically be the CV3WindupHOut output from a secondary loop. | Default = FALSE |
| CV1WindupLIn | BOOL | CV1 Windup low request. When TRUE, CV1 will not be allowed to decrease in value. This signal will typically be the CV1WindupLOut output from a secondary loop. | Default = FALSE |
| CV2WindupLIn | BOOL | CV2 Windup low request. When TRUE, CV2 will not be allowed to decrease in value. This signal will typically be the CV2WindupLOut output from a secondary loop. | Default = FALSE |
| CV3WindupLIn | BOOL | CV3 Windup low request. When TRUE, CV3 will not be allowed to decrease in value. This signal will typically be the CV3WindupLOut output from a secondary loop. | Default = FALSE |
| GainEUSpan | BOOL | CVxModelGain units can be represented as EU or % of span. Set to interpret ModelGain as EU, reset to interpret ModelGain as % of Span. | Default = 0 |
| CV1ProcessGainSign | BOOL | Used only for Autotuning. Sign of the process gain (Delta PV/Delta CV1). Set to indicate a negative process gain (increase in output causes a decrease in PV). Reset to indicate a positive process gain (increase in output causes an increase in PV). | Default = FALSE |
| CV2ProcessGainSign | BOOL | Used only for Autotuning. Sign of the process gain (Delta PV/Delta CV2). Set to indicate a negative process gain (increase in output causes a decrease in PV). Reset to indicate a positive process gain (increase in output causes an increase in PV). | Default = FALSE |
| CV3ProcessGainSign | BOOL | Used only for Autotuning. Sign of the process gain (Delta PV/Delta CV3). Set to indicate a negative process gain (increase in output causes a decrease in PV). Reset to indicate a positive process gain (increase in output causes an increase in PV). | Default = FALSE |
| ProcessType | DINT | Process type selection (1=Integrating, 0=non-integrating) | Default = 0 |
| CV1ModelGain | REAL | The internal model gain parameter for CV1. Enter a positive or negative gain depending on process direction. | Valid = maximum negative float −&gt; maximum positive float Default = 0.0 |
| CV2ModelGain | REAL | The internal model gain parameter for CV2. Enter a positive or negative gain depending on process direction. | Valid = maximum negative float −&gt; maximum positive float Default = 0.0 |
| CV3ModelGain | REAL | The internal model gain parameter for CV3. Enter a positive or negative gain depending on process direction. | Valid = maximum negative float −&gt; maximum positive float Default = 0.0 |
| CV1ModelTC | REAL | The internal model time constant for CV1 in seconds. | Valid = 0.0 to maximum positive float Default = 0.0 |
| CV2ModelTC | REAL | The internal model time constant for CV2 in seconds. | Valid = 0.0 to maximum positive float Default = 0.0 |
| CV3ModelTC | REAL | The internal model time constant for CV3 in seconds. | Valid = 0.0 to maximum positive float Default = 0.0 |
| CV1ModelDT | REAL | The internal model deadtime for CV1 in seconds. | Valid = 0.0 to maximum positive float Default = 0.0 |
| CV2ModelDT | REAL | The internal model deadtime for CV2 in seconds. | Valid = 0.0 to maximum positive float Default = 0.0 |
| CV3ModelDT | REAL | The internal model deadtime for CV3 in seconds. | Valid = 0.0 to maximum positive float Default = 0.0 |
| CV1RespTC | REAL | The tuning parameter that determines the speed of the control variable action for CV1 in seconds. | Valid = 0.0 to maximum positive float Default = 0.0 |
| CV2RespTC | REAL | The tuning parameter that determines the speed of the control variable action for CV2 in seconds. | Valid = 0.0 to maximum positive float Default = 0.0 |
| CV3RespTC | REAL | The tuning parameter that determines the speed of the control variable action for CV3 in seconds. | Valid = 0.0 to maximum positive float Default = 0.0 |
| Act1stCV | DINT | The first CV to act to compensate for PV-SP deviation. 1=CV1, 2=CV2, 3=CV3 | Valid = 1-3 Default = 1 |
| Act2ndCV | DINT | The second CV to act to compensate for PV-SP deviation. 1=CV1, 2=CV2, 3=CV3 | Valid = 1-3 Default = 2 |
| Act3rdCV | DINT | The third CV to act to compensate for PV-SP deviation. 1=CV1, 2=CV2, 3=CV3 | Valid = 1-3 Default = 3 |
| Target1stCV | DINT | The CV with top priority to be driven to its target value. 1=CV1, 2=CV2, 3=CV3 | Valid = 1-3 Default = 1 |
| Target2ndCV | DINT | The CV with second highest priority to be driven to its target value. 1=CV1, 2=CV2, 3=CV3 | Valid = 1-3 Default = 2 |
| Target3rdCV | DINT | The CV with third highest priority to be driven to its target value. 1=CV1, 2=CV2, 3=CV3 | Valid = 1-3 Default = 3 |
| PVTracking | BOOL | SP track PV request. Set TRUE to enable SP to track PV. Ignored when in Auto modes. SP will only track PV when all three outputs are in manual. As soon as any output returns to Auto, PVTracking stops. | Default = FALSE |
| CVTrackReq | BOOL | CV Track request. Set true to enable CV Tracking when autotune is OFF. Ignored in Hand and Override mode. | Default = FALSE |
| ManualAfterInit | BOOL | Manual mode after initialization request. When TRUE, the appropriate CV(n), where (n) can be 1, 2, or 3, will be placed in Manual mode when CV(n)Initializing is set TRUE unless the current mode is Override or Hand. When ManualAfterInit is FALSE, the CV(n) mode will not be changed. | Default = FALSE |
| ProgProgReq | BOOL | Program Program Request. Set TRUE by the user program to request Program control. Ignored if ProgOperReq is TRUE. Holding this TRUE and ProgOperReq FALSE can be used to lock the function block into program control. When ProgValueReset is TRUE, the function block resets the input to FALSE. | Default = FALSE |
| ProgOperReq | BOOL | Program Operator Request. Set TRUE by the user program to request Operator control. Holding this TRUE can be used to lock the function block into operator control. If value of HandFB &lt; 0 or &gt; 100, set unique Status bit and limit value used for CV. | Default = FALSE |
| ProgCV1AutoReq | BOOL | Program-Auto mode request for CV1. Set TRUE by the user program to request Auto mode. If value of CV1HandFB &lt; 0 or &gt; 100, set unique Status bit and limit value used for CV1. | Default = FALSE |
| ProgCV2AutoReq | BOOL | Program-Auto mode request for CV2. Set TRUE by the user program to request Auto mode. If value of CV2HandFB &lt; 0 or &gt; 100, set unique Status bit and limit value used for CV2. | Default = FALSE |
| ProgCV3AutoReq | BOOL | Program-Auto mode request for CV3. Set TRUE by the user program to request Auto mode. If value of CV3HandFB &lt; 0 or &gt; 100, set unique Status bit and limit value used for CV3. | Default = FALSE |
| ProgCV1ManualReq | BOOL | Program-Manual mode request for CV1. Set TRUE by the user program to request Manual mode. If value of CV1HandFB &lt; 0 or &gt; 100, set unique Status bit and limit value used for CV1. | Default = FALSE |
| ProgCV2ManualReq | BOOL | Program-Manual mode request for CV2. Set TRUE by the user program to request Manual mode. If value of CV2HandFB &lt; 0 or &gt; 100, set unique Status bit and limit value used for CV2. | Default = FALSE |
| ProgCV3ManualReq | BOOL | Program-Manual mode request for CV3. Set TRUE by the user program to request Manual mode. If value of CV3HandFB &lt; 0 or &gt; 100, set unique Status bit and limit value used for CV3. | Default = FALSE |
| ProgCV1OverrideReq | BOOL | Program-Override mode request for CV1. Set TRUE by the user program to request Override mode. If value of CV1HandFB &lt; 0 or &gt; 100, set unique Status bit and limit value used for CV1. | Default = FALSE |
| ProgCV2OverrideReq | BOOL | Program-Override mode request for CV2. Set TRUE by the user program to request Override mode. If value of CV2HandFB &lt; 0 or &gt; 100, set unique Status bit and limit value used for CV2. | Default = FALSE |
| ProgCV3OverrideReq | BOOL | Program-Override mode request for CV3. Set TRUE by the user program to request Override mode. If value of CV3HandFB &lt; 0 or &gt; 100, set unique Status bit and limit value used for CV3. | Default = FALSE |
| ProgCV1HandReq | BOOL | Program-Hand mode request for CV1. Set TRUE by the user program to request Hand mode. This value will usually be read as a digital input from a hand/auto station. | Default = FALSE |
| ProgCV2HandReq | BOOL | Program-Hand mode request for CV2. Set TRUE by the user program to request Hand mode. This value will usually be read as a digital input from a hand/auto station. | Default = FALSE |
| ProgCV3HandReq | BOOL | Program-Hand mode request for CV3. Set TRUE by the user program to request Hand mode. This value will usually be read as a digital input from a hand/auto station. | Default = FALSE |
| OperProgReq | BOOL | Operator Program Request. Set TRUE by the operator interface to request Program control. The function block resets this parameter to FALSE. | Default = FALSE |
| OperOperReq | BOOL | Operator Operator Request. Set TRUE by the operator interface to request Operator control. The function block will reset this parameter to FALSE. | Default = FALSE |
| OperCV1AutoReq | BOOL | Operator-Auto mode request for CV1. Set TRUE by the operator interface to request Auto mode. The function block will reset this parameter to FALSE. | Default = FALSE |
| OperCV2AutoReq | BOOL | Operator-Auto mode request for CV2. Set TRUE by the operator interface to request Auto mode. The function block will reset this parameter to FALSE. | Default = FALSE |
| OperCV3AutoReq | BOOL | Operator-Auto mode request for CV3. Set TRUE by the operator interface to request Auto mode. The function block will reset this parameter to FALSE. | Default = FALSE |
| OperCV1ManualReq | BOOL | Operator-Manual mode request for CV1. Set TRUE by the operator interface to request Manual mode. The function block resets this parameter to FALSE. | Default = FALSE |
| OperCV2ManualReq | BOOL | Operator-Manual mode request for CV2. Set TRUE by the operator interface to request Manual mode. The function block resets this parameter to FALSE. | Default = FALSE |
| OperCV3ManualReq | BOOL | Operator-Manual mode request for CV3. Set TRUE by the operator interface to request Manual mode. The function block resets this parameter to FALSE. | Default = FALSE |
| ProgValueReset | BOOL | Reset Program control values. When TRUE, the Prog_xxx_Req inputs are reset to FALSE. When TRUE and Program control, set SPProg equal to SP and CVxProg equal to CVx. When ProgValueReset is TRUE, the instruction sets this input to FALSE. | Default = FALSE |
| TimingMode | DINT | Selects Time Base Execution mode. Value/Description 0 = Periodic mode 1 = Oversample mode 2 = Real time sampling mode For more information about timing modes, see Function Block Attributes. | Valid = 0…2 Default = 0 |
| OverSampleDT | REAL | Execution time for Oversample mode. | Valid = 0…4194.303 seconds Default = 0 |
| RTSTime | DINT | Module update period for Real Time Sampling mode. | Valid = 1…32,767 1 count = 1 ms |
| RTSTimeStamp | DINT | Module time stamp value for Real Time Sampling mode. | Valid = 0…32,767 (wraps from 32,767…0) 1 count = 1 ms |
| PVTuneLimit | REAL | PV tuning limit scaled in the PV units. When Autotune is running and predicted PV exceeds this limit, the tuning will be aborted. | Valid = any float Default=0 |
| AtuneTimeLimit | REAL | Maximum time for autotune to complete following the CV step change. When autotune exceeds this time, tuning will be aborted. | Valid range: any float &gt; 0. Default = 60 minutes |
| NoiseLevel | DINT | An estimate of the noise level expected on the PV to compensate for it during tuning. The selections are: 0=low, 1=medium, 2=high | Range: 0…2 Default=1 |
| CV1StepSize | REAL | CV1 step size in percent for the tuning step test. Step size is directly added to CV1 subject to high/low limiting. | Range: -100% … 100% Default=10% |
| CV2StepSize | REAL | CV2 step size in percent for the tuning step test. Step size is directly added to CV2 subject to high/low limiting. | Range: -100% … 100% Default=10% |
| CV3StepSize | REAL | CV3 step size in percent for the tuning step test. Step size is directly added to CV3 subject to high/low limiting. | Range: -100% … 100% Default=10% |
| CV1ResponseSpeed | DINT | Desired speed of closed loop response for CV1. Slow response: ResponseSpeed=0 Medium response: ResponseSpeed=1 Fast response: ResponseSpeed=2. If ResponseSpeed is less than 0, Slow response is used. If ResponseSpeed is greater than 2, Fast response is used. | Range: 0…2 Default=1 |
| CV2ResponseSpeed | DINT | Desired speed of closed loop response for CV2. Slow response: ResponseSpeed=0 Medium response: ResponseSpeed=1 Fast response: ResponseSpeed=2. If ResponseSpeed is less than 0, Slow response is used. If ResponseSpeed is greater than 2, Fast response is used. | Range: 0…2 Default=1 |
| CV3ResponseSpeed | DINT | Desired speed of closed loop response for CV3. Slow response: ResponseSpeed=0 Medium response: ResponseSpeed=1 Fast response: ResponseSpeed=2. If ResponseSpeed is less than 0, Slow response is used. If ResponseSpeed is greater than 2, Fast response is used. | Range: 0…2 Default=1 |
| CV1ModelInit | BOOL | Internal model initialization switch for CV1. Refer to topic CC Function Block Model Initialization in CC Function Block Tuning. | Default = FALSE |
| CV2ModelInit | BOOL | Internal model initialization switch for CV2. Refer to topic CC Function Block Model Initialization in CC Function Block Tuning. | Default = FALSE |
| CV3ModelInit | BOOL | Internal model initialization switch for CV3. Refer to topic CC Function Block Model Initialization in CC Function Block Tuning. | Default = FALSE |
| Factor | REAL | Non-integrating model approximation factor. Only used for integrating process types. | Default = 100 |
| AtuneCV1Start | BOOL | Start Autotune request for CV1. Set True to initiate auto tuning of the CV1 output. Ignored when CV1 is not in Manual mode. The function block resets the input to FALSE. | Default = FALSE |
| AtuneCV2Start | BOOL | Start Autotune request for CV2. Set True to initiate auto tuning of the CV2 output. Ignored when CV2 is not in Manual mode. The function block resets the input to FALSE. | Default = FALSE |
| AtuneCV3Start | BOOL | Start Autotune request for CV3. Set True to initiate auto tuning of the CV3 output. Ignored when CV3 is not in Manual mode. The function block resets the input to FALSE. | Default = FALSE |
| AtuneCV1UseModel | BOOL | Use Autotune model request for CV1. Set True to replace the current model parameters with the calculated Autotune model parameters. The function block resets the input parameter to FALSE. | Default = FALSE |
| AtuneCV2UseModel | BOOL | Use Autotune model request for CV2. Set True to replace the current model parameters with the calculated Autotune model parameters. The function block resets the input parameter to FALSE. | Default = FALSE |
| AtuneCV3UseModel | BOOL | Use Autotune model request for CV3. Set True to replace the current model parameters with the calculated Autotune model parameters. The function block resets the input parameter to FALSE. | Default = FALSE |
| AtuneCV1Abort | BOOL | Abort Autotune request for CV1. Set True to abort the auto tuning of CV1 output. The function block resets input parameter to FALSE. | Default = FALSE |
| AtuneCV2Abort | BOOL | Abort Autotune request for CV2. Set True to abort the auto tuning of CV2 output. The function block resets input parameter to FALSE. | Default = FALSE |
| AtuneCV3Abort | BOOL | Abort Autotune request for CV3. Set True to abort the auto tuning of CV3 output. The function block resets input parameter to FALSE. | Default = FALSE |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | — | — |
| PV | input | read | source-label | not stated | — | — |
| PVFault | input | read | source-label | not stated | — | — |
| PVEUMax | input | read | source-label | not stated | — | — |
| PVEUMin | input | read | source-label | not stated | — | — |
| SPProg | input | read | source-label | not stated | — | — |
| SPOper | input | read | source-label | not stated | — | — |
| SPHLimit | input | read | source-label | not stated | — | — |
| SPLLimit | input | read | source-label | not stated | — | — |
| CV1Fault | input | read | source-label | not stated | — | — |
| CV2Fault | input | read | source-label | not stated | — | — |
| CV3Fault | input | read | source-label | not stated | — | — |
| CV1InitReq | input | read | source-label | not stated | — | — |
| CV2InitReq | input | read | source-label | not stated | — | — |
| CV3InitReq | input | read | source-label | not stated | — | — |
| CV1InitValue | input | read | source-label | not stated | — | — |
| CV2InitValue | input | read | source-label | not stated | — | — |
| CV3InitValue | input | read | source-label | not stated | — | — |
| CV1Prog | input | read | source-label | not stated | — | — |
| CV2Prog | input | read | source-label | not stated | — | — |
| CV3Prog | input | read | source-label | not stated | — | — |
| CV1Oper | input | read | source-label | not stated | — | — |
| CV2Oper | input | read | source-label | not stated | — | — |
| CV3Oper | input | read | source-label | not stated | — | — |
| CV1OverrideValue | input | read | source-label | not stated | — | — |
| CV2OverrideValue | input | read | source-label | not stated | — | — |
| CV3OverrideValue | input | read | source-label | not stated | — | — |
| CV1TrackValue | input | read | source-label | not stated | — | — |
| CV2TrackValue | input | read | source-label | not stated | — | — |
| CV3TrackValue | input | read | source-label | not stated | — | — |
| CVManLimiting | input | read | source-label | not stated | — | — |
| CV1EUMax | input | read | source-label | not stated | — | — |
| CV2EUMax | input | read | source-label | not stated | — | — |
| CV3EUMax | input | read | source-label | not stated | — | — |
| CV1EUMin | input | read | source-label | not stated | — | — |
| CV2EUMin | input | read | source-label | not stated | — | — |
| CV3EUMin | input | read | source-label | not stated | — | — |
| CV1HLimit | input | read | source-label | not stated | — | — |
| CV2HLimit | input | read | source-label | not stated | — | — |
| CV3HLimit | input | read | source-label | not stated | — | — |
| CV1LLimit | input | read | source-label | not stated | — | — |
| CV2LLimit | input | read | source-label | not stated | — | — |
| CV3LLimit | input | read | source-label | not stated | — | — |
| CV1ROCPosLimit | input | read | source-label | not stated | — | — |
| CV2ROCPosLimit | input | read | source-label | not stated | — | — |
| CV3ROCPosLimit | input | read | source-label | not stated | — | — |
| CV1ROCNegLimit | input | read | source-label | not stated | — | — |
| CV2ROCNegLimit | input | read | source-label | not stated | — | — |
| CV3ROCNegLimit | input | read | source-label | not stated | — | — |
| CV1HandFB | input | read | source-label | not stated | — | — |
| CV2HandFB | input | read | source-label | not stated | — | — |
| CV3HandFB | input | read | source-label | not stated | — | — |
| CV1HandFBFault | input | read | source-label | not stated | — | — |
| CV2HandFBFault | input | read | source-label | not stated | — | — |
| CV3HANDFBFault | input | read | source-label | not stated | — | — |
| CV1Target | input | read | source-label | not stated | — | — |
| CV2Target | input | read | source-label | not stated | — | — |
| CV3Target | input | read | source-label | not stated | — | — |
| CV1WindupHIn | input | read | source-label | not stated | — | — |
| CV2WindupHIn | input | read | source-label | not stated | — | — |
| CV3WindupHIn | input | read | source-label | not stated | — | — |
| CV1WindupLIn | input | read | source-label | not stated | — | — |
| CV2WindupLIn | input | read | source-label | not stated | — | — |
| CV3WindupLIn | input | read | source-label | not stated | — | — |
| GainEUSpan | input | read | source-label | not stated | — | — |
| CV1ProcessGainSign | input | read | source-label | not stated | — | — |
| CV2ProcessGainSign | input | read | source-label | not stated | — | — |
| CV3ProcessGainSign | input | read | source-label | not stated | — | — |
| ProcessType | input | read | source-label | not stated | — | — |
| CV1ModelGain | input | read | source-label | not stated | — | — |
| CV2ModelGain | input | read | source-label | not stated | — | — |
| CV3ModelGain | input | read | source-label | not stated | — | — |
| CV1ModelTC | input | read | source-label | not stated | — | — |
| CV2ModelTC | input | read | source-label | not stated | — | — |
| CV3ModelTC | input | read | source-label | not stated | — | — |
| CV1ModelDT | input | read | source-label | not stated | — | — |
| CV2ModelDT | input | read | source-label | not stated | — | — |
| CV3ModelDT | input | read | source-label | not stated | — | — |
| CV1RespTC | input | read | source-label | not stated | — | — |
| CV2RespTC | input | read | source-label | not stated | — | — |
| CV3RespTC | input | read | source-label | not stated | — | — |
| Act1stCV | input | read | source-label | not stated | — | — |
| Act2ndCV | input | read | source-label | not stated | — | — |
| Act3rdCV | input | read | source-label | not stated | — | — |
| Target1stCV | input | read | source-label | not stated | — | — |
| Target2ndCV | input | read | source-label | not stated | — | — |
| Target3rdCV | input | read | source-label | not stated | — | — |
| PVTracking | input | read | source-label | not stated | — | — |
| CVTrackReq | input | read | source-label | not stated | — | — |
| ManualAfterInit | input | read | source-label | not stated | — | — |
| ProgProgReq | input | read | source-label | not stated | — | — |
| ProgOperReq | input | read | source-label | not stated | — | — |
| ProgCV1AutoReq | input | read | source-label | not stated | — | — |
| ProgCV2AutoReq | input | read | source-label | not stated | — | — |
| ProgCV3AutoReq | input | read | source-label | not stated | — | — |
| ProgCV1ManualReq | input | read | source-label | not stated | — | — |
| ProgCV2ManualReq | input | read | source-label | not stated | — | — |
| ProgCV3ManualReq | input | read | source-label | not stated | — | — |
| ProgCV1OverrideReq | input | read | source-label | not stated | — | — |
| ProgCV2OverrideReq | input | read | source-label | not stated | — | — |
| ProgCV3OverrideReq | input | read | source-label | not stated | — | — |
| ProgCV1HandReq | input | read | source-label | not stated | — | — |
| ProgCV2HandReq | input | read | source-label | not stated | — | — |
| ProgCV3HandReq | input | read | source-label | not stated | — | — |
| OperProgReq | input | read | source-label | not stated | — | — |
| OperOperReq | input | read | source-label | not stated | — | — |
| OperCV1AutoReq | input | read | source-label | not stated | — | — |
| OperCV2AutoReq | input | read | source-label | not stated | — | — |
| OperCV3AutoReq | input | read | source-label | not stated | — | — |
| OperCV1ManualReq | input | read | source-label | not stated | — | — |
| OperCV2ManualReq | input | read | source-label | not stated | — | — |
| OperCV3ManualReq | input | read | source-label | not stated | — | — |
| ProgValueReset | input | read | source-label | not stated | — | — |
| TimingMode | input | read | source-label | not stated | — | — |
| OverSampleDT | input | read | source-label | not stated | — | — |
| RTSTime | input | read | source-label | not stated | — | — |
| RTSTimeStamp | input | read | source-label | not stated | — | — |
| PVTuneLimit | input | read | source-label | not stated | — | — |
| AtuneTimeLimit | input | read | source-label | not stated | — | — |
| NoiseLevel | input | read | source-label | not stated | — | — |
| CV1StepSize | input | read | source-label | not stated | — | — |
| CV2StepSize | input | read | source-label | not stated | — | — |
| CV3StepSize | input | read | source-label | not stated | — | — |
| CV1ResponseSpeed | input | read | source-label | not stated | — | — |
| CV2ResponseSpeed | input | read | source-label | not stated | — | — |
| CV3ResponseSpeed | input | read | source-label | not stated | — | — |
| CV1ModelInit | input | read | source-label | not stated | — | — |
| CV2ModelInit | input | read | source-label | not stated | — | — |
| CV3ModelInit | input | read | source-label | not stated | — | — |
| Factor | input | read | source-label | not stated | — | — |
| AtuneCV1Start | input | read | source-label | not stated | — | — |
| AtuneCV2Start | input | read | source-label | not stated | — | — |
| AtuneCV3Start | input | read | source-label | not stated | — | — |
| AtuneCV1UseModel | input | read | source-label | not stated | — | — |
| AtuneCV2UseModel | input | read | source-label | not stated | — | — |
| AtuneCV3UseModel | input | read | source-label | not stated | — | — |
| AtuneCV1Abort | input | read | source-label | not stated | — | — |
| AtuneCV2Abort | input | read | source-label | not stated | — | — |
| AtuneCV3Abort | input | read | source-label | not stated | — | — |

<a id="table-4"></a>

### Structure — members (table-4)

Language: FBD; form: unspecified; instruction: CC.

| Output Parameters | Data Type | Description | Valid and Default Values |
| --- | --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. Cleared to false if CV1EU, CV2EU or CV3EU overflows. |  |
| CV1EU | REAL | Scaled control variable output for CV1. Scaled by using CV1EUMax and CV1EUMin, where CV1EUMax corresponds to 100% and CV1EUMin corresponds to 0%. This output is typically used to control an analog output module or a secondary loop. CV1EU = (CV1 * CV1EUSpan / 100) + CV1EUMin CV1EU span calculation: CV1EUSpan = (CV1EUMax − CV1EUMin) |  |
| CV2EU | REAL | Scaled control variable output for CV2. Scaled by using CV2EUMax and CV2EUMin, where CV2EUMax corresponds to 100% and CV2EUMin corresponds to 0%. This output is typically used to control an analog output module or a secondary loop. CV2EU = (CV2 * CV2EUSpan / 100) + CV2EUMin CV2EU span calculation: CV2EUSpan = (CV2EUMax − CV2EUMin) |  |
| CV3EU | REAL | Scaled control variable output for CV3. Scaled by using CV3EUMax and CV3EUMin, where CV3EUMax corresponds to 100% and CV3EUMin corresponds to 0%. This output is typically used to control an analog output module or a secondary loop. CV3EU = (CV3 * CV3EUSpan / 100) + CV3EUMin CV3EU span calculation: CV3EUSpan = (CV3EUMax − CV3EUMin) |  |
| CV1 | REAL | Control variable 1 output. This value will always be expressed as 0…100%. CV1 is limited by CV1HLimit and CV1LLimit when in Auto mode or in Manual mode if CVManLimiting is TRUE; otherwise limited by 0 and 100%. |  |
| CV2 | REAL | Control variable 2 output. This value will always be expressed as 0…100%. CV2 is limited by CV2HLimit and CV2LLimit when in Auto mode or in Manual mode if CVManLimiting is TRUE; otherwise limited by 0 and 100%. |  |
| CV3 | REAL | Control variable 3 output. This value will always be expressed as 0…100%. CV3 is limited by CV3HLimit and CV3LLimit when in Auto mode or in Manual mode if CVManLimiting is TRUE; otherwise limited by 0 and 100%. |  |
| DeltaCV1 | REAL | Difference between the Current CV1 and the previous CV1 (Current CV1 - previous CV1). |  |
| DeltaCV2 | REAL | Difference between the Current CV2 and the previous CV2 (Current CV2 - previous CV2). |  |
| DeltaCV3 | REAL | Difference between the Current CV3 and the previous CV3 (Current CV3 - previous CV3). |  |
| CV1Initializing | BOOL | Initialization mode indicator for CV1. Set TRUE when CV1InitReq or function blockFirstScan are TRUE, or on a TRUE to FALSE transition of CV1Fault (bad to good). CV1Initializing is set FALSE after the function block has been initialized and CV1InitReq is no longer TRUE. |  |
| CV2nitializing | BOOL | Initialization mode indicator for CV2. Set TRUE when CV2InitReq, function blockFirstScan or OLCFirstRun, are TRUE, or on a TRUE to FALSE transition of CV2Fault (bad to good). CV2Initializing is set FALSE after the function block has been initialized and CV2InitReq is no longer TRUE. |  |
| CV3initializing | BOOL | Set TRUE when CV3InitReq, function blockFirstScan or OLCFirstRun, are TRUE, or on a TRUE to FALSE transition of CV3Fault (bad to good). CV3Initializing is set FALSE after the function block has been initialized and CV3InitReq is no longer TRUE. |  |
| CV1HAlarm | BOOL | CV1 high alarm indicator. TRUE when the calculated value for CV1 &gt; 100 or CV1HLimit. |  |
| CV12HAlarm | BOOL | CV2 high alarm indicator. TRUE when the calculated value for CV2 &gt; 100 or CV2HLimit. |  |
| CV3HAlarm | BOOL | CV3 high alarm indicator. TRUE when the calculated value for CV3 &gt; 100 or CV3HLimit. |  |
| CV1LAlarm | BOOL | CV1 low alarm indicator. TRUE when the calculated value for CV1 &lt; 0 or CV1LLimit. |  |
| CV2LAlarm | BOOL | CV2 low alarm indicator. TRUE when the calculated value for CV2 &lt; 0 or CV2LLimit. |  |
| CV3LAlarm | BOOL | CV3 low alarm indicator. TRUE when the calculated value for CV3 &lt; 0 or CV3LLimit. |  |
| CV1ROCPosAlarm | BOOL | CV1 rate of change alarm indicator. TRUE when the calculated rate of change for CV1 exceeds CV1ROCPosLimit. |  |
| CV2ROCPosAlarm | BOOL | CV2 rate of change alarm indicator. TRUE when the calculated rate of change for CV2 exceeds CV2ROCPosLimit. |  |
| CV3ROCPosAlarm | BOOL | CV3 rate of change alarm indicator. TRUE when the calculated rate of change for CV3 exceeds CV3ROCPosLimit. |  |
| CV1ROCNegAlarm | BOOL | CV1 rate of change alarm indicator. TRUE when the calculated rate of change for CV1 exceeds CV1ROCNegLimit. |  |
| CV2ROCNegAlarm | BOOL | CV2 rate of change alarm indicator. TRUE when the calculated rate of change for CV2 exceeds CV2ROCNegLimit. |  |
| CV3ROCNegAlarm | BOOL | CV3 rate of change alarm indicator. TRUE when the calculated rate of change for CV3 exceeds CV3ROCNegLimit. |  |
| SP | REAL | Current setpoint value. The value of SP is used to control CV when in the Auto or the PV Tracking mode, scaled in PV units. |  |
| SPPercent | REAL | The value of SP expressed in percent of span of PV. SPPercent = ((SP − PVEUMin ) * 100) / PVSpan. PV Span calculation: PVSpan = ( PVEUMax − PVEUMin ) |  |
| SPHAlarm | BOOL | SP high alarm indicator. TRUE when the SP ≥ SPHLimit. |  |
| SPLAlarm | BOOL | SP low alarm indicator. TRUE when the SP ≤ SPLLimit. |  |
| PVPercent | REAL | PV expressed in percent of span. PVPercent = (( PV − PVEUMin ) * 100) / PVSpan PV Span calculation: PVSpan = ( PVEUMax − PVEUMin ) |  |
| E | REAL | Process error. Difference between SP and PV, scaled in PV units. |  |
| EPercent | REAL | The error expressed as a percent of span. |  |
| CV1WindupHOut | BOOL | CV1 Windup high indicator. TRUE when either a SP high or CV1 high/low limit has been reached. This signal will typically be used by the WindupHIn input to limit the windup of the CV1 output on a primary loop. |  |
| CV2WindupHOut | BOOL | CV2 Windup high indicator. TRUE when either a SP high or CV2 high/low limit has been reached. This signal will typically be used by the WindupHIn input to limit the windup of the CV2 output on a primary loop. |  |
| CV3WindupHOut | BOOL | CV3 Windup high indicator. TRUE when either a SP high or CV3 high/low limit has been reached. This signal will typically be used by the WindupHIn input to limit the windup of the CV3 output on a primary loop. |  |
| CV1WindupLOut | BOOL | CV1 Windup low indicator. TRUE when either a SP or CV1 high/low limit has been reached. This signal will typically be used by the WindupLIn input to limit the windup of the CV1 output on a primary loop. |  |
| CV2WindupLOut | BOOL | CV2 Windup low indicator. TRUE when either a SP or CV2 high/low limit has been reached. This signal will typically be used by the WindupLIn input to limit the windup of the CV2 output on a primary loop. |  |
| CV3WindupLOut | BOOL | CV3 Windup low indicator. TRUE when either a SP or CV3 high/low limit has been reached. This signal will typically be used by the WindupLIn input to limit the windup of the CV3 output on a primary loop. |  |
| ProgOper | BOOL | Program/Operator control indicator. TRUE when in Program control. FALSE when in Operator control. |  |
| CV1Auto | BOOL | Auto mode indicator for CV1. TRUE when CV1 in the Auto mode. |  |
| CV2Auto | BOOL | Auto mode indicator for CV2. TRUE when CV2 in the Auto mode. |  |
| CV2Auto | BOOL | Auto mode indicator for CV3. TRUE when CV3 in the Auto mode. |  |
| CV1Manual | BOOL | Manual mode indicator CV1. TRUE when CV1 in the Manual mode. |  |
| CV2Manual | BOOL | Manual mode indicator CV2. TRUE when CV2 in the Manual mode. |  |
| CV3Manual | BOOL | Manual mode indicator CV3. TRUE when CV3 in the Manual mode. |  |
| CV1Override | BOOL | Override mode indicator for CV1. TRUE when CV1 in the Override mode. |  |
| CV2Override | BOOL | Override mode indicator for CV2. TRUE when CV2 in the Override mode. |  |
| CV3Override | BOOL | Override mode indicator for CV3. TRUE when CV3 in the Override mode. |  |
| CV1Hand | BOOL | Hand mode indicator for CV1. TRUE when CV1 in the Hand mode. |  |
| CV2Hand | BOOL | Hand mode indicator for CV2. TRUE when CV2 in the Hand mode. |  |
| CV3Hand | BOOL | Hand mode indicator for CV3. TRUE when CV3 in the Hand mode. |  |
| DeltaT | REAL | Elapsed time between updates in seconds. |  |
| CV1StepSizeUsed | REAL | Actual CV1 step size used for tuning. |  |
| CV2StepSizeUsed | REAL | Actual CV2 step size used for tuning. |  |
| CV3StepSizeUsed | REAL | Actual CV3 step size used for tuning. |  |
| CV1GainTuned | REAL | The calculated value of the internal model gain for CV1 after tuning is completed. |  |
| CV2GainTuned | REAL | The calculated value of the internal model gain for CV2 after tuning is completed. |  |
| CV3GainTuned | REAL | The calculated value of the internal model gain for CV3 after tuning is completed. |  |
| CV1TCTuned | REAL | The calculated value of the internal model time constant for CV1 after tuning is completed. |  |
| CV2TCTuned | REAL | The calculated value of the internal model time constant for CV2 after tuning is completed. |  |
| CV3TCTuned | REAL | The calculated value of the internal model time constant for CV3 after tuning is completed. |  |
| CV1DTTuned | REAL | The calculated value of the internal model deadtime for CV1 after tuning is completed. |  |
| CV2DTTuned | REAL | The calculated value of the internal model deadtime for CV2 after tuning is completed. |  |
| CV3DTTuned | REAL | The calculated value of the internal model deadtime for CV3 after tuning is completed. |  |
| CV1RespTCTunedS | REAL | The calculated value of the control variable time constant in slow response speed for CV1 after tuning is completed. |  |
| CV2RespTCTunedS | REAL | The calculated value of the control variable time constant in slow response speed for CV2 after tuning is completed. |  |
| CV3RespTCTunedS | REAL | The calculated value of the control variable time constant in slow response speed for CV3 after tuning is completed. |  |
| CV1RespTCTunedM | REAL | The calculated value of the control variable time constant in medium response speed for CV1 after tuning is completed. |  |
| CV2RespTCTunedM | REAL | The calculated value of the control variable time constant in medium response speed for CV2 after tuning is completed. |  |
| CV3RespTCTunedM | REAL | The calculated value of the control variable time constant in medium response speed for CV3 after tuning is completed. |  |
| CV1RespTCTunedF | REAL | The calculated value of the control variable time constant in fast response speed for CV1 after tuning is completed. |  |
| CV2RespTCTunedF | REAL | The calculated value of the control variable time constant in fast response speed for CV2 after tuning is completed. |  |
| CV3RespTCTunedF | REAL | The calculated value of the control variable time constant in fast response speed for CV3 after tuning is completed. |  |
| AtuneCV1On | BOOL | Set True when auto tuning for CV1 has been initiated. |  |
| AtuneCV2On | BOOL | Set True when auto tuning for CV2 has been initiated. |  |
| AtuneCV3On | BOOL | Set True when auto tuning for CV3 has been initiated. |  |
| AtuneCV1Done | BOOL | Set True when auto tuning for CV1 has completed successfully. |  |
| AtuneCV2Done | BOOL | Set True when auto tuning for CV2 has completed successfully. |  |
| AtuneCV3Done | BOOL | Set True when auto tuning for CV3 has completed successfully. |  |
| AtuneCV1Aborted | BOOL | Set True when auto tuning for CV1 has been aborted by user or due to errors that occurred during the auto tuning operation. |  |
| AtuneCV2Aborted | BOOL | Set True when auto tuning for CV2 has been aborted by user or due to errors that occurred during the auto tuning operation. |  |
| AtuneCV3Aborted | BOOL | Set True when auto tuning for CV3 has been aborted by user or due to errors that occurred during the auto tuning operation. |  |
| AtuneCV1Status | DINT | Indicates the tuning status for CV1. |  |
| AtuneCV2Status | DINT | Indicates the tuning status for CV2. |  |
| AtuneCV3Status | DINT | Indicates the tuning status for CV3. |  |
| AtuneCV1Fault | BOOL | CV1 Autotune has generated any of the following faults. |  |
| AtuneCV2Fault | BOOL | CV2 Autotune has generated any of the following faults. |  |
| AtuneCV3Fault | BOOL | CV3 Autotune has generated any of the following faults. |  |
| AtuneCV1PVOutOfLimit | BOOL | Either PV or the deadtime-step ahead prediction of PV exceeds PVTuneLimit during CV1 Autotuning. When True, CV1 Autotuning is aborted. |  |
| AtuneCV2PVOutOfLimit | BOOL | Either PV or the deadtime-step ahead prediction of PV exceeds PVTuneLimit during CV2 Autotuning. When True, CV2 Autotuning is aborted. |  |
| AtuneCV3PVOutOfLimit | BOOL | Either PV or the deadtime-step ahead prediction of PV exceeds PVTuneLimit during CV3 Autotuning. When True, CV3 Autotuning is aborted. |  |
| AtuneCV1ModeInv | BOOL | The CC mode was not Manual at start of Autotuning or the CC mode was changed from Manual during CV1 Autotuning. When True, CV1 Autotuning is not started or is aborted. |  |
| AtuneCV2ModeInv | BOOL | The CC mode was not Manual at start of Autotuning or the CC mode was changed from Manual during CV2 Autotuning. When True, CV2 Autotuning is not started or is aborted. |  |
| AtuneCV3ModeInv | BOOL | The CC mode was not Manual at start of Autotuning or the CC mode was changed from Manual during CV3 Autotuning. When True, CV3 Autotuning is not started or is aborted. |  |
| AtuneCV1WindupFault | BOOL | CV1WindupHIn or CV1WindupLIn is True at start of CV1 Autotuning or during CV1 Autotuning. When True, CV1 Autotuning is not started or is aborted. |  |
| AtuneCV2WindupFault | BOOL | CV2WindupHIn or CV2WindupLIn is True at start of CV1 Autotuning or during CV2 Autotuning. When True, CV2 Autotuning is not started or is aborted. |  |
| AtuneCV3WindupFault | BOOL | CV3WindupHIn or CV3WindupLIn is True at start of CV3 Autotuning or during CV3 Autotuning. When True, CV3 Autotuning is not started or is aborted. |  |
| AtuneCV1StepSize0 | BOOL | CV1StepSizeUsed = 0 at start of CV1 Autotuning. When True, CV1 Autotuning is not started. |  |
| AtuneCV2StepSize0 | BOOL | CV2StepSizeUsed = 0 at start of CV2 Autotuning. When True, CV2 Autotuning is not started. |  |
| AtuneCV3StepSize0 | BOOL | CV3StepSizeUsed = 0 at start of CV3 Autotuning. When True, CV3 Autotuning is not started. |  |
| AtuneCV1LimitsFault | BOOL | CV1LimitsInv and CVManLimiting are True at start of CV1 Autotuning or during CV1 Autotuning. When True, CV1 Autotuning is not started or is aborted. |  |
| AtuneCV2LimitsFault | BOOL | CV2LimitsInv and CVManLimiting are True at start of CV2 Autotuning or during CV2 Autotuning. When True, CV2 Autotuning is not started or is aborted. |  |
| AtuneCV3LimitsFault | BOOL | CV3LimitsInv and CVManLimiting are True at start of CV3 Autotuning or during CV3 Autotuning. When True, CV3 Autotuning is not started or is aborted. |  |
| AtuneCV1InitFault | BOOL | CV1Initializing is True at start of CV1 Autotuning or during CV1 Autotuning. When True, CV1 Autotuning is not started or is aborted. |  |
| AtuneCV2InitFault | BOOL | CV2Initializing is True at start of CV2 Autotuning or during CV2 Autotuning. When True, CV2 Autotuning is not started or is aborted. |  |
| AtuneCV3InitFault | BOOL | CV3Initializing is True at start of CV3 Autotuning or during CV3 Autotuning. When True, CV3 Autotuning is not started or is aborted. |  |
| AtuneCV1EUSpanChanged | BOOL | CV1EUSpan or PVEUSpan changes during CV1 Autotuning. When True, CV1 Autotuning is aborted. |  |
| AtuneCV2EUSpanChanged | BOOL | CV2EUSpan or PVEUSpan changes during CV2 Autotuning. When True, CV2 Autotuning is aborted. |  |
| AtuneCV3EUSpanChanged | BOOL | CV3EUSpan or PVEUSpan changes during CV3 Autotuning. When True, CV3 Autotuning is aborted. |  |
| AtuneCV1Changed | BOOL | CV1Oper is changed when in Operation control or CV1Prog is changed when in Program control or CV1 becomes high/low or ROC limited during CV1 Autotuning. When True, CV1 Autotuning is aborted. |  |
| AtuneCV2Changed | BOOL | CV2Oper is changed when in Operation control or CV2Prog is changed when in Program control or CV2 becomes high/low or ROC limited during CV2 Autotuning. When True, CV2 Autotuning is aborted. |  |
| AtuneCV3Changed | BOOL | CV3Oper is changed when in Operation control or CV3Prog is changed when in Program control or CV3 becomes high/low or ROC limited during CV3 Autotuning. When True, CV3 Autotuning is aborted. |  |
| AtuneCV1Timeout | BOOL | Elapsed time is greater then AtuneTimeLimit since step test is started. When True, CV1 Autotuning is aborted. |  |
| AtuneCV2Timeout | BOOL | Elapsed time is greater then AtuneTimeLimit since step test is started. When True, CV2 Autotuning is aborted. |  |
| AtuneCV3Timeout | BOOL | Elapsed time is greater then AtuneTimeLimit since step test is started. When True, CV3 Autotuning is aborted. |  |
| AtuneCV1PVNotSettled | BOOL | The PV is changed too much to Autotune for CV1. When True, CV1 Autotuning is aborted. Wait until PV is more stable before autotuning CV1. |  |
| AtuneCV2PVNotSettled | BOOL | The PV is changed too much to Autotune for CV2. When True, CV2 Autotuning is aborted. Wait until PV is more stable before autotuning CV2. |  |
| AtuneCV3PVNotSettled | BOOL | The PV is changed too much to Autotune for CV3. When True, CV3 Autotuning is aborted. Wait until PV is more stable before autotuning CV3. |  |
| Status1 | DINT | Bit mapped status of the function block. |  |
| Status2 | DINT | Additional bit mapped status for the function block. |  |
| Status3CV1 | DINT | Additional bit mapped CV1 status for the function block. A value of 0 indicates that no faults have occurred. |  |
| Status3CV2 | DINT | Additional bit mapped CV2 status for the function block. A value of 0 indicates that no faults have occurred. |  |
| Status3CV3 | DINT | Additional bit mapped CV3 status for the function block. A value of 0 indicates that no faults have occurred. |  |
| InstructFault | BOOL | The function block has generated a fault. Indicates state of bits in Status1, Status2, and Status3CV(n), where (n) can be 1, 2, or 3. A value of 0 indicates that no faults have occurred. Any parameters that could be configured with an invalid value must have a status parameter to indicate their invalid status. |  |
| PVFaulted | BOOL | Process variable PV health bad. |  |
| PVSpanInv | BOOL | The span of PV inValid, PVEUMax &lt; PVEUMin. |  |
| SPProgInv | BOOL | SPProg &lt; SPLLimit or &gt; SPHLimit. Limit value used for SP. |  |
| SPOperInv | BOOL | SPOper &lt; SPLLimit or &gt; SPHLimit. Limit value used for SP. |  |
| SPLimitsInv | BOOL | Limits inValid: SPLLimit &lt; PVEUMin, SPHLimit &gt; PVEUMax, or SPHLimit &lt; SPLLimit. If SPHLimit &lt; SPLLimit, then limit value by using SPLLimit. |  |
| SampleTimeTooSmall | BOOL | Model DeadTime / DeltaT must be less than or equal to 200. |  |
| FactorInv | BOOL | Entered value for Factor &lt; 0. |  |
| TimingModeInv | BOOL | Entered TimingMode inValid. If the current mode is not Override or Hand then set to Manual mode. |  |
| RTSMissed | BOOL | Only used when in Real Time Sampling mode. Is TRUE when ABS(DeltaT – RTSTime) &gt; 1 millisecond. |  |
| RTSTimeInv | BOOL | Entered RTSTime inValid. |  |
| RTSTimeStampInv | BOOL | RTSTimeStamp inValid. If the current mode is not Override or Hand, then set to Manual mode. |  |
| DeltaTInv | BOOL | DeltaT inValid. If the current mode is not Override or Hand then, set to Manual mode. |  |
| CV1Faulted | BOOL | Control variable CV1 health bad. |  |
| CV2Faulted | BOOL | Control variable CV2 health bad. |  |
| CV3Faulted | BOOL | Control variable CV3 health bad. |  |
| CV1HandFBFaulted | BOOL | CV1 HandFB value health bad. |  |
| CV2HandFBFaulted | BOOL | CV2 HandFB value health bad. |  |
| CV3HandFBFaulted | BOOL | CV3 HandFB value health bad. |  |
| CV1ProgInv | BOOL | CV1Prog &lt; 0 or &gt; 100, or &lt; CV1LLimit or &gt; CV1HLimit when CVManLimiting is TRUE. Limit value used for CV1. |  |
| CV2ProgInv | BOOL | CV2Prog &lt; 0 or &gt; 100, or &lt; CV2LLimit or &gt; CV2HLimit when CVManLimiting is TRUE. Limit value used for CV2. |  |
| CV3ProgInv | BOOL | CV3Prog &lt; 0 or &gt; 100, or &lt; CV3LLimit or &gt; CV3HLimit when CVManLimiting is TRUE. Limit value used for CV3. |  |
| CV1OperInv | BOOL | CV1Oper &lt; 0 or &gt; 100, or &lt; CV1LLimit or &gt; CV1HLimit when CVManLimiting is TRUE. Limit value used for CV1. |  |
| CV2OperInv | BOOL | CV2Oper &lt; 0 or &gt; 100, or &lt; CV2LLimit or&gt; CV2HLimit when CVManLimiting is TRUE. Limit value used for CV2. |  |
| CV3OperInv | BOOL | CV3Oper &lt; 0 or &gt; 100, or &lt; CV3LLimit or&gt; CV3HLimit when CVManLimiting is TRUE. Limit value used for CV3. |  |
| CV1OverrideValueInv | BOOL | CV1OverrideValue &lt; 0 or &gt; 100. Limit value used for CV1. |  |
| CV2OverrideValueInv | BOOL | CV2OverrideValue &lt; 0 or &gt; 100. Limit value used for CV2. |  |
| CV3OverrideValueInv | BOOL | CV3OverrideValue &lt; 0 or &gt; 100. Limit value used for CV3. |  |
| CV1TrackValueInv | BOOL | Entered CV1TrackValue &lt; 0 or &gt; 100. Limit value used for CV1. |  |
| CV2TrackValueInv | BOOL | Entered CV2TrackValue &lt; 0 or &gt; 100. Limit value used for CV2. |  |
| CV3TrackValueInv | BOOL | Entered CV3TrackValue &lt; 0 or &gt; 100. Limit value used for CV3. |  |
| CV1EUSpanInv | BOOL | The span of CV1EU inValid, CV1EUMax equals CV1EUMin. |  |
| CV2EUSpanInv | BOOL | The span of CV2EU inValid, CV2EUMax equals CV2EUMin. |  |
| CV3EUSpanInv | BOOL | The span of CV3EU inValid, CV3EUMax equals CV3EUMin. |  |
| CV1LimitsInv | BOOL | CV1LLimit &lt; 0, CV1HLimit &gt; 100, or CV1HLimit &lt;= CV1LLimit. If CV1HLimit &lt;= CV1LLimit, limit CV1 by using CV1LLimit. |  |
| CV2LimitsInv | BOOL | CV2LLimit &lt; 0, CV2HLimit &gt; 100, or CV2HLimit &lt;= CV2LLimit. If CV2HLimit &lt;= CV2LLimit, limit CV2 by using CV2LLimit. |  |
| CV3LimitsInv | BOOL | CV3LLimit &lt; 0, CV3HLimit &gt; 100, or CV3HLimit &lt;= CV3LLimit. If CV3HLimit &lt;= CV3LLimit, limit CV3 by using CV3LLimit. |  |
| CV1ROCLimitInv | BOOL | CV1ROCLimit &lt; 0, disables CV1 ROC limiting. |  |
| CV2ROCLimitInv | BOOL | CV2ROCLimit &lt; 0, disables CV2 ROC limiting. |  |
| CV3ROCLimitInv | BOOL | CV3ROCLimit &lt; 0, disables CV3 ROC limiting. |  |
| CV1HandFBInv | BOOL | CV1HandFB &lt; 0 or &gt; 100. Limit value used for CV1. |  |
| CV2HandFBInv | BOOL | CV2HandFB &lt; 0 or &gt; 100. Limit value used for CV2. |  |
| CV3HandFBInv | BOOL | CV3HandFB &lt; 0 or &gt; 100. Limit value used for CV3. |  |
| CV1ModelGainInv | BOOL | CV1ModelGain is 1.#QNAN or -1.#IND (Not A Number), or ± 1.$ (Infinity ∞ ). |  |
| CV2ModelGainInv | BOOL | CV2ModelGain is 1.#QNAN or -1.#IND (Not A Number), or ± 1.$ (Infinity ∞ ). |  |
| CV3ModelGainInv | BOOL | CV3ModelGain is 1.#QNAN or -1.#IND (Not A Number), or ± 1.$ (Infinity ∞ ). |  |
| CV1ModelTCInv | BOOL | CV1ModelTC &lt; 0. |  |
| CV2ModelTCInv | BOOL | CV2ModelTC &lt; 0. |  |
| CV3ModelTCInv | BOOL | CV3ModelTC &lt; 0. |  |
| CV1ModelDTInv | BOOL | CV1ModelDT &lt; 0. |  |
| CV2ModelDTInv | BOOL | CV2ModelDT &lt; 0. |  |
| CV3ModelDTInv | BOOL | CV3ModelDT &lt; 0. |  |
| CV1RespTCInv | BOOL | CV1RespTC &lt; 0. |  |
| CV2RespTCInv | BOOL | CV2RespTC &lt; 0. |  |
| CV3RespTCInv | BOOL | CV3RespTC &lt; 0. |  |
| CV1TargetInv | BOOL | CV1Target &lt; 0. or &gt; 100. |  |
| CV2TargetInv | BOOL | CV2Target &lt; 0. or &gt; 100. |  |
| CV3TargetInv | BOOL | CV3Target &lt; 0. or &gt; 100. |  |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| CV1EU | output | write | source-label | not stated | — | — |
| CV2EU | output | write | source-label | not stated | — | — |
| CV3EU | output | write | source-label | not stated | — | — |
| CV1 | output | write | source-label | not stated | — | — |
| CV2 | output | write | source-label | not stated | — | — |
| CV3 | output | write | source-label | not stated | — | — |
| DeltaCV1 | output | write | source-label | not stated | — | — |
| DeltaCV2 | output | write | source-label | not stated | — | — |
| DeltaCV3 | output | write | source-label | not stated | — | — |
| CV1Initializing | output | write | source-label | not stated | — | — |
| CV2nitializing | output | write | source-label | not stated | — | — |
| CV3initializing | output | write | source-label | not stated | — | — |
| CV1HAlarm | output | write | source-label | not stated | — | — |
| CV12HAlarm | output | write | source-label | not stated | — | — |
| CV3HAlarm | output | write | source-label | not stated | — | — |
| CV1LAlarm | output | write | source-label | not stated | — | — |
| CV2LAlarm | output | write | source-label | not stated | — | — |
| CV3LAlarm | output | write | source-label | not stated | — | — |
| CV1ROCPosAlarm | output | write | source-label | not stated | — | — |
| CV2ROCPosAlarm | output | write | source-label | not stated | — | — |
| CV3ROCPosAlarm | output | write | source-label | not stated | — | — |
| CV1ROCNegAlarm | output | write | source-label | not stated | — | — |
| CV2ROCNegAlarm | output | write | source-label | not stated | — | — |
| CV3ROCNegAlarm | output | write | source-label | not stated | — | — |
| SP | output | write | source-label | not stated | — | — |
| SPPercent | output | write | source-label | not stated | — | — |
| SPHAlarm | output | write | source-label | not stated | — | — |
| SPLAlarm | output | write | source-label | not stated | — | — |
| PVPercent | output | write | source-label | not stated | — | — |
| E | output | write | source-label | not stated | — | — |
| EPercent | output | write | source-label | not stated | — | — |
| CV1WindupHOut | output | write | source-label | not stated | — | — |
| CV2WindupHOut | output | write | source-label | not stated | — | — |
| CV3WindupHOut | output | write | source-label | not stated | — | — |
| CV1WindupLOut | output | write | source-label | not stated | — | — |
| CV2WindupLOut | output | write | source-label | not stated | — | — |
| CV3WindupLOut | output | write | source-label | not stated | — | — |
| ProgOper | output | write | source-label | not stated | — | — |
| CV1Auto | output | write | source-label | not stated | — | — |
| CV2Auto | output | write | source-label | not stated | — | — |
| CV1Manual | output | write | source-label | not stated | — | — |
| CV2Manual | output | write | source-label | not stated | — | — |
| CV3Manual | output | write | source-label | not stated | — | — |
| CV1Override | output | write | source-label | not stated | — | — |
| CV2Override | output | write | source-label | not stated | — | — |
| CV3Override | output | write | source-label | not stated | — | — |
| CV1Hand | output | write | source-label | not stated | — | — |
| CV2Hand | output | write | source-label | not stated | — | — |
| CV3Hand | output | write | source-label | not stated | — | — |
| DeltaT | output | write | source-label | not stated | — | — |
| CV1StepSizeUsed | output | write | source-label | not stated | — | — |
| CV2StepSizeUsed | output | write | source-label | not stated | — | — |
| CV3StepSizeUsed | output | write | source-label | not stated | — | — |
| CV1GainTuned | output | write | source-label | not stated | — | — |
| CV2GainTuned | output | write | source-label | not stated | — | — |
| CV3GainTuned | output | write | source-label | not stated | — | — |
| CV1TCTuned | output | write | source-label | not stated | — | — |
| CV2TCTuned | output | write | source-label | not stated | — | — |
| CV3TCTuned | output | write | source-label | not stated | — | — |
| CV1DTTuned | output | write | source-label | not stated | — | — |
| CV2DTTuned | output | write | source-label | not stated | — | — |
| CV3DTTuned | output | write | source-label | not stated | — | — |
| CV1RespTCTunedS | output | write | source-label | not stated | — | — |
| CV2RespTCTunedS | output | write | source-label | not stated | — | — |
| CV3RespTCTunedS | output | write | source-label | not stated | — | — |
| CV1RespTCTunedM | output | write | source-label | not stated | — | — |
| CV2RespTCTunedM | output | write | source-label | not stated | — | — |
| CV3RespTCTunedM | output | write | source-label | not stated | — | — |
| CV1RespTCTunedF | output | write | source-label | not stated | — | — |
| CV2RespTCTunedF | output | write | source-label | not stated | — | — |
| CV3RespTCTunedF | output | write | source-label | not stated | — | — |
| AtuneCV1On | output | write | source-label | not stated | — | — |
| AtuneCV2On | output | write | source-label | not stated | — | — |
| AtuneCV3On | output | write | source-label | not stated | — | — |
| AtuneCV1Done | output | write | source-label | not stated | — | — |
| AtuneCV2Done | output | write | source-label | not stated | — | — |
| AtuneCV3Done | output | write | source-label | not stated | — | — |
| AtuneCV1Aborted | output | write | source-label | not stated | — | — |
| AtuneCV2Aborted | output | write | source-label | not stated | — | — |
| AtuneCV3Aborted | output | write | source-label | not stated | — | — |
| AtuneCV1Status | output | write | source-label | not stated | — | — |
| AtuneCV2Status | output | write | source-label | not stated | — | — |
| AtuneCV3Status | output | write | source-label | not stated | — | — |
| AtuneCV1Fault | output | write | source-label | not stated | — | — |
| AtuneCV2Fault | output | write | source-label | not stated | — | — |
| AtuneCV3Fault | output | write | source-label | not stated | — | — |
| AtuneCV1PVOutOfLimit | output | write | source-label | not stated | — | — |
| AtuneCV2PVOutOfLimit | output | write | source-label | not stated | — | — |
| AtuneCV3PVOutOfLimit | output | write | source-label | not stated | — | — |
| AtuneCV1ModeInv | output | write | source-label | not stated | — | — |
| AtuneCV2ModeInv | output | write | source-label | not stated | — | — |
| AtuneCV3ModeInv | output | write | source-label | not stated | — | — |
| AtuneCV1WindupFault | output | write | source-label | not stated | — | — |
| AtuneCV2WindupFault | output | write | source-label | not stated | — | — |
| AtuneCV3WindupFault | output | write | source-label | not stated | — | — |
| AtuneCV1StepSize0 | output | write | source-label | not stated | — | — |
| AtuneCV2StepSize0 | output | write | source-label | not stated | — | — |
| AtuneCV3StepSize0 | output | write | source-label | not stated | — | — |
| AtuneCV1LimitsFault | output | write | source-label | not stated | — | — |
| AtuneCV2LimitsFault | output | write | source-label | not stated | — | — |
| AtuneCV3LimitsFault | output | write | source-label | not stated | — | — |
| AtuneCV1InitFault | output | write | source-label | not stated | — | — |
| AtuneCV2InitFault | output | write | source-label | not stated | — | — |
| AtuneCV3InitFault | output | write | source-label | not stated | — | — |
| AtuneCV1EUSpanChanged | output | write | source-label | not stated | — | — |
| AtuneCV2EUSpanChanged | output | write | source-label | not stated | — | — |
| AtuneCV3EUSpanChanged | output | write | source-label | not stated | — | — |
| AtuneCV1Changed | output | write | source-label | not stated | — | — |
| AtuneCV2Changed | output | write | source-label | not stated | — | — |
| AtuneCV3Changed | output | write | source-label | not stated | — | — |
| AtuneCV1Timeout | output | write | source-label | not stated | — | — |
| AtuneCV2Timeout | output | write | source-label | not stated | — | — |
| AtuneCV3Timeout | output | write | source-label | not stated | — | — |
| AtuneCV1PVNotSettled | output | write | source-label | not stated | — | — |
| AtuneCV2PVNotSettled | output | write | source-label | not stated | — | — |
| AtuneCV3PVNotSettled | output | write | source-label | not stated | — | — |
| Status1 | output | write | source-label | not stated | — | — |
| Status2 | output | write | source-label | not stated | — | — |
| Status3CV1 | output | write | source-label | not stated | — | — |
| Status3CV2 | output | write | source-label | not stated | — | — |
| Status3CV3 | output | write | source-label | not stated | — | — |
| InstructFault | output | write | source-label | not stated | — | — |
| PVFaulted | output | write | source-label | not stated | — | — |
| PVSpanInv | output | write | source-label | not stated | — | — |
| SPProgInv | output | write | source-label | not stated | — | — |
| SPOperInv | output | write | source-label | not stated | — | — |
| SPLimitsInv | output | write | source-label | not stated | — | — |
| SampleTimeTooSmall | output | write | source-label | not stated | — | — |
| FactorInv | output | write | source-label | not stated | — | — |
| TimingModeInv | output | write | source-label | not stated | — | — |
| RTSMissed | output | write | source-label | not stated | — | — |
| RTSTimeInv | output | write | source-label | not stated | — | — |
| RTSTimeStampInv | output | write | source-label | not stated | — | — |
| DeltaTInv | output | write | source-label | not stated | — | — |
| CV1Faulted | output | write | source-label | not stated | — | — |
| CV2Faulted | output | write | source-label | not stated | — | — |
| CV3Faulted | output | write | source-label | not stated | — | — |
| CV1HandFBFaulted | output | write | source-label | not stated | — | — |
| CV2HandFBFaulted | output | write | source-label | not stated | — | — |
| CV3HandFBFaulted | output | write | source-label | not stated | — | — |
| CV1ProgInv | output | write | source-label | not stated | — | — |
| CV2ProgInv | output | write | source-label | not stated | — | — |
| CV3ProgInv | output | write | source-label | not stated | — | — |
| CV1OperInv | output | write | source-label | not stated | — | — |
| CV2OperInv | output | write | source-label | not stated | — | — |
| CV3OperInv | output | write | source-label | not stated | — | — |
| CV1OverrideValueInv | output | write | source-label | not stated | — | — |
| CV2OverrideValueInv | output | write | source-label | not stated | — | — |
| CV3OverrideValueInv | output | write | source-label | not stated | — | — |
| CV1TrackValueInv | output | write | source-label | not stated | — | — |
| CV2TrackValueInv | output | write | source-label | not stated | — | — |
| CV3TrackValueInv | output | write | source-label | not stated | — | — |
| CV1EUSpanInv | output | write | source-label | not stated | — | — |
| CV2EUSpanInv | output | write | source-label | not stated | — | — |
| CV3EUSpanInv | output | write | source-label | not stated | — | — |
| CV1LimitsInv | output | write | source-label | not stated | — | — |
| CV2LimitsInv | output | write | source-label | not stated | — | — |
| CV3LimitsInv | output | write | source-label | not stated | — | — |
| CV1ROCLimitInv | output | write | source-label | not stated | — | — |
| CV2ROCLimitInv | output | write | source-label | not stated | — | — |
| CV3ROCLimitInv | output | write | source-label | not stated | — | — |
| CV1HandFBInv | output | write | source-label | not stated | — | — |
| CV2HandFBInv | output | write | source-label | not stated | — | — |
| CV3HandFBInv | output | write | source-label | not stated | — | — |
| CV1ModelGainInv | output | write | source-label | not stated | — | — |
| CV2ModelGainInv | output | write | source-label | not stated | — | — |
| CV3ModelGainInv | output | write | source-label | not stated | — | — |
| CV1ModelTCInv | output | write | source-label | not stated | — | — |
| CV2ModelTCInv | output | write | source-label | not stated | — | — |
| CV3ModelTCInv | output | write | source-label | not stated | — | — |
| CV1ModelDTInv | output | write | source-label | not stated | — | — |
| CV2ModelDTInv | output | write | source-label | not stated | — | — |
| CV3ModelDTInv | output | write | source-label | not stated | — | — |
| CV1RespTCInv | output | write | source-label | not stated | — | — |
| CV2RespTCInv | output | write | source-label | not stated | — | — |
| CV3RespTCInv | output | write | source-label | not stated | — | — |
| CV1TargetInv | output | write | source-label | not stated | — | — |
| CV2TargetInv | output | write | source-label | not stated | — | — |
| CV3TargetInv | output | write | source-label | not stated | — | — |

<a id="table-5"></a>

### Description — operands (table-5)

Language: shared or unspecified; form: unspecified; instruction: CC.

| Name | Description |
| --- | --- |
| CV1 | Is in Manual mode |
| CV2 | Is driven to its target value (CV2 = Target1stCV) |
| CV3 | Is the active control (CV3 = Act1stCV) |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| CV1 | unknown | unknown | unknown | not stated | — | — |
| CV2 | unknown | unknown | unknown | not stated | — | — |
| CV3 | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.
- ST / instruction: TimingMode = 0 (Periodic) while executing these function blocks in a Periodic Task
- ST / instruction: TimingMode = 1 (Oversample)
- ST / instruction: In either case, if the Periodic Task time is dynamically changed, or the OversampleDT is dynamically changed, the block will perform a ModelInit.
- ST / instruction: The following TimingMode setting are not recommended due to jitter in DeltaT:
- ST / instruction: TimingMode = 0 (Periodic) while executing these function blocks in a Continuous or Event Task
- ST / instruction: TimingMode = 2 (RealTimeSample)

## Source uncertainties and extraction notices

- **missing-source-type** (table-5, CV1): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-5, CV2): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-5, CV3): The source has no separate data-type value for this field; consult its description and format.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/proc-drives-proc-control/cc.html` — SHA-256 `c79f2841d70cb220995f84cc283ece5ac7a35d1d9669b7ab3a100362f4798810`
  - Instruction Set → proc-drives-proc-control → Coordinated Control (CC)
