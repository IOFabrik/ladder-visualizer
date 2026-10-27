# Process Proportional + Integral + Derivative (PPID)

Logix Designer v34 · instruction

Use the Process Proportional + Integral + Derivative (PPID) instruction to manipulate the Control Variable (CV) in regulatory control loops in response to Process Variable (PV) readings and Setpoint (SP, the target PV) settings.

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
PPID(PPID tag, BusObj);
```

| PPID argument | Position | Matching source fields |
| --- | --- | --- |
| PPID tag | 1 | No documented matching type/role |
| BusObj | 2 | table-2 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Configuration Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: PPID.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PlantPAx Control | P_PID | tag | Data structure required for proper operation of instruction. |
| BusObj | BUS_OBJ | tag | Bus component. May be null. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PlantPAx Control | unknown | unknown | unknown | not stated | — | — |
| BusObj | unknown | unknown | unknown | not stated | — | — |

<a id="table-8"></a>

### Alarms — members (table-8)

Language: shared or unspecified; form: unspecified; instruction: PPID; structure: P_PID.

| Member | Alarm Name | Description |
| --- | --- | --- |
| Sts_Fail | Alm_Fail | Instruction Failure. Raised when the PPID instruction reports an Instruction Fault. The Fault is reported under any of these conditions: Setpoint (SP) bad quality, Sts_SPBad = 1, Process variable (PV) bad quality, Sts_PVBad = 1, Control variable (CV) bad quality, Sts_CVBad = 1, Hand feedback (HandFdbk) bad quality, Sts_HandFdbkBad = 1. |
| Sts_IntlkTrip | Alm_IntlkTrip | Interlock Trip alarm. Raised when non-bypassable interlocks are not OK or bypassable interlocks are not OK when not bypassed. NAND(Inp_NBIntlkOK,(OR(Inp_IntlkOK,Stst_BypActive))). |
| Sts_HiHiDev | Alm_HiHiDev | High-High Deviation. Raised when the amount by which the PV exceeds the setpoint or reference is above the High-High Deviation threshold. The threshold, deadband, gating, and timing are set in configuration. |
| Sts_HiDev | Alm_HiDev | High Deviation. Raised when the amount by which the PV exceeds the setpoint or reference is above the High Deviation threshold. The threshold, deadband, gating, and timing are set in configuration. |
| Sts_LoDev | Alm_LoDev | Low Deviation. Raised when the amount by which the PV exceeds the setpoint or reference is below the Low Deviation threshold. (Since the threshold is a negative number, this reading is the amount the PV falls below the setpoint or reference.) The threshold, deadband, gating, and timing are set in configuration. |
| Sts_LoLoDev | Alm_LoLoDev | Low-Low Deviation. Raised when the amount by which the PV exceeds the setpoint or reference is below the Low-Low Deviation threshold. (Since the threshold is a negative number, this reading is the amount the PV falls below the setpoint or reference.) The threshold, deadband, gating, and timing are set in configuration. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Sts_Fail | unknown | unknown | unknown | not stated | — | — |
| Sts_IntlkTrip | unknown | unknown | unknown | not stated | — | — |
| Sts_HiHiDev | unknown | unknown | unknown | not stated | — | — |
| Sts_HiDev | unknown | unknown | unknown | not stated | — | — |
| Sts_LoDev | unknown | unknown | unknown | not stated | — | — |
| Sts_LoLoDev | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- Shared / unspecified: Public members are standard, visible tag members that are programmatically accessible. Private, or hidden, members are used in HMI faceplates and are not programmatically accessible. Private members are listed in separate tables after public members.
- Shared / unspecified: Discrete tag-based alarms are defined for these members.
- Shared / unspecified: Mark the alarm as used or unused and set standard configuration members of the discrete tag-based alarm. Access alarm elements using this format: PPIDTag.@Alarms.AlarmName.AlarmElement.
- Shared / unspecified: There are Program, Operator, and External commands that enable the Reset and Reset & Acknowledge of all alarms of the instruction (Alarm Set) at the same time. This diagram shows how alarm condition interact with alarm command.
- Shared / unspecified: These diagrams explain how alarm condition high-high deviation, high deviation, low deviation, low-low deviation, interlock trip and fail are derived.

## Source uncertainties and extraction notices

- **missing-source-type** (table-8, Sts_Fail): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_IntlkTrip): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_HiHiDev): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_HiDev): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_LoDev): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_LoLoDev): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `379154.htm` — SHA-256 `0af50e919e104a63366424fd7ee9ca4fd4d1df98051084121be178d0ce107599`
  - Instruction Set → PlantPAx instructions → Process Proportional + Integral + Derivative (PPID)
- `384205.htm` — SHA-256 `72762d5f0c23236501b259f61eefa7e721c81912452a63e4cc6ee257d9e3d679`
  - Instruction Set → PlantPAx instructions → Process Proportional + Integral + Derivative (PPID)
- `384206.htm` — SHA-256 `72762d5f0c23236501b259f61eefa7e721c81912452a63e4cc6ee257d9e3d679`
  - Instruction Set → PlantPAx instructions → Process Proportional + Integral + Derivative (PPID)
