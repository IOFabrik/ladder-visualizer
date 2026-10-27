# Process Motor (PMTR)

Logix Designer v38 · instruction

The Process Motor (PMTR) instruction monitors and controls a fixed single-speed, two-speed, or reversing motor using a full-voltage contactor or intelligent motor controller (soft starter).

This information applies to CompactLogix 5380P, ControlLogix 5580P, and ControlLogix 5590P controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 | table-7, table-8, table-9, table-10, table-11, table-12, table-13 |
| FBD | unspecified | table-1 | table-7, table-8, table-9, table-10, table-11, table-12, table-13 |
| ST | instruction | table-1 | table-7, table-8, table-9, table-10, table-11, table-12, table-13 |

## Source syntax

**ST**

```text
PMTR (PMTRTag, Ref_Ctrl_Set tag, Ref_Ctrl_Cmd tag, Ref_Ctrl_Sts tag, BusObj tag, Ref_FaultCodeList tag);
```

| PMTR argument | Position | Matching source fields |
| --- | --- | --- |
| PMTRTag | 1 | No documented matching type/role |
| Ref_Ctrl_Set tag | 2 | No documented matching type/role |
| Ref_Ctrl_Cmd tag | 3 | No documented matching type/role |
| Ref_Ctrl_Sts tag | 4 | No documented matching type/role |
| BusObj tag | 5 | No documented matching type/role |
| Ref_FaultCodeList tag | 6 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Configuration Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: PMTR.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PlantPAx Control | P_MOTOR_DISCRETE | tag | Data structure required for proper operation of instruction. |
| Ref_Ctrl_Set | RAC_ITF_DVC_PWRDISCRETE_SET | tag | Power Discrete Device Object Settings Interface. |
| Ref_Ctrl_Cmd | RAC_ITF_DVC_PWRDISCRETE_CMD | tag | Power Discrete Device Object Command Interface. |
| Ref_Ctrl_Sts | RAC_ITF_DVC_PWRDISCRETE_STS | tag | Power Discrete Device Object Status Interface. |
| BusObj | BUS_OBJ | tag | Bus component. |
| Ref_FaultCodeList | RAC_CODE_DESCRIPTION[x] | tag | Fault Code to Fault Description lookup table for intelligent motor controller. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PlantPAx Control | unknown | unknown | unknown | not stated | — | — |
| Ref_Ctrl_Set | unknown | unknown | unknown | not stated | — | — |
| Ref_Ctrl_Cmd | unknown | unknown | unknown | not stated | — | — |
| Ref_Ctrl_Sts | unknown | unknown | unknown | not stated | — | — |
| BusObj | unknown | unknown | unknown | not stated | — | — |
| Ref_FaultCodeList | unknown | unknown | unknown | not stated | — | — |

<a id="table-7"></a>

### RAC_ITF_DVC_PWRDISCRETE_SET Structure — members (table-7)

Language: shared or unspecified; form: unspecified; instruction: PMTR; structure: RAC_ITF_DVC_PWRDISCRETE_SET.

| Members | Data Type | Description |
| --- | --- | --- |
| InhibitCmd | BOOL | 1=Inhibit user Commands from external sources; 0=AllowControl |
| InhibitSet | BOOL | 1=Inhibit user Settings from external sources; 0=Allow |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| InhibitCmd | unknown | unknown | unknown | not stated | — | — |
| InhibitSet | unknown | unknown | unknown | not stated | — | — |

<a id="table-8"></a>

### RAC_ITF_DVC_PWRDISCRETE_CMD Structure — members (table-8)

Language: shared or unspecified; form: unspecified; instruction: PMTR; structure: RAC_ITF_DVC_PWRDISCRETE_CMD.

| Members | Data Type | Description |
| --- | --- | --- |
| bCmd | INT | Commands (Bit Overlay) |
| Physical | BOOL | Operate as a physical device |
| Virtual | BOOL | Operate as a virtual device |
| ResetWarn | BOOL | Reset Warning Status |
| ResetFault | BOOL | Reset Fault Status |
| Activate | BOOL | Activate Output Power Structure |
| Deactivate | BOOL | DeActivate Output Power Structure |
| CmdDir | BOOL | Command Direction; 0=Forward, 1=Reverse |
| Jog | BOOL | Jog Command |
| Fast | BOOL | Fast speed of a two-speed device |
| Slow | BOOL | Slow Speed of a two-speed device |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| bCmd | unknown | unknown | unknown | not stated | — | — |
| Physical | unknown | unknown | unknown | not stated | — | — |
| Virtual | unknown | unknown | unknown | not stated | — | — |
| ResetWarn | unknown | unknown | unknown | not stated | — | — |
| ResetFault | unknown | unknown | unknown | not stated | — | — |
| Activate | unknown | unknown | unknown | not stated | — | — |
| Deactivate | unknown | unknown | unknown | not stated | — | — |
| CmdDir | unknown | unknown | unknown | not stated | — | — |
| Jog | unknown | unknown | unknown | not stated | — | — |
| Fast | unknown | unknown | unknown | not stated | — | — |
| Slow | unknown | unknown | unknown | not stated | — | — |

