# Process Analog HART (PAH)

Logix Designer v34 · instruction

The Process Analog HART (PAH) instruction is used to provide HART digital data for an intelligent analog device alongside the analog input (PAI) or analog output (PAO) instruction for that device.

This information applies to the ControlLogix 5380P and 5580P controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 | table-8, table-9, table-10 |
| FBD | unspecified | table-2 | table-8, table-9, table-10 |
| ST | instruction | table-2 | table-8, table-9, table-10 |

## Source syntax

**ST**

```text
PAH(PAH_tag, Ref_HARTData, Ref_DiagTable, Ref_UnitsTable)
```

| PAH argument | Position | Matching source fields |
| --- | --- | --- |
| PAH_tag | 1 | No documented matching type/role |
| Ref_HARTData | 2 | table-2 row 2 |
| Ref_DiagTable | 3 | table-2 row 3 |
| Ref_UnitsTable | 4 | table-2 row 4 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Configuration Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: PAH.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PlantPAx ControlPlantPAx Control | P_ANALOG_HART | tag | Data structure required for proper operation of instruction. |
| Ref_HARTData | PAX_HART_DEVICE:I:0 | tag | HART device data for PlantPAx. |
| Ref_DiagTable | P_HART_CODE_DESC_STATUS[2] | tag | Lookup table for diagnostic bit number (to message and status). |
| Ref_UnitsTable | RAC_CODE_DESCRIPTION[2] | tag | Lookup table for units of measure code (to units text). |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PlantPAx ControlPlantPAx Control | unknown | unknown | unknown | not stated | — | — |
| Ref_HARTData | unknown | unknown | unknown | not stated | — | — |
| Ref_DiagTable | unknown | unknown | unknown | not stated | — | — |
| Ref_UnitsTable | unknown | unknown | unknown | not stated | — | — |

<a id="table-8"></a>

### PAX_HART_DEVICE:I:O Structure — members (table-8)

Language: shared or unspecified; form: unspecified; instruction: PAH; structure: PAX_HART_DEVICE:I:O.

| Members | Data Type | Description |
| --- | --- | --- |
| RunMode | BOOL | Always 0, not used by this instruction |
| ConnectionFaulted | BOOL | The network connection to the I/O module has been lost |
| DiagnosticActive | BOOL | I/O module has at least one diagnostic available |
| DiagnosticSequenceCount | SINT | This count increments each time the diagnostic information from the I/O module changes. It counts to +127, then loops back to -128, skipping zero. |
| CurrentSaturated | BOOL | The analog signal has reached its minimum or maximum value and does not represent the actual process variable |
| CurrentFixed | BOOL | The analog signal has been fixed by command and does not represent the actual process variable |
| MoreStatusAvailable | BOOL | At least one Command 48 (additional device status) bit is set and diagnostics should be displayed |
| CurrentMismatch | BOOL | I/O module reports digital value for loop current and actual analog loop current disagree significantly |
| ConfigurationChanged | BOOL | Device reports configuration data (scaling, text, units) have changed |
| Malfunction | BOOL | Device reports malfunction detected |
| LoopCurrent | CHANNEL_AI:I:O | HART digital value for device analog loop current (mA DC) |
| PV | CHANNEL_AI_HART:I:O | HART dynamic Primary Variable with units and status |
| SV | CHANNEL_AI_HART:I:O | HART dynamic Secondary Variable with units and status |
| TV | CHANNEL_AI_HART:I:O | HART dynamic Tertiary Variable with units and status |
| QV | CHANNEL_AI_HART:I:O | HART dynamic Quaternary Variable with units and status |
| Static | AB_5000_HART_Static_Struct:I:O | HART "static" data, such as device scale range, analog signal units of measure, and device text strings for description and tag name |
| ChDataAtSignal4 | REAL | The value provided by the I/O module analog channel when a 4.0 mA DC signal is received, provided for scaling use by an associated PAI or PAO instruction |
| ChDataAtSignal20 | REAL | The value provided by the I/O module analog channel when a 20.0 mA DC signal is received, provided for scaling use by an associated PAI or PAO instruction |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| RunMode | unknown | unknown | unknown | not stated | — | — |
| ConnectionFaulted | unknown | unknown | unknown | not stated | — | — |
| DiagnosticActive | unknown | unknown | unknown | not stated | — | — |
| DiagnosticSequenceCount | unknown | unknown | unknown | not stated | — | — |
| CurrentSaturated | unknown | unknown | unknown | not stated | — | — |
| CurrentFixed | unknown | unknown | unknown | not stated | — | — |
| MoreStatusAvailable | unknown | unknown | unknown | not stated | — | — |
| CurrentMismatch | unknown | unknown | unknown | not stated | — | — |
| ConfigurationChanged | unknown | unknown | unknown | not stated | — | — |
| Malfunction | unknown | unknown | unknown | not stated | — | — |
| LoopCurrent | unknown | unknown | unknown | not stated | — | — |
| PV | unknown | unknown | unknown | not stated | — | — |
| SV | unknown | unknown | unknown | not stated | — | — |
| TV | unknown | unknown | unknown | not stated | — | — |
| QV | unknown | unknown | unknown | not stated | — | — |
| Static | unknown | unknown | unknown | not stated | — | — |
| ChDataAtSignal4 | unknown | unknown | unknown | not stated | — | — |
| ChDataAtSignal20 | unknown | unknown | unknown | not stated | — | — |

