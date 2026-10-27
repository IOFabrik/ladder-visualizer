# Process Analog Input (PAI)

Logix Designer v34 · instruction

The Process Analog Input (PAI) instruction monitors an analog input and checks for alarm conditions.

This information applies to the ControlLogix 5380P and 5580P controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 | table-7 |
| FBD | unspecified | table-2 | table-7 |
| ST | instruction | table-2 | table-7 |

## Source syntax

**ST**

```text
PAI(PAI tag, BusObj);
```

| PAI argument | Position | Matching source fields |
| --- | --- | --- |
| PAI tag | 1 | No documented matching type/role |
| BusObj | 2 | table-2 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Configuration Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: PAI.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PlantPAx Control | P_ANALOG_INPUT | tag | Data structure required for proper operation of the instruction. |
| BusObj | BUS_OBJ | tag | Bus component |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PlantPAx Control | unknown | unknown | unknown | not stated | — | — |
| BusObj | unknown | unknown | unknown | not stated | — | — |

<a id="table-7"></a>

### Alarms — members (table-7)

Language: shared or unspecified; form: unspecified; instruction: PAI; structure: P_ANALOG_INPUT.

| Member | Alarm Name | Description |
| --- | --- | --- |
| Sts_Fail | Alm_Fail | Raised when any of the following is true: The PV quality is bad. The PV quality is bad if either Inp_ChanFault or Inp_ModFault input is 1. The PV bad quality check is skipped in Virtual. The Inp_PVUncertain input is true and the instruction is configured for PV uncertain status taking effect on failure. The PV uncertain check is skipped in Virtual. The PV is outside the configured failure limits. The PV is infinite or not a number (floating-point exception). The raw or engineering unit range configuration used in scaling is invalid. |
| Sts_HiHi | Alm_HiHi | Raised when the PV is above the High-High threshold and the associated gate is opened (Inp_HiHiGate = 1). The threshold, deadband, and gate delay are set in alarm configuration. |
| Sts_Hi | Alm_Hi | Raised when the PV is above the High threshold and the associated gate is opened (Inp_HiGate = 1). The threshold, deadband, and gate delay are set in alarm configuration. |
| Sts_Lo | Alm_Lo | Raised when the PV is below the Low threshold and the associated gate is opened (Inp_LoGate = 1). The threshold, deadband, and gate delay are set in alarm configuration. |
| Sts_LoLo | Alm_LoLo | Raised when the PV is below the Low-Low threshold and the associated gate is opened (Inp_LoLoGate = 1). The threshold, deadband, and gate delay are set in alarm configuration. |
| Sts_HiDev | Alm_HiDev | Raised when the amount by which the PV exceeds the setpoint or reference is above the High Deviation threshold while the associated gate is opened (Inp_HiDevGate = 1). The threshold, deadband, and gate delay are set in alarm configuration. |
| Sts_LoDev | Alm_LoDev | Raised when the amount by which the PV exceeds the setpoint or reference is below the Low Deviation threshold while the associated gate is opened (Inp_LoDevGate = 1). Since the threshold is a negative number, this is the amount the PV falls below the setpoint or reference. The threshold, deadband, and gate delay are set in alarm configuration. |
| Sts_HiRoC | Alm_HiRoC | Raised when the amount by which the absolute value of PV rate of change exceeds High Rate of Change limit while the associated gate is opened (Inp_HiRoCGate = 1). The threshold, deadband, and gate delay are set in alarm configuration. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Sts_Fail | unknown | unknown | unknown | not stated | — | — |
| Sts_HiHi | unknown | unknown | unknown | not stated | — | — |
| Sts_Hi | unknown | unknown | unknown | not stated | — | — |
| Sts_Lo | unknown | unknown | unknown | not stated | — | — |
| Sts_LoLo | unknown | unknown | unknown | not stated | — | — |
| Sts_HiDev | unknown | unknown | unknown | not stated | — | — |
| Sts_LoDev | unknown | unknown | unknown | not stated | — | — |
| Sts_HiRoC | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- Shared / unspecified: Public members are standard, visible tag members that are programmatically accessible. Private, or hidden, members are used in HMI faceplates and are not programmatically accessible. Private members are listed in separate tables after public members.
- Shared / unspecified: Discrete tag-based alarms are defined for these members.
- Shared / unspecified: Mark the alarm as used or unused and set standard configuration members of the discrete tag-based alarm. Access alarm elements using this format:
- Shared / unspecified: PAITag.@Alarms.AlarmName.AlarmElement
- Shared / unspecified: These diagrams show how Fail, High High, High, Low, Low Low, High Deviation, Low Deviation and High Rate of Change alarm conditions are calculated in the PAI instruction.

## Source uncertainties and extraction notices

- **missing-source-type** (table-7, Sts_Fail): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-7, Sts_HiHi): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-7, Sts_Hi): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-7, Sts_Lo): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-7, Sts_LoLo): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-7, Sts_HiDev): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-7, Sts_LoDev): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-7, Sts_HiRoC): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `344005.htm` — SHA-256 `aa7be0161f0c40a9fc76778fedd9268954548c28f8706f4ef3ccfb52a876b5f8`
  - Instruction Set → PlantPAx instructions → Process Analog Input (PAI)
- `344481.htm` — SHA-256 `6f5a8791d297cabd7f801fee94fe540aa056bac9cdb41420e59ba20a39f611ce`
  - Instruction Set → PlantPAx instructions → Process Analog Input (PAI)
- `344482.htm` — SHA-256 `8a113738a2227d28f184c4e22d4c36ac9a0dbc654672649dd4fd1505b0e9489b`
  - Instruction Set → PlantPAx instructions → Process Analog Input (PAI)
