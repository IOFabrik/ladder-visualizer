# Process Discrete Input (PDI)

Logix Designer v34 · instruction

The Process Discrete Input (PDI) instruction monitors a discrete (true or false) input, and checks for alarm conditions.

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
PDI(PDI tag, BusObj);
```

| PDI argument | Position | Matching source fields |
| --- | --- | --- |
| PDI tag | 1 | No documented matching type/role |
| BusObj | 2 | table-2 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Configuration Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: PDI.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PDI | P_DISCRETE_INPUT | tag | Data structure required for proper operation of instruction. |
| BusObj | BUS_OBJ | tag | Bus component. May be null. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PDI | unknown | unknown | unknown | not stated | — | — |
| BusObj | unknown | unknown | unknown | not stated | — | — |

<a id="table-8"></a>

### Alarms — members (table-8)

Language: shared or unspecified; form: unspecified; instruction: PDI; structure: P_DISCRETE_INPUT.

| Member | Alarm Name | Description |
| --- | --- | --- |
| Sts_TgtDisagree | Alm_TgtDisagree | Target Disagree status. |
| Sts_IOFault | Alm_IOFault | I/O Fault status (not generated when PV Substitution is active). |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Sts_TgtDisagree | unknown | unknown | unknown | not stated | — | — |
| Sts_IOFault | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- Shared / unspecified: Public members are standard, visible tag members that are programmatically accessible. Private, or hidden, members are used in HMI faceplates and are not programmatically accessible. Private members are listed in separate tables after public members.
- Shared / unspecified: Discrete tag-based alarms are defined for these members.
- Shared / unspecified: Mark the alarm as used or unused and set standard configuration members of the discrete Logix Tag based alarm. Access alarm elements using this format:
- Shared / unspecified: PDITag.@Alarms.AlarmName.AlarmElement
- Shared / unspecified: There are Program, Operator, and External commands that enable the Reset and Reset & Acknowledge of all alarms of the instruction (Alarm Set) at the same time. This diagram shows how the commands interact with the instruction.

## Source uncertainties and extraction notices

- **missing-source-type** (table-8, Sts_TgtDisagree): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_IOFault): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `343573.htm` — SHA-256 `e303c328fc5d85018e42aa1a418c179ee82d838eaaff0acc5963a334850f8232`
  - Instruction Set → PlantPAx instructions → Process Discrete Input (PDI)
- `344483.htm` — SHA-256 `e2ebcdfb1baedd205915332982cf1b8dfae8faf954641ad8235dc9d35ac3e25c`
  - Instruction Set → PlantPAx instructions → Process Discrete Input (PDI)
- `344484.htm` — SHA-256 `e2ebcdfb1baedd205915332982cf1b8dfae8faf954641ad8235dc9d35ac3e25c`
  - Instruction Set → PlantPAx instructions → Process Discrete Input (PDI)
