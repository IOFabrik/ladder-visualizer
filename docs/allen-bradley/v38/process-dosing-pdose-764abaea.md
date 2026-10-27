# Process Dosing (PDOSE)

Logix Designer v38 · instruction

The Process Dosing (PDOSE) instruction controls an ingredient addition that uses a flow meter or weigh scale to measure the quantity of ingredient added.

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
PDOSE (PDOSE tag, Inp_QtyPV, Inp_RatePV, BusObj);
```

| PDOSE argument | Position | Matching source fields |
| --- | --- | --- |
| PDOSE tag | 1 | No documented matching type/role |
| Inp_QtyPV | 2 | table-1 row 2 |
| Inp_RatePV | 3 | table-1 row 3 |
| BusObj | 4 | table-1 row 4 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Configuration Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: PDOSE.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PlantPAx Control | P_DOSING | tag | Data structure required for proper operation of instruction. |
| Inp_QtyPV | REAL | tag | Quantity from weigh scale or flowmeter (EU or pulse count). |
| Inp_RatePV | REAL | tag | Flow rate from flowmeter (EU/Time, see Cfg_RateTime). |
| BusObj | BUS_OBJ | tag | Bus component. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PlantPAx Control | unknown | unknown | unknown | not stated | — | — |
| Inp_QtyPV | unknown | unknown | unknown | not stated | — | — |
| Inp_RatePV | unknown | unknown | unknown | not stated | — | — |
| BusObj | unknown | unknown | unknown | not stated | — | — |

<a id="table-7"></a>

### BUS_OBJ Structure — members (table-7)

Language: shared or unspecified; form: unspecified; instruction: PDOSE; structure: BUS_OBJ.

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

Language: shared or unspecified; form: unspecified; instruction: PDOSE; structure: BUS_OBJ.

| Member | Alarm Name | Description |
| --- | --- | --- |
| Sts_EqpFault | Alm_EqpFault | Equipment fault. Raised when the Inp_CtrldEqpFault input is true, or when equipment feedback signals fail to track the commanded state of the equipment within the configured time. If an equipment fault is configured as a shed fault, the flow is stopped and a reset is required to resume flow. |
| Sts_HiFlowRate | Alm_HiFlowRate | Above high limit. Raised when the flow rate exceeds the High Flow Rate limit, for a configured period of time. |
| Sts_LoFlowRate | Alm_LoFlowRate | Below low limit. Raised when the flow rate falls short of the Low Flow Rate limit, for a configured period of time. |
| Sts_OverTol | Alm_OverTol | Above over tolerance limit. Raised when the tolerance check is performed and the quantity delivered exceeds the setpoint by more than the High Tolerance threshold. |
| Sts_UnderTol | Alm_UnderTol | Below under tolerance limit. Raised when the tolerance check is performed and the quantity delivered falls short of the setpoint by more than the Low Tolerance threshold. |
| Sts_ZeroFault | Alm_ZeroFault | Zero fault. Raised if the dosing fails to clear, or if the dosing is cleared but then registers flow before flow is commanded to start. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Sts_EqpFault | unknown | unknown | unknown | not stated | — | — |
| Sts_HiFlowRate | unknown | unknown | unknown | not stated | — | — |
| Sts_LoFlowRate | unknown | unknown | unknown | not stated | — | — |
| Sts_OverTol | unknown | unknown | unknown | not stated | — | — |
| Sts_UnderTol | unknown | unknown | unknown | not stated | — | — |
| Sts_ZeroFault | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Except when specified, structure operands are shared by multiple instructions.
- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data conversions.
- Shared / unspecified: Public members are standard, visible tag members that are programmatically accessible. Private, hidden members are used in HMI faceplates and are not programmatically accessible. Private members are listed in separate tables after public members.
- Shared / unspecified: Use InOut parameters to link the Instruction to external tags that contain necessary data for the instruction to operate. These external tags must be of the data type shown, or NULL. All public InOut parameters for this instruction may be NULL.
- Shared / unspecified: Discrete tag-based alarms are defined for these members.
- Shared / unspecified: Mark the alarm as used or unused and set standard configuration members of the discrete tag-based alarm. Access alarm elements using this format:
- Shared / unspecified: Tag.@Alarms.AlarmName.AlarmElement
- Shared / unspecified: PDOSETag.@Alarms.AlarmName.AlarmElement
- Shared / unspecified: The PDOSE instruction handles alarm conditions described by these use cases and conditions:
- Shared / unspecified: Equipment fault - raised when the Inp_CtrldEqpFault input is true, or when equipment feedback signals fail to track the commanded state of the equipment within the configured time. If an equipment fault is configured as a shed fault, the flow is stopped and a reset is required to resume flow.
- Shared / unspecified: Above high limit - raised when the flow rate exceeds the High Flow Rate limit, for a configured period of time.
- Shared / unspecified: Below low limit - raised when the flow rate falls short of the Low Flow Rate limit, for a configured period of time.
- Shared / unspecified: Above over tolerance limit - raised when the tolerance check is performed and the quantity delivered exceeds the setpoint by more than the High Tolerance threshold.
- Shared / unspecified: Below under tolerance limit - raised when the tolerance check is performed and the quantity delivered falls short of the setpoint by more than the Low Tolerance threshold.
- Shared / unspecified: Zero fault - raised if the dosing fails to clear, or if the dosing is cleared but then registers flow before flow is commanded to start.
- Shared / unspecified: There are Program, Operator, and External commands that enable the Reset and Reset & Acknowledge of all alarms of the instruction (Alarm Set) at the same time. This diagram shows how the commands interact with the PDOSE instruction.

## Source uncertainties and extraction notices

- **missing-source-type** (table-8, Sts_EqpFault): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_HiFlowRate): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_LoFlowRate): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_OverTol): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_UnderTol): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-8, Sts_ZeroFault): The source has no separate data-type value for this field; consult its description and format.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/plantpax/pdose.html` — SHA-256 `0ab94badc752a3a0d9f8cf83a70830c6c7b40172963b672c6a261190ba2e3857`
  - Instruction Set → plantpax → Process Dosing (PDOSE)
