# Process Multi Sensor Analog Input (PAIM)

Logix Designer v34 · instruction

The Process Multi Sensor Analog Input (PAIM) instruction monitors one analog process variable (PV) by using up to eight analog input signals from sources such as sensors, transmitters, and input channels.

This information applies to the ControlLogix 5380P and 5580P controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 | table-9, table-10 |
| FBD | unspecified | table-2 | table-9, table-10 |
| ST | instruction | table-2 | table-9, table-10 |

## Source syntax

**ST**

```text
PAIM (PAIMTag, 0);
```

| PAIM argument | Position | Matching source fields |
| --- | --- | --- |
| PAIMTag | 1 | No documented matching type/role |
| 0 | 2 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Configuration Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: PAIM.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PlantPAx Control | P_ANALOG_INPUT_MULTI | tag | Data structure required for proper operation of instruction. |
| BusObj | BUS_OBJ | tag | Bus component |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PlantPAx Control | unknown | unknown | unknown | not stated | — | — |
| BusObj | unknown | unknown | unknown | not stated | — | — |

<a id="table-9"></a>

### BUS_OBJ Structure — members (table-9)

Language: shared or unspecified; form: unspecified; instruction: PAIM; structure: BUS_OBJ.

| Members | Data Type | Description |
| --- | --- | --- |
| Inp_Cmd | DINT | Input to assert commands |
| Out_Cmd | DINT | Resultant commands |
| Inp_CmdLLH | DINT | Input for level normally high commands |
| Out_CmdLLH | DINT | Resultant line level high commands |
| Inp_Sts | DINT | Input to assert status |
| Out_Sts | DINT | Resultant status |
| Inp_CmdAck | DINT | Input to assert a command acknowledgment |
| Out_CmdAck | DINT | Resultant command acknowledgments |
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

<a id="table-10"></a>

### Alarms — members (table-10)

Language: shared or unspecified; form: unspecified; instruction: PAIM; structure: BUS_OBJ.

| Member | Alarm name | Description |
| --- | --- | --- |
| Sts_Fail | Alm_Fail | Raised when the two sensor PVs are bad or out of range. |
| Sts_AnyReject | Alm_AnyReject | Raised when any inputs configured to be used are rejected. |
| Sts_MinGood | Alm_MinGood | Raised when the number of unrejected input is equal to the minimum number required to be good, meaning the next input failure results in a PV failure. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Sts_Fail | unknown | unknown | unknown | not stated | — | — |
| Sts_AnyReject | unknown | unknown | unknown | not stated | — | — |
| Sts_MinGood | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- Shared / unspecified: Public members are standard, visible tag members that are programmatically accessible. Private, hidden members are used in HMI faceplates and are not programmatically accessible. Private members are listed in separate tables after public members.
- Shared / unspecified: Discrete tag-based alarms are defined for these members.
- Shared / unspecified: Mark the alarm as used or unused and set standard configuration members of the discrete tag-based alarm. Access alarm elements using this format:
- Shared / unspecified: PAIMTag.@Alarms.AlarmName.AlarmElement
- Shared / unspecified: There are Program, Operator, and External commands that enable the Reset and Reset & Acknowledge of all alarms of the instruction (Alarm Set) at the same time. This diagram shows how the commands interact with the PAIM instruction.

## Source uncertainties and extraction notices

- **missing-source-type** (table-10, Sts_Fail): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-10, Sts_AnyReject): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-10, Sts_MinGood): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `375634.htm` — SHA-256 `bd65b26ee0bf64abd565bde22c63f89ea2fa1b023f337d0291d8edf3dc14aea0`
  - Instruction Set → PlantPAx instructions → Process Multi Sensor Analog Input (PAIM)
- `375660.htm` — SHA-256 `385a5ec8fb0783a96b0a95c0e9936b003a455003c0b2b2d1ae7f45f52548b29b`
  - Instruction Set → PlantPAx instructions → Process Multi Sensor Analog Input (PAIM)
- `375661.htm` — SHA-256 `385a5ec8fb0783a96b0a95c0e9936b003a455003c0b2b2d1ae7f45f52548b29b`
  - Instruction Set → PlantPAx instructions → Process Multi Sensor Analog Input (PAIM)