<a id="table-9"></a>

### RAC_ITF_DVC_PWRDISCRETE_STS Structure — members (table-9)

Language: shared or unspecified; form: unspecified; instruction: PMTR; structure: RAC_ITF_DVC_PWRDISCRETE_STS.

| Members | Data Type | Description |
| --- | --- | --- |
| eState | DINT | Enumerated state value: 0=Unused 1=Initializing 2=Disconnected 3=Disconnecting, 4=Connecting, 5=Idle, 6=Configuring, 7=Available |
| FirstWarning | RAC_UDT_EVENT | First Warning |
| FirstFault | RAC_UDT_EVENT | First Fault |
| eCmdFail | DINT | Enumerated command failure code |
| bSts | INT | Status (Bit Overlay) |
| Physical | BOOL | 1=Operating as a physical device |
| Virtual | BOOL | 1=Operating as a virtual device |
| Connected | BOOL | Connected Status |
| Available | BOOL | Available Status |
| Warning | BOOL | Warning |
| Faulted | BOOL | Faulted |
| Ready | BOOL | 1=Device is active (Power Structure Active) |
| Active | BOOL | 1=Device is active (Power Structure Active) |
| CmdDir | BOOL | Command direction; 1=Reverse, 0=Forward |
| ActDir | BOOL | Actual direction; 1=Reverse, 0=Forward |
| CmdSpd | BOOL | 1 = Motor is Commanded to run fast 0 = slow |
| Fast | BOOL | Fast speed selected (two-speed device) |
| Slow | BOOL | Slow speed selected (two-speed device) |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| eState | unknown | unknown | unknown | not stated | — | — |
| FirstWarning | unknown | unknown | unknown | not stated | — | — |
| FirstFault | unknown | unknown | unknown | not stated | — | — |
| eCmdFail | unknown | unknown | unknown | not stated | — | — |
| bSts | unknown | unknown | unknown | not stated | — | — |
| Physical | unknown | unknown | unknown | not stated | — | — |
| Virtual | unknown | unknown | unknown | not stated | — | — |
| Connected | unknown | unknown | unknown | not stated | — | — |
| Available | unknown | unknown | unknown | not stated | — | — |
| Warning | unknown | unknown | unknown | not stated | — | — |
| Faulted | unknown | unknown | unknown | not stated | — | — |
| Ready | unknown | unknown | unknown | not stated | — | — |
| Active | unknown | unknown | unknown | not stated | — | — |
| CmdDir | unknown | unknown | unknown | not stated | — | — |
| ActDir | unknown | unknown | unknown | not stated | — | — |
| CmdSpd | unknown | unknown | unknown | not stated | — | — |
| Fast | unknown | unknown | unknown | not stated | — | — |
| Slow | unknown | unknown | unknown | not stated | — | — |

<a id="table-10"></a>

### BUS_OBJ Structure — members (table-10)

Language: shared or unspecified; form: unspecified; instruction: PMTR; structure: BUS_OBJ.

| Members | Data Type | Description |
| --- | --- | --- |
| Inp_Cmd | DINT | Input to assert commands |
| Out_Cmd | DINT | Resultant commands |
| Inp_CmdLLH | DINT | Input for level normally high commands |
| Out_CmdLLH | DINT | Resultant line level high commands |
| Inp_Sts | DINT | Input to assert status |
| Out_Sts | DINT | Resultant status |
| Inp_CmdAck | DINT | Input to assert a command acknowledgement |
| Out_CmdAck | DINT | Resultant command acknowledgements |
| Inp_SeverityMax | DINT | Input: maximum alarm severity |
| Out_SeverityMax | DINT | Resultant of maximum alarm severity |
| Cfg_CmdMask | DINT | Propagation mask for commands |
| Cfg_CmdLLHMask | DINT | Propagation mask for line level high commands |
| Cfg_StsMask | DINT | Propagation mask for status |
| Ref_Index | DINT | Bus array index |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Inp_Cmd | unknown | unknown | unknown | not stated | — | — |
| Out_Cmd | unknown | unknown | unknown | not stated | — | — |
| Inp_CmdLLH | unknown | unknown | unknown | not stated | — | — |
| Out_CmdLLH | unknown | unknown | unknown | not stated | — | — |
| Inp_Sts | unknown | unknown | unknown | not stated | — | — |
| Out_Sts | unknown | unknown | unknown | not stated | — | — |
| Inp_CmdAck | unknown | unknown | unknown | not stated | — | — |
| Out_CmdAck | unknown | unknown | unknown | not stated | — | — |
| Inp_SeverityMax | unknown | unknown | unknown | not stated | — | — |
| Out_SeverityMax | unknown | unknown | unknown | not stated | — | — |
| Cfg_CmdMask | unknown | unknown | unknown | not stated | — | — |
| Cfg_CmdLLHMask | unknown | unknown | unknown | not stated | — | — |
| Cfg_StsMask | unknown | unknown | unknown | not stated | — | — |
| Ref_Index | unknown | unknown | unknown | not stated | — | — |

