# Process Dual Sensor Analog Input (PAID)

Logix Designer v34 · instruction

The Process Dual Sensor Analog Input (PAID) instruction monitors one analog Process Variable (PV) by using two analog input signals, from sources such as dual sensors, dual transmitters, and dual input channels.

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
PAID (PAIDTag, 0);
```

| PAID argument | Position | Matching source fields |
| --- | --- | --- |
| PAIDTag | 1 | No documented matching type/role |
| 0 | 2 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Configuration Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: PAID.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PlantPAx Control | P_ANALOG_INPUT_DUAL | tag | Data structure required for proper operation of instruction. |
| BusObj | BUS_OBJ | tag | Bus component |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PlantPAx Control | unknown | unknown | unknown | not stated | — | — |
| BusObj | unknown | unknown | unknown | not stated | — | — |

<a id="table-8"></a>

### BUS_OBJ Structure — members (table-8)

Language: shared or unspecified; form: unspecified; instruction: PAID; structure: BUS_OBJ.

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

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- Shared / unspecified: Public members are standard, visible tag members that are programmatically accessible. Private, hidden members are used in HMI faceplates and are not programmatically accessible. Private members are listed in separate tables after public members.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `374543.htm` — SHA-256 `b081d3bbc2d9215ca67eb7df3ef329fee084d60c2691d770938ce5e311f7a983`
  - Instruction Set → PlantPAx instructions → Process Dual Sensor Analog Input (PAID)
- `375632.htm` — SHA-256 `a901e1f2f8b97bb6d2ab1a3ff9da30bd34d9c7bd60062d368fe460a8f81eccb8`
  - Instruction Set → PlantPAx instructions → Process Dual Sensor Analog Input (PAID)
- `375633.htm` — SHA-256 `a901e1f2f8b97bb6d2ab1a3ff9da30bd34d9c7bd60062d368fe460a8f81eccb8`
  - Instruction Set → PlantPAx instructions → Process Dual Sensor Analog Input (PAID)
