# Process n-Position Device (PNPOS)

Logix Designer v38 · instruction

The Process n-Position Device (PNPOS) instruction controls and monitors feedback from a circular or linear discrete device with up to 30 positions.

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
PNPOS(PNPOSTag, BusObj);
```

| PNPOS argument | Position | Matching source fields |
| --- | --- | --- |
| PNPOSTag | 1 | No documented matching type/role |
| BusObj | 2 | table-1 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Configuration Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: PNPOS.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PlantPAx ControlPlantPAx Control | P_DISCRETE_N_POSITION | tag | Data structure required for proper operation of instruction. |
| BusObj | BUS_OBJ | tag | Bus component. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PlantPAx ControlPlantPAx Control | unknown | unknown | unknown | not stated | — | — |
| BusObj | unknown | unknown | unknown | not stated | — | — |

<a id="table-7"></a>

### BUS_OBJ Structure — members (table-7)

Language: shared or unspecified; form: unspecified; instruction: PNPOS; structure: BUS_OBJ.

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

Language: shared or unspecified; form: unspecified; instruction: PNPOS; structure: BUS_OBJ.

| Member | Alarm Name | Description |
| --- | --- | --- |
| Sts_IntlkTrip | Alm_IntlkTrip | Device de-energized or set to Position 1 by an interlock Not OK. |
| Sts_IOFault | Alm_IOFault | I/O fault. |
| Sts_PosFail | Alm_PosFail | Device position failure. |
| Sts_LockFail | Alm_LockFail | Device lock/seal failure. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Sts_IntlkTrip | unknown | unknown | unknown | not stated | — | — |
| Sts_IOFault | unknown | unknown | unknown | not stated | — | — |
| Sts_PosFail | unknown | unknown | unknown | not stated | — | — |
| Sts_LockFail | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Except when specified, structure operands are shared by multiple instructions.
- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data conversions.
- Shared / unspecified: Public members are standard, visible tag members that are programmatically accessible. Private, hidden members are used in HMI faceplates and are not programmatically accessible. Private members are listed in separate tables after public members.
- Shared / unspecified: The BUS_OBJ structure links the device to other devices and instructions in a complex control strategy, typically into a hierarchy. A Bus Object rolls up status and alarm information from lower level devices to higher level control and fans out commands from higher level control to lower level devices, and items link to the bus by referencing a single member of the BUS_OBJ array associated with the bus.
- Shared / unspecified: This parameter links the instruction to an external tag that contains necessary data for the instruction to operate. The external tag must be of the data type shown, or may be NULL. If NULL, the Bus functions of this instruction are not available.
- Shared / unspecified: Discrete Logix tag-based alarms are defined for these members:
- Shared / unspecified: Mark the alarm as used or unused and set standard configuration members of the discrete Logix Tag based alarm. Use this format to access alarm elements:
- Shared / unspecified: Tag.@Alarms.AlarmName.AlarmElement
- Shared / unspecified: The PNPOS instruction uses the following alarms:
- Shared / unspecified: Raises the Interlock Trip alarm when an interlock 'not OK' condition causes the device to perform its configured interlock action. The device can be configured to be driven to position 1 on interlock, and the alarm will be raised if the device is not already in position 1. Or the device can be configured to de-energize on interlock, and the alarm will be raised if outputs that are energized become de-energized.
- Shared / unspecified: Raises the I/O Fault alarm when the Inp_IOFault input is true. This input is usually used to indicate to the instruction that a communication failure has occurred for its I/O. The device transitions to the Faulted state and cannot be commanded to a new state until reset.
- Shared / unspecified: Raises the Lock Fail alarm when a device with a locking or sealing feature is commanded to a new position, but the lock/seal feedback failed to confirm the device unlocking before moving or failed to confirm the device locking after moving, within the time allowed. The device transitions to the Faulted state and cannot be commanded to a new state until reset.
- Shared / unspecified: Raises the Position Fail alarm when the device is commanded to a new position, but the device feedback does not confirm that the device actually reached the target position within the configured failure time (Cfg_PosCheckTime). The device transitions to the Faulted state and cannot be commanded to a new position until reset.
- Shared / unspecified: Program, Operator, and External commands reset latched alarms, and reset and acknowledge all alarms of the instruction (Alarm Set) at the same time. This diagram shows how the commands interact with the PNPOS instruction.

## Source uncertainties and extraction notices

- **missing-source-type** (table-8, Sts_IntlkTrip): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_IOFault): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_PosFail): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_LockFail): The source has no separate data-type value for this field; consult its description and format.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/plantpax/pnpos.html` — SHA-256 `0044cd863390460686493e3dae6a062b10b6c49eeff493ed673778b2f45d500c`
  - Instruction Set → plantpax → Process n-Position Device (PNPOS)
