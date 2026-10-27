# Discrete 3-State Device (D3SD)

Logix Designer v34 · instruction

The D3SD instruction controls a discrete device having three possible states, such as fast/slow/off or forward/stop/reverse.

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
| FBD | unspecified | table-2 | table-3, table-4 |
| ST | instruction | table-1 | table-3, table-4 |

## Source syntax

**ST**

```text
D3SD(D3SD_tag)
```

| D3SD argument | Position | Matching source fields |
| --- | --- | --- |
| D3SD_tag | 1 | table-1 row 1; table-2 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Structured Text — operands (table-1)

Language: ST; form: instruction; instruction: D3SD.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| D3SD tag | DISCRETE_3STATE | structure | D3SD structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| D3SD tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Function Block — operands (table-2)

Language: FBD; form: unspecified; instruction: D3SD.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| D3SD tag | DISCRETE_3STATE | structure | D3SD structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| D3SD tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### DISCRETE_3STATE Structure — members (table-3)

Language: FBD; form: unspecified; instruction: D3SD; structure: DISCRETE_3STATE.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| Prog0Command | BOOL | Program state 0 command. This input determines the device state when the device is in Program control. If true, the device is commanded to the 0 state. Default is false. |
| Prog1Command | BOOL | Program state 1 command. This input determines the device state when the device is in Program control. If true, the device is commanded to the 1 state. Default is false. |
| Prog2Command | BOOL | Program state 2 command. This input determines the device state when the device is in Program control. If true, the device is commanded to the 2 state. Default is false. |
| Oper0Req | BOOL | Operator state 0 request. Set to true by the operator interface to place the device into the 0 state when the device is in Operator control. Default is false. |
| Oper1Req | BOOL | Operator state 1 request. Set true by the operator interface to place the device into the 1 state when the device is in Operator control. Default is false. |
| Oper2Req | BOOL | Operator state 2 request. Set to true by the operator interface to place the device into the 2 state when the device is in Operator control. Default is false. |
| State0Perm | BOOL | State 0 permissive. Unless in Hand or Override mode, this input must be true for the device to enter the 0 state. This input has no effect if the device is already in the 0 state. Default is true. |
| State1Perm | BOOL | State 1 permissive. Unless in Hand or Override mode, this input must be true for the device to enter the 1 state. This input has no effect if the device is already in the 1 state. Default is true. |
| State2Perm | BOOL | State 2 permissive. Unless in Hand or Override mode, this input must be true for the device to enter the 2 state. This input has no effect if the device is already in the 2 state. Default is true. |
| FB0 | BOOL | The first feedback input available to the instruction. Default is false. |
| FB1 | BOOL | The second feedback input available to the instruction. Default is false. |
| FB2 | BOOL | The third feedback input available to the instruction. Default is false. |
| FB3 | BOOL | The fourth feedback input available to the instruction. Default is false. |
| HandFB0 | BOOL | Hand feedback state 0. This input from a field hand/off/auto station shows the requested state of the field device. True indicates the field device is being requested to enter the 0 state; false indicates the field device is being requested to enter some other state. Default is false. |
| HandFB1 | BOOL | Hand feedback state 1. This input from a field hand/off/auto station shows the requested state of the field device. True indicates the field device is being requested to enter the 1 state; false indicates the field device is being requested to enter some other state. Default is false. |
| HandFB2 | BOOL | Hand feedback state 2. This input from a field hand/off/auto station shows the requested state of the field device. True indicates the field device is being requested to enter the 2 state; false indicates the field device is being requested to enter some other state. Default is false. |
| FaultTime | REAL | Fault time value. Configure the value in seconds of the time to allow the device to reach a newly commanded state. Set FaultTime = 0 to disable the fault timer. If this value is invalid, the instruction assumes a value of zero and sets the appropriate bit in Status. Valid = any float 0.0 Default = 0.0 |
| FaultAlarmLatch | BOOL | Fault alarm latch input. When true and FaultAlarm is true, latch FaultAlarm. To unlatch FaultAlarm, set FaultAlmUnlatch to true or clear FaultAlarmLatch to false. Default is false. |
| FaultAlmUnLatch | BOOL | Fault alarm unlatch input. Set this input to true when FaultAlarmLatch is set to unlatch FaultAlarm. The instruction clears this input to false. Default is false. |
| OverrideOnInit | BOOL | Override on initialization request. If this bit is true, then during instruction first scan, the instruction is placed in Operator control with Override true and Hand false. If ProgHandReq is true, then Override is cleared to false and Hand is set to true. Default is false. |
| OverrideOnFault | BOOL | Override on fault request. Set this value to true if the device should go to Override mode and enter the Override State on a fault alarm. After the fault alarm is removed, the instruction is placed in Operator control. Default is false. |
| Out0State0 | BOOL | Output 0 state 0 input. This value determines the value of Output0 when the device is in the 0 state. Default is false. |
| Out0State1 | BOOL | Output 0 state 1 input. This value determines the value of Output0 when the device is in the 1 state. Default is false. |
| Out0State2 | BOOL | Output 0 state 2 input. This value determines the value of Output0 when the device is in the 2 state. Default is false. |
| Out1State0 | BOOL | Output 1 state 0 input. This value determines the value of Output1 when the device is in the 0 state. Default is false. |
| Out1State1 | BOOL | Output 1 state 1 input. This value determines the value of Output1 when the device is in the 1 state. Default is false. |
| Out1State2 | BOOL | Output 1 state 2 input. This value determines the value of Output1 when the device is in the 2 state. Default is false. |
| Out2State0 | BOOL | Output 2 state 0 input. This value determines the value of Output2 when the device is in the 0 state. Default is false. |
| Out2State1 | BOOL | Output 2 state 1 input. This value determines the value of Output2 when the device is in the 1 state. Default is false. |
| Out2State2 | BOOL | Output 2 state 2 input. This value determines the value of Output2 when the device is in the 2 state. Default is false. |
| OverrideState | DINT | Override state input. Set this input to indicate the state of the device when in Override mode. 2 = Device should go to the 2 state 1 = Device should go to the 1 state 0 = Device should go to the 0 state An invalid value sets the appropriate bit in Status. Valid = 0 to 2 Default = 0 |
| FB0State0 | BOOL | Feedback 0 state 0 input. This value determines the expected value of FB0 when the device is in the 0 state. Default is false. |
| FB0State1 | BOOL | Feedback 0 state 1 input. This value determines the expected value of FB0 when the device is in the 1 state. Default is false. |
| FB0State2 | BOOL | Feedback 0 state 2 input. This value determines the expected value of FB0 when the device is in the 2 state. Default is false. |
| FB1State0 | BOOL | Feedback 1 state 0 input. This value determines the expected value of FB1 when the device is in the 0 state. Default is false. |
| FB1State1 | BOOL | Feedback 1 state 1 input. This value determines the expected value of FB1 when the device is in the 1 state. Default is false. |
| FB1State2 | BOOL | Feedback 1 state 2 input. This value determines the expected value of FB1 when the device is in the 2 state. Default is false. |
| FB2State0 | BOOL | Feedback 2 state 0 input. This value determines the expected value of FB2 when the device is in the 0 state. Default is false. |
| FB2State1 | BOOL | Feedback 2 state 1 input. This value determines the expected value of FB2 when the device is in the 1 state. Default is false. |
| FB2State2 | BOOL | Feedback 2 state 2 input. This value determines the expected value of FB2 when the device is in the 2 state. Default is false. |
| FB3State0 | BOOL | Feedback 3 state 0 input. This value determines the expected value of FB3 when the device is in the 0 state. Default is false. |
| FB3State1 | BOOL | Feedback 3 state 1 input. This value determines the expected value of FB3 when the device is in the 1 state. Default is false. |
| FB3State2 | BOOL | Feedback 3 state 2 input. This value determines the expected value of FB3 when the device is in the 2 state. Default is false. |
| ProgProgReq | BOOL | Program program request. Set to true by the user program to request Program control. Ignored if ProgOperReq is true. Holding this true and ProgOperReq false locks the instruction in Program control. Default is false. |
| ProgOperReq | BOOL | Program operator request. Set to true by the user program to request operator control. Holding this true locks the instruction in Operator control. Default is false. |
| ProgOverrideReq | BOOL | Program override request. Set to true by the user program to request the device to enter Override mode. Ignored if ProgHandReq is true. Default is false. |
| ProgHandReq | BOOL | Program hand request. Set to true by the user program to request the device to enter Hand mode. Default is false. |
| OperProgReq | BOOL | Operator program request. Set to true by the operator interface to request Program control. The instruction clears this input to false. Default is false. |
| OperOperReq | BOOL | Operator operator request. Set to true by the operator interface to request Operator control. The instruction clears this input to false. Default is false. |
| ProgValueReset | BOOL | Reset program control values. When true, all the program request inputs are cleared to false at each execution of the instruction. Default is false. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| Prog0Command | input | read | source-label | not stated | Default is false. | — |
| Prog1Command | input | read | source-label | not stated | Default is false. | — |
| Prog2Command | input | read | source-label | not stated | Default is false. | — |
| Oper0Req | input | read | source-label | not stated | Default is false. | — |
| Oper1Req | input | read | source-label | not stated | Default is false. | — |
| Oper2Req | input | read | source-label | not stated | Default is false. | — |
| State0Perm | input | read | source-label | not stated | Default is true. | — |
| State1Perm | input | read | source-label | not stated | Default is true. | — |
| State2Perm | input | read | source-label | not stated | Default is true. | — |
| FB0 | input | read | source-label | not stated | Default is false. | — |
| FB1 | input | read | source-label | not stated | Default is false. | — |
| FB2 | input | read | source-label | not stated | Default is false. | — |
| FB3 | input | read | source-label | not stated | Default is false. | — |
| HandFB0 | input | read | source-label | not stated | Default is false. | — |
| HandFB1 | input | read | source-label | not stated | Default is false. | — |
| HandFB2 | input | read | source-label | not stated | Default is false. | — |
| FaultTime | input | read | source-label | not stated | Default = 0.0 | Valid = any float 0.0 Default = 0.0 |
| FaultAlarmLatch | input | read | source-label | not stated | Default is false. | — |
| FaultAlmUnLatch | input | read | source-label | not stated | Default is false. | — |
| OverrideOnInit | input | read | source-label | not stated | Default is false. | — |
| OverrideOnFault | input | read | source-label | not stated | Default is false. | — |
| Out0State0 | input | read | source-label | not stated | Default is false. | — |
| Out0State1 | input | read | source-label | not stated | Default is false. | — |
| Out0State2 | input | read | source-label | not stated | Default is false. | — |
| Out1State0 | input | read | source-label | not stated | Default is false. | — |
| Out1State1 | input | read | source-label | not stated | Default is false. | — |
| Out1State2 | input | read | source-label | not stated | Default is false. | — |
| Out2State0 | input | read | source-label | not stated | Default is false. | — |
| Out2State1 | input | read | source-label | not stated | Default is false. | — |
| Out2State2 | input | read | source-label | not stated | Default is false. | — |
| OverrideState | input | read | source-label | not stated | Default = 0 | Valid = 0 to 2 Default = 0 |
| FB0State0 | input | read | source-label | not stated | Default is false. | — |
| FB0State1 | input | read | source-label | not stated | Default is false. | — |
| FB0State2 | input | read | source-label | not stated | Default is false. | — |
| FB1State0 | input | read | source-label | not stated | Default is false. | — |
| FB1State1 | input | read | source-label | not stated | Default is false. | — |
| FB1State2 | input | read | source-label | not stated | Default is false. | — |
| FB2State0 | input | read | source-label | not stated | Default is false. | — |
| FB2State1 | input | read | source-label | not stated | Default is false. | — |
| FB2State2 | input | read | source-label | not stated | Default is false. | — |
| FB3State0 | input | read | source-label | not stated | Default is false. | — |
| FB3State1 | input | read | source-label | not stated | Default is false. | — |
| FB3State2 | input | read | source-label | not stated | Default is false. | — |
| ProgProgReq | input | read | source-label | not stated | Default is false. | — |
| ProgOperReq | input | read | source-label | not stated | Default is false. | — |
| ProgOverrideReq | input | read | source-label | not stated | Default is false. | — |
| ProgHandReq | input | read | source-label | not stated | Default is false. | — |
| OperProgReq | input | read | source-label | not stated | Default is false. | — |
| OperOperReq | input | read | source-label | not stated | Default is false. | — |
| ProgValueReset | input | read | source-label | not stated | Default is false. | — |

