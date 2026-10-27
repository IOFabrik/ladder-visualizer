# Process Discrete Output (PDO)

Logix Designer v38 · instruction

The Process Discrete Output (PDO) instruction drives a discrete (true / false) output, monitors discrete inputs serving as feedbacks from a device driven by the discrete output, and checks for alarm conditions.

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
PDO(PDO tag, BusObj);
```

| PDO argument | Position | Matching source fields |
| --- | --- | --- |
| PDO tag | 1 | No documented matching type/role |
| BusObj | 2 | table-1 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Configuration Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: PDO.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PlantPAx Control | P_DISCRETE_OUTPUT | tag | Data structure required for proper operation of instruction. |
| BusObj | BUS_OBJ | tag | Bus component. May be null. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PlantPAx Control | unknown | unknown | unknown | not stated | — | — |
| BusObj | unknown | unknown | unknown | not stated | — | — |

<a id="table-7"></a>

### BUS_OBJ Structure — members (table-7)

Language: shared or unspecified; form: unspecified; instruction: PDO; structure: BUS_OBJ.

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

Language: shared or unspecified; form: unspecified; instruction: PDO; structure: BUS_OBJ.

| Member | Alarm Name | Description |
| --- | --- | --- |
| Sts_IOFault | Alm_IOFault | IO Failure. Raised when the Inp_IOFault input is true. Use this input to indicate to the instruction that a connection with the module is in fault. This input also indicates if a module reports field power loss/no load/short circuit is occurring for its I/O. If the I/O Fault is configured as a shed fault, the device is commanded Off and cannot be commanded to another state until reset. |
| Sts_OnFail | Alm_OnFail | Device failed to turn on (On Feedback not confirmed within configured period of time). Raised when the device is commanded On, but the device feedback does not confirm that the device is actually On within the configured failure time (Cfg_OnFailTime). If the Failure is configured as a shed fault, the device is commanded Off and cannot be commanded On until reset. |
| Sts_OffFail | Alm_OffFail | Device failed to turn off (Off Feedback not confirmed within configured period of time). Raised when the device is commanded Off, but the device feedback does not confirm that the device is actually Off within the configured failure time (Cfg_OffFailTime). |
| Sts_IntlkTrip | Alm_IntlkTrip | Interlock Trip alarm. Raised when an interlock not-OK condition causes the device to transition from the On state or a pulsing state to the Off state. If interlocks are not bypassed, a bypassable interlock or a non-bypassable interlock not-OK condition initiates an interlock trip. If interlocks are bypassed, only a non-bypassable interlock not-OK condition initiates an interlock trip. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Sts_IOFault | unknown | unknown | unknown | not stated | — | — |
| Sts_OnFail | unknown | unknown | unknown | not stated | — | — |
| Sts_OffFail | unknown | unknown | unknown | not stated | — | — |
| Sts_IntlkTrip | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Except when specified, structure operands are shared by multiple instructions.
- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- Shared / unspecified: Public members are standard, visible tag members that are programmatically accessible. Private, or hidden, members are used in HMI faceplates and are not programmatically accessible. Private members are listed in separate tables after public members.
- Shared / unspecified: The BUS_OBJ structure links the discrete output instruction to other devices and instructions in a complex control strategy, typically into a hierarchy. A Bus Object rolls up status and alarm information from lower-level devices to higher-level control and fans out commands from higher-level control to lower-level devices. Items link to the bus by referencing a single member of the BUS_OBJ array associated with the bus.
- Shared / unspecified: This parameter links the instruction to an external tag that contains necessary data for the instruction to operate. The external tag must be of the data type shown, or may be NULL. If NULL, the Bus functions of this instruction are not available
- Shared / unspecified: Discrete tag-based alarms are defined for these members.
- Shared / unspecified: Mark the alarm as used or unused and set standard configuration members of the discrete tag-based alarm. Access alarm elements using this format:
- Shared / unspecified: PDOTag.@Alarms.AlarmName.AlarmElement
- Shared / unspecified: The PDO instruction handles alarm conditions described by these four use cases and conditions:
- Shared / unspecified: I/O Fault Status - raised when the I/O Fault input is true. This input usually indicates to the instruction that I/O data is inaccurate and cannot be trusted for use in the application. If the I/O Fault is configured as a shed fault, the device is commanded Off and cannot be commanded to another state until reset.
- Shared / unspecified: Interlock Trip Status - if interlocks are not bypassed, a bypassable interlock or a non-bypassable interlock not-OK condition initiates an interlock trip. If interlocks are bypassed, only a non-bypassable interlock not-OK condition initiates an interlock trip.
- Shared / unspecified: Off Feedback Fail Status - raised when the device is commanded Off, but the device feedback does not confirm that the device is actually Off within the configured failure time.
- Shared / unspecified: On Feedback Fail Status - raised when the device is commanded On, but the device feedback does not confirm that the device is actually On within the configured failure time. If the Failure is configured as a shed fault, the device is commanded Off and cannot be commanded On until reset.
- Shared / unspecified: There are Program, Operator, and External commands that enable the Reset and Reset & Acknowledge of all alarms of the instruction (Alarm Set) at the same time. This diagram shows how the commands interact with the PDO instruction.

## Source uncertainties and extraction notices

- **missing-source-type** (table-8, Sts_IOFault): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_OnFail): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_OffFail): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_IntlkTrip): The source has no separate data-type value for this field; consult its description and format.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/plantpax/pdo.html` — SHA-256 `35847a46fd215f13decf90836f1a2cf697a866ad88dd4c9fda6a2b7c7b86d17b`
  - Instruction Set → plantpax → Process Discrete Output (PDO)