<a id="table-11"></a>

### RAC_CODE_DESCRIPTION[x] Structure — members (table-11)

Language: shared or unspecified; form: unspecified; instruction: PMTR; structure: RAC_CODE_DESCRIPTION[x].

| Members | Data Type | Description |
| --- | --- | --- |
| Code | DINT | Code for which to look up Description |
| Desc | STRING | Description for given Code |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Code | unknown | unknown | unknown | not stated | — | — |
| Desc | unknown | unknown | unknown | not stated | — | — |

<a id="table-12"></a>

### RAC_EVENTStructure — members (table-12)

Language: shared or unspecified; form: unspecified; instruction: PMTR; structure: RAC_CODE_DESCRIPTION[x].

| Members | Data Type | Description |
| --- | --- | --- |
| Type | DINT | 1 = Status 2 = Warning 3 = Fault 4 ...n = User |
| ID | DINT | User definable event ID |
| Category | DINT | User definable category (Electrical,Mechanical,Materials,Utility,etc.) |
| Action | DINT | User definable event action code |
| Value | DINT | User definable event value or fault code |
| Message | STRING | Event message text |
| EventTime_L | LINT | Timestamp |
| EventTime_D | DINT[7] | Timestamp (Y,M,D,h,m,s,us) |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Type | unknown | unknown | unknown | not stated | — | — |
| ID | unknown | unknown | unknown | not stated | — | — |
| Category | unknown | unknown | unknown | not stated | — | — |
| Action | unknown | unknown | unknown | not stated | — | — |
| Value | unknown | unknown | unknown | not stated | — | — |
| Message | unknown | unknown | unknown | not stated | — | — |
| EventTime_L | unknown | unknown | unknown | not stated | — | — |
| EventTime_D | unknown | unknown | unknown | not stated | — | — |

<a id="table-13"></a>

### Alarms — members (table-13)

Language: shared or unspecified; form: unspecified; instruction: PMTR; structure: RAC_CODE_DESCRIPTION[x].

