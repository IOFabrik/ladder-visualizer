# Process Analog Output (PAO)

Logix Designer v34 · instruction

The Process Analog Output (PAO) instruction drives an analog output and checks for alarm conditions.

This information applies to the ControlLogix 5380P and 5580P controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-3 | table-8 |
| FBD | unspecified | table-3 | table-8 |
| ST | instruction | table-3 | table-8 |

## Source syntax

**ST**

```text
PAO(PAO tag, BusObj);
```

| PAO argument | Position | Matching source fields |
| --- | --- | --- |
| PAO tag | 1 | No documented matching type/role |
| BusObj | 2 | table-3 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-3"></a>

### Configuration Operands — operands (table-3)

Language: shared or unspecified; form: unspecified; instruction: PAO.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PlantPAx Control | P_ANALOG_OUTPUT | tag | Data structure required for proper operation of instruction. |
| BusObj | BUS_OBJ | tag | Bus component |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PlantPAx Control | unknown | unknown | unknown | not stated | — | — |
| BusObj | unknown | unknown | unknown | not stated | — | — |

<a id="table-8"></a>

### Alarms — members (table-8)

Language: shared or unspecified; form: unspecified; instruction: PAO; structure: P_ANALOG_OUTPUT.

| Member | Alarm Name | Description |
| --- | --- | --- |
| Sts_IOFault | Alm_IOFault | IO Failure. Raised when the Inp_IOFault input is true. Use this input to indicate to the instruction that a connection with the module is in fault. This input also indicates if a module reports field power loss/no load/short circuit is occurring for its I/O. If the I/O Fault is configured as a shed fault, the device is commanded Off and cannot be commanded to another state until reset. The alarm condition is not raised when in Virtual. |
| Sts_DeviceFault | Alm_DeviceFault | Device Confirmed Failure. Raised when the Inp_DeviceFault input is true. The Device fault alarm condition is not raised when in Virtual. |
| Sts_Dev | Alm_Dev | Deviation alarm. Raised when the difference between desired device position and actual device position is greater than High limit or lower than Low limit., i.e. if the following is true: ((Val_CVOut-Val_Pos) &gt; Cfg_HiDevLim) OR ((Val_CVOut-Val_Pos) &lt; Cfg_LoDevLim) |
| Sts_IntlkTrip | Alm_IntlkTrip | Interlock Trip alarm. Raised when an interlock not-OK condition causes the device to transition from the On state or a pulsing state to the Off state. If interlocks are not bypassed, a bypassable interlock or a non-bypassable interlock not-OK condition initiates an interlock trip. If interlocks are bypassed, only a non-bypassable interlock not-OK condition initiates an interlock trip. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Sts_IOFault | unknown | unknown | unknown | not stated | — | — |
| Sts_DeviceFault | unknown | unknown | unknown | not stated | — | — |
| Sts_Dev | unknown | unknown | unknown | not stated | — | — |
| Sts_IntlkTrip | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- Shared / unspecified: Public members are standard, visible tag members that are programmatically accessible. Private, or hidden, members are used in HMI faceplates and are not programmatically accessible. Private members are listed in separate tables after public members.
- Shared / unspecified: Discrete Logix Tag based alarms are defined for the following members.
- Shared / unspecified: Mark the alarm as used or unused and set standard configuration members of the discrete Logix Tag based alarm. Access alarm elements using this format:
- Shared / unspecified: PAOTag.@Alarms.AlarmName.AlarmElement
- Shared / unspecified: The Program commands for each alarm enable users to Acknowledge, Suppress, Unsupress and Unshelve the Alarm. These commands are propagated to corresponding commands (ProgAck, ProgSuppress, ProgUnsupress, ProgUnshelve) of the tag-based alarm.
- Shared / unspecified: There are also Program commands that enable users to Acknowledge, Reset, Suppress and Unsuppress all alarms of the instruction or an alarm set at the same time.

## Source uncertainties and extraction notices

- **missing-source-type** (table-8, Sts_IOFault): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_DeviceFault): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_Dev): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_IntlkTrip): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `344424.htm` — SHA-256 `3daba2b0b72d96d8e4cbcc6bda052cfcb6a51a436bd121a126722aa5b2181e54`
  - Instruction Set → PlantPAx instructions → Process Analog Output (PAO)
- `344475.htm` — SHA-256 `5b89162f6ce8b953270479490d40a81781df8cdcf4fb09a461577f2bd44d169d`
  - Instruction Set → PlantPAx instructions → Process Analog Output (PAO)
- `344476.htm` — SHA-256 `5b89162f6ce8b953270479490d40a81781df8cdcf4fb09a461577f2bd44d169d`
  - Instruction Set → PlantPAx instructions → Process Analog Output (PAO)
