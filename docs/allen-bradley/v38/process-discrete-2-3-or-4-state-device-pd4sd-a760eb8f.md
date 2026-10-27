# Process Discrete 2-, 3-, or 4-State Device (PD4SD)

Logix Designer v38 · instruction

The Process Discrete 2-, 3-, or 4-State Device (PD4SD) instruction controls and monitors feedback from a discrete 2-state, 3-state, or 4-state device in a variety of modes, monitoring for fault conditions.

This information applies to CompactLogix 5380P, ControlLogix 5580P, and ControlLogix 5590P controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 | table-7, table-8 |
| FBD | unspecified | table-1 | table-7, table-8 |
| ST | instruction | table-1 | table-7, table-8 |

## Source syntax

**ST**

```text
PD4SD(PD4SDTag, BusObj)
```

| PD4SD argument | Position | Matching source fields |
| --- | --- | --- |
| PD4SDTag | 1 | No documented matching type/role |
| BusObj | 2 | table-1 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Configuration Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: PD4SD.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PlantPAx Control | P_DISCRETE_4STATE | tag | Data structure required for proper operation of instruction. |
| BusObj | BUS_OBJ | tag | Bus component. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PlantPAx Control | unknown | unknown | unknown | not stated | — | — |
| BusObj | unknown | unknown | unknown | not stated | — | — |

<a id="table-7"></a>

### BUS_OBJ Structure — members (table-7)

Language: shared or unspecified; form: unspecified; instruction: PD4SD; structure: BUS_OBJ.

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

<a id="table-8"></a>

### Alarms — members (table-8)

Language: shared or unspecified; form: unspecified; instruction: PD4SD; structure: BUS_OBJ.

| Member | Alarm Name | Description |
| --- | --- | --- |
| Sts_IntlkTrip | Alm_IntlkTrip | Device held or set to State 0 by an interlock Not OK. |
| Sts_IOFault | Alm_IOFault | I/O fault. |
| Sts_Fail | Alm_Fail | Device failure. |
| Sts_EqpFault | Alm_EqpFault | Device equipment failure. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Sts_IntlkTrip | unknown | unknown | unknown | not stated | — | — |
| Sts_IOFault | unknown | unknown | unknown | not stated | — | — |
| Sts_Fail | unknown | unknown | unknown | not stated | — | — |
| Sts_EqpFault | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Except when specified, structure operands are shared by multiple instructions.
- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data conversions.
- Shared / unspecified: Public members are standard, visible tag members that are programmatically accessible. Private, hidden members are used in HMI faceplates and are not programmatically accessible. Private members are listed in separate tables after public members.
- Shared / unspecified: The BUS_OBJ structure links the device to other devices and instructions in a complex control strategy, typically into a hierarchy. A Bus Object rolls up status and alarm information from lower level devices to higher level control and fans out commands from higher level control to lower level devices, and items link to the bus by referencing a single member of the BUS_OBJ array associated with the bus.
- Shared / unspecified: This parameter links the instruction to an external tag that contains necessary data for the instruction to operate. The external tag must be of the data type shown, or may be NULL. If NULL, the Bus functions of this instruction are not available.
- Shared / unspecified: Discrete Logix5000 tag-based alarms are defined for these members:
- Shared / unspecified: Mark the alarm as used or unused and set standard configuration members of the discrete Logix tag-based alarm. Use this format to access alarm elements:
- Shared / unspecified: Tag.@Alarms.AlarmName.AlarmElement
- Shared / unspecified: The PD4SD instruction uses these alarms:
- Shared / unspecified: Raises the Interlock Trip alarm when an interlock not-OK condition occurs and the device is not in state 0. The device can be configured to be commanded to state 0 when an interlock trip occurs. If interlocks are not bypassed, a bypassable interlock or a non-bypassable interlock not-OK condition initiates an interlock trip. If interlocks are bypassed, only a non-bypassable interlock not-OK condition initiates an interlock trip.
- Shared / unspecified: Raises the I/O Fault alarm when the Inp_IOFault input is true. This input is usually used to indicate to the instruction that a communication failure has occurred for its I/O. If the I/O Fault is configured as a shed fault, the device transitions to the state 0 and remains there until the fault clears and the device is reset.
- Shared / unspecified: Raises the Equipment Fault alarm when the Inp_EqpFault input is true. If the Equipment Fault is configured as a shed fault, the device transitions to the state 0 and remains there until the fault clears and the device is reset.
- Shared / unspecified: Raises the Fail alarm when the device is commanded to a state, but the device feedback does not confirm that the device is in that state within the configured failure time. If the Failure is configured as a shed fault, the device transitions to the state 0 and remains there until the fault clears and the device is reset.
- Shared / unspecified: Program, Operator, and External commands reset latched alarms, and reset and acknowledge all alarms of the instruction (Alarm Set) at the same time. This diagram shows how the commands interact with the PD4SD instruction.

## Source uncertainties and extraction notices

- **missing-source-type** (table-8, Sts_IntlkTrip): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_IOFault): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_Fail): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_EqpFault): The source has no separate data-type value for this field; consult its description and format.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/plantpax/pd4sd.html` — SHA-256 `99a019e2e1ca245d174648ee2c1cf96d86dadb2b3e25e0735adda5bfbe742f9d`
  - Instruction Set → plantpax → Process Discrete 2-, 3-, or 4-State Device (PD4SD)