| Member | Alarm Name | Description |
| --- | --- | --- |
| Sts_FailToStart | Alm_FailToStart | Motor failed to start within the allotted time when commanded to start |
| Sts_FailToStop | Alm_FailToStop | Motor failed to stop within the allotted time when commanded to stop |
| Sts_IntlkTrip | Alm_IntlkTrip | Motor stopped by an Interlock Not OK |
| Sts_IOFault | Alm_IOFault | Motor communication with controller failed |
| Sts_MotorFault | Alm_MotorFault | The motor controller is reporting it has a fault condition |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Sts_FailToStart | unknown | unknown | unknown | not stated | — | — |
| Sts_FailToStop | unknown | unknown | unknown | not stated | — | — |
| Sts_IntlkTrip | unknown | unknown | unknown | not stated | — | — |
| Sts_IOFault | unknown | unknown | unknown | not stated | — | — |
| Sts_MotorFault | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Except when specified, structure operands are shared by multiple instructions.
- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- Shared / unspecified: Public members are standard, visible tag members that are programmatically accessible. Private, hidden members are used in HMI faceplates and are not programmatically accessible. Private members are listed in separate tables after public members.
- Shared / unspecified: The RAC_ITF_DVC_PWRDISCRETE_SET structure is the first of three structures exchanged with the associated Power Discrete Device Object to interface with the intelligent motor control device. This structure handles settings, such as the Command Inhibit, sent to the motor controller.
- Shared / unspecified: This parameter is used to link the instruction to an external tag that contains necessary data for the instruction to operate. The external tag must be of the data type shown, or may be NULL. If NULL, other pins on the instruction are used to link the necessary data.
- Shared / unspecified: The RAC_ITF_DVC_PWRDISCRETE_CMD structure is the second of three structures exchanged with the associated Power Discrete Device Object to interface with the intelligent motor control device. This structure handles commands, such as the start, stop, direction, and speed, sent to the motor controller. It is an InOut parameter configured as optional (May Be Null).
- Shared / unspecified: This parameter is used to link the instruction to an external tag that contains necessary data for the instruction to operate. The external tag must be of the data type shown, or may be NULL. If NULL, other pins on the instruction are used to link the necessary data.
- Shared / unspecified: The RAC_ITF_DVC_PWRDISCRETE_STS structure is the third of three structures exchanged with the associated Power Discrete Device Object to interface with the intelligent motor control device. This structure handles status, such as the run feedback, connection status, commanded and actual direction, received from the motor controller. It is an InOut parameter configured as optional (May Be Null).
- Shared / unspecified: This parameter is used to link the instruction to an external tag that contains necessary data for the instruction to operate. The external tag must be of the data type shown, or may be NULL. If NULL, other pins on the instruction are used to link the necessary data.
- Shared / unspecified: The BUS_OBJ structure is used to link the motor to other devices and instructions in a complex control strategy, typically into a hierarchy. A Bus Object rolls up status and alarm information from lower level devices to higher level control and fans out commands from higher level control to lower level devices, and items link to the bus by referencing a single member of the BUS_OBJ array associated with the bus.
- Shared / unspecified: This parameter is used to link the instruction to an external tag that contains necessary data for the instruction to operate. The external tag must be of the data type shown, or may be NULL. If NULL, the Bus functions of this instruction are not available.
- Shared / unspecified: The RAC_CODE_DESCRIPTION[x] structure is an array of intelligent motor controller fault code number and fault code description pairs, used as a lookup table. The instruction searches the table for the fault code received from the motor controller and displays the corresponding fault description text.
- Shared / unspecified: This parameter is used to link the instruction to an external tag that contains necessary data for the instruction to operate. The external tag must be of the data type shown, or may be NULL. If NULL, the fault code lookup function is not performed. Fault descriptions will only be shown if provided through the Device Object Status interface.
- Shared / unspecified: RAC_EVENTstructures are used by the FirstFault and FirstWarning members in the RAC_ITF_DVC_PWRDISCRETE_STS structure. These items hold the event data received from the intelligent motor controller for the first fault and first warning records in the motor controller event history.
- Shared / unspecified: Discrete Logix tag-based alarms are defined for these members.
- Shared / unspecified: Mark the alarm as used or unused and set standard configuration members of the discrete tag-based alarm. Use this format to access alarm elements:
- Shared / unspecified: Tag.@Alarms.AlarmName.AlarmElement
- Shared / unspecified: The PMTR instruction uses these alarms:
- Shared / unspecified: Raises the Fail to Start alarm when the motor is commanded to start but run feedback is not received within the configured failure time.
- Shared / unspecified: Raises the Fail to Stop alarm when the motor is commanded to stop but run feedback does not drop within the configured failure time.
- Shared / unspecified: Raises the Interlock Trip alarm when the motor is running and an interlock not-OK condition causes the motor to stop. If interlocks are not bypassed, a bypassable interlock or a non-bypassable interlock not-OK condition initiates an interlock trip. If interlocks are bypassed, only a non-bypassable interlock not-OK condition initiates an interlock trip.
- Shared / unspecified: Raises the I/O Fault alarm when I/O communication with the motor controller or other I/O device is lost. For the Power Discrete Device interface, this is detected when the Ref_Ctrl_Sts.Connected bit goes false (to 0). For the discrete signal interface, used when Ref_Ctrl_Sts is NULL, this is detected when Inp_IOFault goes true (to 1).
- Shared / unspecified: Raises the Motor Fault alarm when the motor controller reports a faulted condition. For the Power Discrete Device interface, this is detected when the Ref_Ctrl_Sts.Faulted bit goes true (to 1). For the discrete signal interface, which is used when Ref_Ctrl_Sts is NULL, this is detected when Inp_Faulted goes true (to 1).
- Shared / unspecified: Program, Operator, and External commands enable the Reset of latched alarms, and Reset & Acknowledge of all alarms of the instruction (Alarm Set) at the same time. This diagram shows how the commands interact with the PMTR instruction.

## Source uncertainties and extraction notices

- **missing-source-type** (table-13, Sts_FailToStart): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-13, Sts_FailToStop): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-13, Sts_IntlkTrip): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-13, Sts_IOFault): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-13, Sts_MotorFault): The source has no separate data-type value for this field; consult its description and format.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/plantpax/pmtr.html` — SHA-256 `00a7fcc0e370b30617ae7b790a7f656478204913ff38a91a9d346c320d48f564`
  - Instruction Set → plantpax → Process Motor (PMTR)
