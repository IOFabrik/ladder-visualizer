# Process Lead Lag Standby Motor Group (PLLS)

Logix Designer v38 · instruction

The Process Lead Lag Standby Motor Group (PLLS) instruction provides control of a parallel group of motors, such as a set of pumps with a common intake source and discharge destination.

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
PLLS (PLLS tag, Ref_Motors tag, BusObj tag);
```

| PLLS argument | Position | Matching source fields |
| --- | --- | --- |
| PLLS tag | 1 | No documented matching type/role |
| Ref_Motors tag | 2 | No documented matching type/role |
| BusObj tag | 3 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Configuration Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: PLLS.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PlantPAx Control | P_LEAD_LAG_STANDBY | tag | Data structure required for proper operation of instruction. |
| Ref_Motors | P_LEAD_LAG_STANDBY_MOTOR | tag | Motor interface array. |
| BusObj | BUS_OBJ | tag | Bus component. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PlantPAx Control | unknown | unknown | unknown | not stated | — | — |
| Ref_Motors | unknown | unknown | unknown | not stated | — | — |
| BusObj | unknown | unknown | unknown | not stated | — | — |

<a id="table-7"></a>

### Alarms — members (table-7)

Language: shared or unspecified; form: unspecified; instruction: PLLS; structure: P_LEAD_LAG_STANDBY.

| Member | Alarm Name | Description |
| --- | --- | --- |
| Sts_CantStart | Alm_CantStart | Motor can’t start alarm. Raised when there are not enough motors available to start to satisfy the entered demand. Too many motors are faulted or stopped in a mode other than program. |
| Sts_CantStop | Alm_CantStop | Motor can’t stop alarm. Raised when there are not enough motors available to stop to satisfy the entered demand. Too many motors are running in a mode other than program. |
| Sts_IntlkTrip | Alm_IntlkTrip | Interlock Trip alarm. Raised when the motor is running and an interlock not-OK condition causes the motor to stop. If interlocks are not bypassed, a bypassable interlock or a non-bypassable interlock not-OK condition initiates an interlock trip. If interlocks are bypassed, only a non-bypassable interlock not-OK condition initiates an interlock trip. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Sts_CantStart | unknown | unknown | unknown | not stated | — | — |
| Sts_CantStop | unknown | unknown | unknown | not stated | — | — |
| Sts_IntlkTrip | unknown | unknown | unknown | not stated | — | — |

<a id="table-8"></a>

### P_LEAD_LAG_STANDBY_MOTOR Array Member Content — members (table-8)

Language: shared or unspecified; form: unspecified; instruction: PLLS; structure: P_LEAD_LAG_STANDBY.

| Members | Data Type | Description |
| --- | --- | --- |
| Inp_OtherSel | DINT | Other motor selection criteria (0...255) (input to PLLS). |
| Inp_Demote | BOOL | Demote this motor to bottom of list (for example, on high runtime) (input to PLLS). |
| Cfg_Prio | DINT | Motor priority in list (0...31 -- if unused, set to 0). |
| OSet_Pref | DINT | Operator setting for motor preference in list (0 to 31), all else being equal. |
| PCmd_Start | BOOL | Program Command to start motor (output from PLLS). |
| PCmd_Stop | BOOL | Program Command to stop motor (output from PLLS). |
| PCmd_Lock | BOOL | Command to acquire and lock motor in Program (output from PLLS). |
| PCmd_Unlock | BOOL | Command to unlock motor from Program (output from PLLS). |
| Sts_Available | BOOL | Motor is in Program mode and ready to operate (input to PLLS). |
| Sts_Stopped | BOOL | Motor is currently confirmed stopped (input to PLLS). |
| Sts_Starting | BOOL | Motor is currently starting (input to PLLS). |
| Sts_Running | BOOL | Motor is currently confirmed running (input to PLLS). |
| Sts_Stopping | BOOL | Motor is currently stopping (input to PLLS). |
| Val_Pref | DINT | This motor’s current preference in list (1 = Lead, 2 = Lag, …). |
| Val_Rank | DINT | This motor’s current rank in list (1 = Lead, 2 = Lag, …) |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Inp_OtherSel | unknown | unknown | unknown | not stated | — | — |
| Inp_Demote | unknown | unknown | unknown | not stated | — | — |
| Cfg_Prio | unknown | unknown | unknown | not stated | — | — |
| OSet_Pref | unknown | unknown | unknown | not stated | — | — |
| PCmd_Start | unknown | unknown | unknown | not stated | — | — |
| PCmd_Stop | unknown | unknown | unknown | not stated | — | — |
| PCmd_Lock | unknown | unknown | unknown | not stated | — | — |
| PCmd_Unlock | unknown | unknown | unknown | not stated | — | — |
| Sts_Available | unknown | unknown | unknown | not stated | — | — |
| Sts_Stopped | unknown | unknown | unknown | not stated | — | — |
| Sts_Starting | unknown | unknown | unknown | not stated | — | — |
| Sts_Running | unknown | unknown | unknown | not stated | — | — |
| Sts_Stopping | unknown | unknown | unknown | not stated | — | — |
| Val_Pref | unknown | unknown | unknown | not stated | — | — |
| Val_Rank | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Except when specified, structure operands are shared by multiple instructions.
- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data conversions.
- Shared / unspecified: This table describes the PLLS configuration operands.
- Shared / unspecified: Use InOut parameters to link the instruction to external tags that contain necessary data for the instruction to operate. These external tags must be of the data type shown.
- Shared / unspecified: Public members are standard, visible tag members that are programmatically accessible. Private, hidden members are used in HMI faceplates and are not programmatically accessible. Private members are listed in separate tables after public members.
- Shared / unspecified: Discrete tag-based alarms are defined for these members.
- Shared / unspecified: Mark an alarm as used or unused and set standard configuration members of the discrete tag-based alarm. Use this format to access alarm elements:
- Shared / unspecified: Tag.@Alarms.AlarmName.AlarmElement
- Shared / unspecified: There are Program commands for each Alarm that are available to Acknowledge, Suppress, Unsupress and Unshelve the Alarm. These commands are propagated to corresponding commands (ProgAck, ProgSuppress, ProgUnsupress, ProgUnshelve) of the tag-based alarm.
- Shared / unspecified: There are Program, Operator, and External commands available that Acknowledge, Reset, Suppress and Unsuppress all alarms of the instruction (Alarm Set) at the same time.

## Source uncertainties and extraction notices

- **missing-source-type** (table-7, Sts_CantStart): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-7, Sts_CantStop): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-7, Sts_IntlkTrip): The source has no separate data-type value for this field; consult its description and format.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/plantpax/plls.html` — SHA-256 `f9dfbe556d1e4bb70dfc8a7ece181fa0368e65f046535d850873677921d39ba8`
  - Instruction Set → plantpax → Process Lead Lag Standby Motor Group (PLLS)
