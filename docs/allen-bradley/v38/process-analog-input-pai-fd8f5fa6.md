# Process Analog Input (PAI)

Logix Designer v38 · instruction

The Process Analog Input (PAI) instruction monitors an analog input and checks for alarm conditions.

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
PAI(PAI tag, BusObj);
```

| PAI argument | Position | Matching source fields |
| --- | --- | --- |
| PAI tag | 1 | No documented matching type/role |
| BusObj | 2 | table-1 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Configuration Operands — operands (table-1)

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

### BUS_OBJ Structure — members (table-7)

Language: shared or unspecified; form: unspecified; instruction: PAI; structure: BUS_OBJ.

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

Language: shared or unspecified; form: unspecified; instruction: PAI; structure: BUS_OBJ.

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

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Except when specified, structure operands are shared by multiple instructions.
- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data conversions.
- Shared / unspecified: Public members are standard, visible tag members that are programmatically accessible. Private, or hidden, members are used in HMI faceplates and are not programmatically accessible. Private members are listed in separate tables after public members.
- Shared / unspecified: The BUS_OBJ structure links the analog input instruction to other devices and instructions in a complex control strategy, typically into a hierarchy. A Bus Object rolls up status and alarm information from lower level devices to higher level control and fans out commands from higher level control to lower level devices. Items link to the bus by referencing a single member of the BUS_OBJ array associated with the bus.
- Shared / unspecified: This parameter links the instruction to an external tag that contains necessary data for the instruction to operate. The external tag must be of the data type shown, or may be NULL. If NULL, the Bus functions of this instruction are not available.
- Shared / unspecified: Discrete tag-based alarms are defined for these members.
- Shared / unspecified: Mark the alarm as used or unused and set standard configuration members of the discrete tag-based alarm. Access alarm elements using this format:
- Shared / unspecified: PAITag.@Alarms.AlarmName.AlarmElement
- Shared / unspecified: There is a Program command that enables to Reset all alarms of the instruction (Alarm Set) at the same time.
- Shared / unspecified: There are Operator commands that enable to Reset, and Reset&Acknowledge all alarms of the instruction (Alarm Set) at the same time.
- Shared / unspecified: There are External commands that enable to Reset, and Reset&Acknowledge all alarms of the instruction (Alarm Set) at the same time.
- Shared / unspecified: These diagrams show how Fail, High High, High, Low, Low Low, High Deviation, Low Deviation and High Rate of Change alarm conditions are calculated in the PAI instruction.

## Source uncertainties and extraction notices

- **missing-source-type** (table-8, Sts_Fail): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_HiHi): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_Hi): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_Lo): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_LoLo): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_HiDev): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_LoDev): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_HiRoC): The source has no separate data-type value for this field; consult its description and format.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/plantpax/pai.html` — SHA-256 `f47c5df09993b3f5ccbcff05c299fc5a80d7245ba684f13858bbb6667a5d36a9`
  - Instruction Set → plantpax → Process Analog Input (PAI)
