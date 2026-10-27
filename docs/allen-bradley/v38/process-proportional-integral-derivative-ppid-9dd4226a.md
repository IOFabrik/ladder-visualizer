# Process Proportional + Integral + Derivative (PPID)

Logix Designer v38 · instruction

Use the Process Proportional + Integral + Derivative (PPID) instruction to manipulate the Control Variable (CV) in regulatory control loops in response to Process Variable (PV) readings and Setpoint (SP, the target PV) settings.

This information applies to CompactLogix 5380P, ControlLogix 5580P, and ControlLogix 5590 controllers.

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
PPID(PPID tag, BusObj);
```

| PPID argument | Position | Matching source fields |
| --- | --- | --- |
| PPID tag | 1 | No documented matching type/role |
| BusObj | 2 | table-1 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Configuration Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: PPID.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PlantPAx Control | P_PID | tag | Data structure required for proper operation of instruction. |
| BusObj | BUS_OBJ | tag | Bus component. May be null. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PlantPAx Control | unknown | unknown | unknown | not stated | — | — |
| BusObj | unknown | unknown | unknown | not stated | — | — |

<a id="table-7"></a>

### BUS_OBJ Structure — members (table-7)

Language: shared or unspecified; form: unspecified; instruction: PPID; structure: BUS_OBJ.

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

Language: shared or unspecified; form: unspecified; instruction: PPID; structure: BUS_OBJ.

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

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Except when specified, structure operands are shared by multiple instructions.
- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- Shared / unspecified: Public members are standard, visible tag members that are programmatically accessible. Private, or hidden, members are used in HMI faceplates and are not programmatically accessible. Private members are listed in separate tables after public members.
- Shared / unspecified: The BUS_OBJ structure links the process PID instruction to other instructions in a complex control strategy, typically into a hierarchy. A Bus Object rolls up status and alarm information from lower-level devices to higher-level control and fans out commands from higher-level control to lower-level instructions. Items link to the bus by referencing a single member of the BUS_OBJ array associated with the bus.
- Shared / unspecified: This parameter links the instruction to an external tag that contains necessary data for the instruction to operate. The external tag must be of the data type shown, or may be NULL. If NULL, the Bus functions of this instruction are not available.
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

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/plantpax/ppid.html` — SHA-256 `db7e7d2a5ce7a37662853a2ccbd76cf81e561f2fbf2d9dec63a9bd13d2368683`
  - Instruction Set → plantpax → Process Proportional + Integral + Derivative (PPID)
