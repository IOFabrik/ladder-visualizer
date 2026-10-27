# Process Discrete Output (PDO)

Logix Designer v34 · instruction

The Process Discrete Output (PDO) instruction drives a discrete (true / false) output, monitors discrete inputs serving as feedbacks from a device driven by the discrete output, and checks for alarm conditions.

This information applies to the ControlLogix 5380P and 5580P controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 | table-8 |
| FBD | unspecified | table-2 | table-8 |
| ST | instruction | table-2 | table-8 |

## Source syntax

**ST**

```text
PDO(PDO tag, BusObj);
```

| PDO argument | Position | Matching source fields |
| --- | --- | --- |
| PDO tag | 1 | No documented matching type/role |
| BusObj | 2 | table-2 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Configuration Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: PDO.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PlantPAx Control | P_DISCRETE_OUTPUT | tag | Data structure required for proper operation of instruction. |
| BusObj | BUS_OBJ | tag | Bus component. May be null. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PlantPAx Control | unknown | unknown | unknown | not stated | — | — |
| BusObj | unknown | unknown | unknown | not stated | — | — |

<a id="table-8"></a>

### Alarms — members (table-8)

Language: shared or unspecified; form: unspecified; instruction: PDO; structure: P_DISCRETE_OUTPUT.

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

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- Shared / unspecified: Public members are standard, visible tag members that are programmatically accessible. Private, or hidden, members are used in HMI faceplates and are not programmatically accessible. Private members are listed in separate tables after public members.
- Shared / unspecified: Discrete tag-based alarms are defined for these members.
- Shared / unspecified: Mark the alarm as used or unused and set standard configuration members of the discrete tag-based alarm. Access alarm elements using this format:
- Shared / unspecified: PDOTag.@Alarms.AlarmName.AlarmElement
- Shared / unspecified: The PDO instruction handles alarm conditions described by these four use cases and conditions:
- Shared / unspecified: There are Program, Operator, and External commands that enable the Reset and Reset & Acknowledge of all alarms of the instruction (Alarm Set) at the same time. This diagram shows how the commands interact with the PDO instruction.

## Source uncertainties and extraction notices

- **missing-source-type** (table-8, Sts_IOFault): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_OnFail): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_OffFail): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_IntlkTrip): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `343604.htm` — SHA-256 `28913d2f898d14f43485838917adcb5752178c732851b9c8f062712b417398d7`
  - Instruction Set → PlantPAx instructions → Process Discrete Output (PDO)
- `344477.htm` — SHA-256 `4b66b2b11601ff79350d04884ac2a60d54ff757fcbaa76167f92dc43b91ebf2b`
  - Instruction Set → PlantPAx instructions → Process Discrete Output (PDO)
- `344478.htm` — SHA-256 `905fc7fa4eda71c8f86e2f4f4f53ccfd1fa0d92c48e8ec23d248cf9209ee54fd`
  - Instruction Set → PlantPAx instructions → Process Discrete Output (PDO)