<a id="table-9"></a>

### P_HART_CODE_DESC_STATUS Structure — members (table-9)

Language: shared or unspecified; form: unspecified; instruction: PAH; structure: P_HART_CODE_DESC_STATUS.

| Members | Data Type | Description |
| --- | --- | --- |
| Code | DINT | Diagnostic code. This is the diagnostic bit number (0 to 199) in the array of 200 bits returned in HART Command 48 (Additional Device Status), or -1 if no diagnostic bit is set. |
| Desc | STRING_32 | Diagnostic text. |
| bSts | SINT | Device Status (bitmapped): .0 = Information .1 = Maintenance Required .2 = Off Specification .3 = Function Check .4 = Failed |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Code | unknown | unknown | unknown | not stated | — | — |
| Desc | unknown | unknown | unknown | not stated | — | — |
| bSts | unknown | unknown | unknown | not stated | — | — |

<a id="table-10"></a>

### RAC_CODE_DESCRIPTION[x] Structure — members (table-10)

Language: shared or unspecified; form: unspecified; instruction: PAH; structure: RAC_CODE_DESCRIPTION[x].

| Members | Data Type | Description |
| --- | --- | --- |
| Code | DINT | Code for which to look up Description. |
| Desc | STRING | Description for given Code. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Code | unknown | unknown | unknown | not stated | — | — |
| Desc | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- Shared / unspecified: The PAX_HART_DEVICE:I:0 data type is associated with the Add-On Profile for Highly Integrated HART modules such as the 5094-IF8IH.
- Shared / unspecified: Public members are standard, visible tag members that are programmatically accessible. Private, hidden members are used in HMI faceplates and are not programmatically accessible. Private members are listed in separate tables after public members.
- Shared / unspecified: The PAX_HART_DEVICE:I:O structure is the input assembly subtype used by Highly-Integrated HART I/O modules to provide all the HART data required for this instruction:
- Shared / unspecified: The P_HART_CODE_DESC_STATUS structure is used to look up the diagnostic text and device status associated with a particular Command 48 diagnostic bit. The device provides a 200-bit (25 byte) array of data, where each bit set indicates a particular diagnostic condition. An array of members of this type is used to allow the instruction to display a text description and status for a given bit.
- Shared / unspecified: This parameter links the instruction to an external tag that contains necessary data for the instruction to operate. The external tag must be of the data type shown, or may be NULL. If NULL, the diagnostic bit lookup function is not performed.
- Shared / unspecified: The RAC_CODE_DESCRIPTION[x] structure is an array of engineering unit code numbers and corresponding engineering units text pairs, used as a lookup table. The instruction searches the table for the engineering units code received from the device and displays the corresponding engineering unit text for the variable. This parameter links the instruction to an external tag that contains necessary data for the instruction to operate. The external tag must be of the data type shown, or may be NULL. If NULL, the unit code lookup function is not performed.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `381410.htm` — SHA-256 `f72da8529f00d3f60425d7030407c5778946bbaf2a438627fa37379c4420d0c4`
  - Instruction Set → PlantPAx instructions → Process Analog HART (PAH)
- `384420.htm` — SHA-256 `b978a78bef53746cd8341574e4653d26691f9a4afe3d1b9e3aa6751e86e49014`
  - Instruction Set → PlantPAx instructions → Process Analog HART (PAH)
- `384421.htm` — SHA-256 `b978a78bef53746cd8341574e4653d26691f9a4afe3d1b9e3aa6751e86e49014`
  - Instruction Set → PlantPAx instructions → Process Analog HART (PAH)
