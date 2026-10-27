# Discrete 2-State Device (D2SD)

Logix Designer v34 · instruction

The D2SD instruction controls a discrete device which has only two possible states (such as on/off or open/closed).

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
D2SD(D2SD_tag)
```

| D2SD argument | Position | Matching source fields |
| --- | --- | --- |
| D2SD_tag | 1 | table-1 row 1; table-2 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Structured Text — operands (table-1)

Language: ST; form: instruction; instruction: D2SD.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| D2SD tag | DISCRETE_2STATE | Structure | D2SD structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| D2SD tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Function Block — operands (table-2)

Language: FBD; form: unspecified; instruction: D2SD.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| D2SD tag | DISCRETE_2STATE | Structure | D2SD structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| D2SD tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### DISCRETE_2STATE Structure — members (table-3)

Language: FBD; form: unspecified; instruction: D2SD; structure: DISCRETE_2STATE.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| ProgCommand | BOOL | Used to determine CommandStatus when the device is in Program control. When true, the device is commanded to the 1 state; when false, the device is commanded to the 0 state. Default is false. |
| Oper0Req | BOOL | Operator state 0 request. Set by the operator interface to place the device in the 0 state when the device is in Operator control. Default is false. |
| Oper1Req | BOOL | Operator state 1 request. Set by the operator interface to place the device in the 1 state when the device is in Operator control. Default is false. |
| State0Perm | BOOL | State 0 permissive. Unless in Hand or Override mode, this input must be set for the device to enter the 0 state. This input has no effect for a device already in the 0 state. Default is true. |
| State1Perm | BOOL | State 1 permissive. Unless in the Hand or Override mode, this input must be set for the device to enter the 1 state. This input has no effect for a device already in the 1 state. Default is true. |
| FB0 | BOOL | The first feedback input available to the D2SD instruction. Default is false. |
| FB1 | BOOL | The second feedback input available to the D2SD instruction. Default is false. |
| HandFB | BOOL | Hand feedback input. This input is from a field hand/off/auto station and it shows the requested state of the field device. When true, the field device is being requested to enter the 1 state; when false, the field device is being requested to enter the 0 state. Default is false. |
| FaultTime | REAL | Fault time value. Configure the value in seconds of the time to allow the device to reach a newly commanded state. Set FaultTime = 0 to disable the fault timer. If this value is invalid, the instruction assumes a value of zero and sets the appropriate bit in Status. Valid = any float 0.0 Default = 0.0 |
| FaultAlarmLatch | BOOL | Fault alarm latch input. When true and FaultAlarm is true, latch FaultAlarm. To unlatch FaultAlarm set FaultAlmUnlatch to true or clear FaultAlarmLatch to false. Default is false. |
| FaultAlmUnLatch | BOOL | Fault alarm unlatch input. Set FaultAlmUnLatch when FaultAlarmLatch is set to unlatch FaultAlarm. The instruction clears this input to false. Default is false. |
| OverrideOnInit | BOOL | Override on initialization request. If this bit is true, then during instruction first scan, the 2-state device is placed in Operator control, Override is set to true, and Hand is cleared to false. If ProgHandReq is true, then Override is cleared to false and Hand is set to true. Default is false. |
| OverrideOnFault | BOOL | Override on fault request. Set OverrideOnFault to true if the device should go to Override mode and enter the OverrideState on a fault alarm. After the fault alarm is removed, the 2-state device is placed in Operator control. Default is false. |
| OutReverse | BOOL | Reverse default out state. The default state of Out is cleared to false when commanded to state 0, and set to true when commanded to state 1. When OutReverse is true, Out is set to true when commanded to state 0, and cleared to false when commanded to state 1. Default is false. |
| OverrideState | BOOL | Override state input. Configure this value to specify the state of the device when the device is in Override mode. True indicates the device should go to the 1 state; false indicates the device should go to the 0 state. Default is false. |
| FB0State0 | BOOL | Feedback 0 state 0 input. Configure the state of the FB0 when the device is in the 0 state. Default is false. |
| FB0State1 | BOOL | Feedback 0 state 1 input. Configure the state of the FB0 when the device is in the 1 state. Default is false. |
| FB1State0 | BOOL | Feedback 1 state 0 input. Configure the state of the FB1 when the device is in the 0 state. Default is false. |
| FB1State1 | BOOL | Feedback 1 state 1 input. Configure the state of the FB1 when the device is in the 1 state. Default is false. |
| ProgProgReq | BOOL | Program program request. Set to true by the user program to request Program control. Ignored if ProgOperReq is true. Holding this true and ProgOperReq false locks the instruction into Program control. Default is false. |
| ProgOperReq | BOOL | Program operator request. Set to true by the user program to request Operator control. Holding this true locks the instruction into Operator control. Default is false. |
| ProgOverrideReq | BOOL | Program override request. Set to true by the user program to request the device to enter Override mode. Ignored if ProgHandReq is true. Default is false. |
| ProgHandReq | BOOL | Program hand request. Set to true by the user program to request the device to enter Hand mode. Default is false. |
| OperProgReq | BOOL | Operator program request. Set to true by the operator interface to request Program control. The instruction clears this input to false. Default is false. |
| OperOperReq | BOOL | Operator operator request. Set to true by the operator interface to request Operator control. The instruction clears this input to false. Default is false. |
| ProgValueReset | BOOL | Reset program control values. When true, all the program request inputs are cleared to false at each execution of the instruction. Default is false. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| ProgCommand | input | read | source-label | not stated | Default is false. | — |
| Oper0Req | input | read | source-label | not stated | Default is false. | — |
| Oper1Req | input | read | source-label | not stated | Default is false. | — |
| State0Perm | input | read | source-label | not stated | Default is true. | — |
| State1Perm | input | read | source-label | not stated | Default is true. | — |
| FB0 | input | read | source-label | not stated | Default is false. | — |
| FB1 | input | read | source-label | not stated | Default is false. | — |
| HandFB | input | read | source-label | not stated | Default is false. | — |
| FaultTime | input | read | source-label | not stated | Default = 0.0 | Valid = any float 0.0 Default = 0.0 |
| FaultAlarmLatch | input | read | source-label | not stated | Default is false. | — |
| FaultAlmUnLatch | input | read | source-label | not stated | Default is false. | — |
| OverrideOnInit | input | read | source-label | not stated | Default is false. | — |
| OverrideOnFault | input | read | source-label | not stated | Default is false. | — |
| OutReverse | input | read | source-label | not stated | default out state. | — |
| OverrideState | input | read | source-label | not stated | Default is false. | — |
| FB0State0 | input | read | source-label | not stated | Default is false. | — |
| FB0State1 | input | read | source-label | not stated | Default is false. | — |
| FB1State0 | input | read | source-label | not stated | Default is false. | — |
| FB1State1 | input | read | source-label | not stated | Default is false. | — |
| ProgProgReq | input | read | source-label | not stated | Default is false. | — |
| ProgOperReq | input | read | source-label | not stated | Default is false. | — |
| ProgOverrideReq | input | read | source-label | not stated | Default is false. | — |
| ProgHandReq | input | read | source-label | not stated | Default is false. | — |
| OperProgReq | input | read | source-label | not stated | Default is false. | — |
| OperOperReq | input | read | source-label | not stated | Default is false. | — |
| ProgValueReset | input | read | source-label | not stated | Default is false. | — |

<a id="table-4"></a>

### DISCRETE_2STATE Structure — members (table-4)

Language: FBD; form: unspecified; instruction: D2SD; structure: DISCRETE_2STATE.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. |
| Out | BOOL | The output of the 2-state instruction. |
| Device0State | BOOL | Device 0 state output. Set to true when the device is commanded to the 0 state and the feedbacks indicate the device really is in the 0 state. |
| Device1State | BOOL | Device 1 state output. Set to true when the device is commanded to the 1 state and the feedbacks indicate the device really is in the 1 state. |
| CommandStatus | BOOL | Command status output. Set to true when the device is being commanded to the 1 state and cleared when the device is being commanded to the 0 state. |
| FaultAlarm | BOOL | Fault alarm output. Set to true if the device was commanded to a new state and the FaultTime has expired without the feedbacks indicating that the new state has actually been reached. Also set to true if, after reaching a commanded state, the feedbacks suddenly indicate that the device is no longer in the commanded state. |
| ModeAlarm | BOOL | Mode alarm output. Set to true if the device is in Operator control and a program command changes to a state which is different from the state currently commanded by the operator. This alarm is intended as a reminder that a device was left in Operator control. |
| ProgOper | BOOL | Program/Operator control indicator. True when in Program control. False when in Operator control. |
| Override | BOOL | Override mode. True when the device is in the Override mode. |
| Hand | BOOL | Hand mode. True when the device is in the Hand mode. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| FaultTimeInv (Status.1) | BOOL | Invalid FaultTime value. The instruction sets FaultTime = 0. |
| OperReqInv (Status.2) | BOOL | Both operator state request bits are true. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Out | output | write | source-label | not stated | — | — |
| Device0State | output | write | source-label | not stated | — | — |
| Device1State | output | write | source-label | not stated | — | — |
| CommandStatus | output | write | source-label | not stated | — | — |
| FaultAlarm | output | write | source-label | not stated | — | — |
| ModeAlarm | output | write | source-label | not stated | — | — |
| ProgOper | output | write | source-label | not stated | — | — |
| Override | output | write | source-label | not stated | — | — |
| Hand | output | write | source-label | not stated | — | — |
| Status | output | write | source-label | not stated | — | — |
| InstructFault (Status.0) | output | write | source-label | not stated | — | — |
| FaultTimeInv (Status.1) | output | write | source-label | not stated | — | — |
| OperReqInv (Status.2) | output | write | source-label | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction. See Data Conversion.
- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14801.htm` — SHA-256 `9a7a53306621f0e6f8fd8eda017936adce4d6b10c3792486c5684eb4c5aac206`
  - Instruction Set → Process Control Instructions → Discrete 2-State Device (D2SD)
- `19268.htm` — SHA-256 `c21faa24a29ca7c5cbbf634d6350528530493b39b3c9b7e9c6fa752c60c447c8`
  - Instruction Set → Process Control Instructions → Discrete 2-State Device (D2SD)