<a id="table-4"></a>

### DISCRETE_3STATE Structure — members (table-4)

Language: FBD; form: unspecified; instruction: D3SD; structure: DISCRETE_3STATE.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. |
| Out0 | BOOL | The first output of the instruction. |
| Out1 | BOOL | The second output of the instruction. |
| Out2 | BOOL | The third output of the instruction. |
| Device0State | BOOL | Device state 0 output. True when the device is commanded to the 0 state and the feedback indicates the device really is in the 0 state. |
| Device1State | BOOL | Device state 1 output. True when the device is commanded to the 1 state and the feedback indicates the device really is in the 1 state. |
| Device2State | BOOL | Device state 2 output. True when the device is commanded to the 2 state and the feedback indicates the device really is in the 2 state. |
| Command0Status | BOOL | Device state 0 command status. True when the device is being commanded to the 0 state; false when the device is being commanded to some other state. |
| Command1Status | BOOL | Device state 1 command status. True when the device is being commanded to the 1 state; false when the device is being commanded to some other state. |
| Command2Status | BOOL | Device state 2 command status. True when the device is being commanded to the 2 state; false when the device is being commanded to some other state. |
| FaultAlarm | BOOL | Fault alarm output. True if the device has been commanded to a new state, and the FaultTime has expired without the feedback indicating that the new state has actually been reached. Also set to true if, after reaching a commanded state, the feedbacks suddenly indicate that the device is no longer in the commanded state. |
| ModeAlarm | BOOL | Mode alarm output. True if the device is in operator control and a ProgxCommand input requests a state which is different from the state currently commanded by the operator. This alarm is intended as a reminder that a device was left in Operator control. |
| ProgOper | BOOL | Program/operator control indicator. True when in Program control. False when in Operator control. |
| Override | BOOL | Override mode. True when the device is in the Override mode. |
| Hand | BOOL | Hand mode. True when the device is in the Hand mode. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| FaultTimeInv (Status.1) | BOOL | Invalid FaultTime value. The instruction sets FaultTime = 0. |
| OverrideStateInv (Status.2) | BOOL | The Override value is out of range. It prevents the instruction from entering the Override state. |
| ProgCommandInv (Status.3) | BOOL | Multiple program state command bits are set at the same time. Refer to Commanded State in Program Control section. |
| OperReqInv (Status.4) | BOOL | Multiple operator state request bits are set at the same time. Refer to Commanded State in Program Control section. |
| HandCommandInv (Status.5) | BOOL | Multiple hand feedback state request bits are set at the same time. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Out0 | output | write | source-label | not stated | — | — |
| Out1 | output | write | source-label | not stated | — | — |
| Out2 | output | write | source-label | not stated | — | — |
| Device0State | output | write | source-label | not stated | — | — |
| Device1State | output | write | source-label | not stated | — | — |
| Device2State | output | write | source-label | not stated | — | — |
| Command0Status | output | write | source-label | not stated | — | — |
| Command1Status | output | write | source-label | not stated | — | — |
| Command2Status | output | write | source-label | not stated | — | — |
| FaultAlarm | output | write | source-label | not stated | — | — |
| ModeAlarm | output | write | source-label | not stated | — | — |
| ProgOper | output | write | source-label | not stated | — | — |
| Override | output | write | source-label | not stated | — | — |
| Hand | output | write | source-label | not stated | — | — |
| Status | output | write | source-label | not stated | — | — |
| InstructFault (Status.0) | output | write | source-label | not stated | — | — |
| FaultTimeInv (Status.1) | output | write | source-label | not stated | — | — |
| OverrideStateInv (Status.2) | output | write | source-label | not stated | — | — |
| ProgCommandInv (Status.3) | output | write | source-label | not stated | — | — |
| OperReqInv (Status.4) | output | write | source-label | not stated | — | — |
| HandCommandInv (Status.5) | output | write | source-label | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14800.htm` — SHA-256 `b3d2b4cb91e3ea9e8af9ca89eafae67a882eaf0d628c2468328da6c69ae39266`
  - Instruction Set → Process Control Instructions → Discrete 3-State Device (D3SD)
- `19269.htm` — SHA-256 `dac41636e81f6497a7951fc2282759570e8dda0ca896b0aa22fc444c0154c639`
  - Instruction Set → Process Control Instructions → Discrete 3-State Device (D3SD)
