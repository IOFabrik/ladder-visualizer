# Process Valve (PVLV)

Logix Designer v34 · instruction

The Process Valve (PVLV) instruction operates a two-position, single-solenoid operated valve, a dual-solenoid operated valve, or a motor-operated valve in various modes, monitoring for fault conditions.

This information applies to the ControlLogix 5380P and 5580P controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 | table-8, table-9 |
| FBD | unspecified | table-2 | table-8, table-9 |
| ST | instruction | table-2 | table-8, table-9 |

## Source syntax

**ST**

```text
PVLV(PVLVTag, BusObj);
```

| PVLV argument | Position | Matching source fields |
| --- | --- | --- |
| PVLVTag | 1 | No documented matching type/role |
| BusObj | 2 | table-2 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Configuration Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: PVLV.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PlantPAx ControlPlantPAx Control | P_VALVE_DISCRETE | tag | Data structure required for proper operation of instruction. |
| BusObj | BUS_OBJ | tag | Bus component |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PlantPAx ControlPlantPAx Control | unknown | unknown | unknown | not stated | — | — |
| BusObj | unknown | unknown | unknown | not stated | — | — |

<a id="table-8"></a>

### BUS_OBJ Structure — members (table-8)

Language: shared or unspecified; form: unspecified; instruction: PVLV; structure: BUS_OBJ.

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

<a id="table-9"></a>

### Alarms — members (table-9)

Language: shared or unspecified; form: unspecified; instruction: PVLV; structure: BUS_OBJ.

| Member | Alarm Name | Description |
| --- | --- | --- |
| Sts_AcuatorFault | Alm_AcuatorFault | Raised if the Inp_ActuatorFault input is true. This alarm is provided for use by valves that generate a fault contact, such as actuator motor overload trip. |
| Sts_FullStall | Alm_FullStall | Raised when the valve has and is using Position 2 and/or Position 1 limit switches, an attempt is made to Position 2 or Position 1 the valve, and the limit switches indicate that the valve did not move from its original position at all within the configured time. |
| Sts_IOFault | Alm_IOFault | Raised when the Inp_IOFault input is true. This input is usually used to indicate to the instruction that a communication failure has occurred for its I/O. If the I/O Fault is configured as a shed fault, the valve is commanded to Stop motion and cannot be commanded to either position until reset. |
| Sts_IntlkTrip | Alm_IntlkTrip | Raised when the valve is energized and an interlock Not-OK condition causes the valve to be de-energized. If interlocks are not bypassed, a bypassable interlock or a non-bypassable interlock Not-OK condition initiates an interlock trip. If interlocks are bypassed, only a non-bypassable interlock Not-OK condition initiates an interlock trip. |
| Sts_LossPos1 | Alm_LossPos1 | Raised when the valve has reached the confirmed Position 1 state and the Position 1 confirmation feedback is lost. |
| Sts_LossPos2 | Alm_LossPos2 | Raised when the valve has reached the confirmed Position 2 state and the Position 2 confirmation feedback is lost. |
| Sts_TransitStall | Alm_TransitStall | Raised when the valve has and is using both Position 2 and Position 1 position feedback, an attempt is made to Position 2 or Position 1 the valve, and the position feedback indicates that the valve moved off the original position but did not reach the target position within the configured transit stall time. |
| Sts_TripFail | Alm_TripFail | Raised when the valve has and is using the optional trip feature, an attempt is made to trip the valve, and the limit switch feedbacks show that the valve did not reach the configured tripped position (Position 2 or Position 1) within the configured fail to trip time. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Sts_AcuatorFault | unknown | unknown | unknown | not stated | — | — |
| Sts_FullStall | unknown | unknown | unknown | not stated | — | — |
| Sts_IOFault | unknown | unknown | unknown | not stated | — | — |
| Sts_IntlkTrip | unknown | unknown | unknown | not stated | — | — |
| Sts_LossPos1 | unknown | unknown | unknown | not stated | — | — |
| Sts_LossPos2 | unknown | unknown | unknown | not stated | — | — |
| Sts_TransitStall | unknown | unknown | unknown | not stated | — | — |
| Sts_TripFail | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- Shared / unspecified: Public members are standard, visible tag members that are programmatically accessible. Private, hidden members are used in HMI faceplates and are not programmatically accessible. Private members are listed in separate tables after public members.
- Shared / unspecified: The BUS_OBJ structure is used to link the valve to other devices and instructions in a complex control strategy, typically into a hierarchy. A Bus Object rolls up status and alarm information from lower level devices to higher level control and fans out commands from higher level control to lower level devices. Items link to the bus by referencing a single member of the BUS_OBJ array associated with the bus.
- Shared / unspecified: This parameter links the instruction to an external tag that contains necessary data for the instruction to operate. The external tag must be of the data type shown, or may be NULL. If NULL, the Bus functions of this instruction are not available.
- Shared / unspecified: Discrete Logix tag-based alarms are defined for these members:
- Shared / unspecified: Mark the alarm as used or unused and set standard configuration members of the discrete Logix tag-based alarm. Use this format to access alarm elements:
- Shared / unspecified: Tag.@Alarms.AlarmName.AlarmElement
- Shared / unspecified: Program, Operator, and External commands reset latched alarms, and reset and acknowledge all alarms of the instruction (Alarm Set) at the same time. This diagram shows how the commands interact with the PVLV instruction.

## Source uncertainties and extraction notices

- **missing-source-type** (table-9, Sts_AcuatorFault): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-9, Sts_FullStall): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-9, Sts_IOFault): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-9, Sts_IntlkTrip): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-9, Sts_LossPos1): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-9, Sts_LossPos2): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-9, Sts_TransitStall): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-9, Sts_TripFail): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `377135.htm` — SHA-256 `7c79838338769d4e21751a80fd728797653e19ee7f5e974c4e3e0c73918050b0`
  - Instruction Set → PlantPAx instructions → Process Valve (PVLV)
- `377599.htm` — SHA-256 `758ef25e84882d7944c832fd868b408622f2ec80720f97ce4abe656078e24e63`
  - Instruction Set → PlantPAx instructions → Process Valve (PVLV)
- `377600.htm` — SHA-256 `758ef25e84882d7944c832fd868b408622f2ec80720f97ce4abe656078e24e63`
  - Instruction Set → PlantPAx instructions → Process Valve (PVLV)
