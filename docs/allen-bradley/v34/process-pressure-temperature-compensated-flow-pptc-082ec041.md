# Process Pressure/Temperature Compensated Flow (PPTC)

Logix Designer v34 · instruction

The Pressure/Temperature Compensated Flow (PPTC) instruction calculates a flow at standard temperature and pressure, essentially a mass flow rate, given a volumetric flow rate or differential pressure measurement.

This information applies to the ControlLogix 5380P and 5580P controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 |  |
| FBD | unspecified | table-2 |  |
| ST | instruction | table-2 |  |

## Source syntax

**ST**

```text
PPTC(PPTC_01);
```

| PPTC argument | Position | Matching source fields |
| --- | --- | --- |
| PPTC_01 | 1 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Configuration Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: PPTC.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PlantPAx Control | P_PRESS_TEMP_COMPENSATED | tag | Data structure required for proper operation of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PlantPAx Control | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- Shared / unspecified: Public members are standard, visible tag members that are programmatically accessible. Private, hidden members are used in HMI faceplates and are not programmatically accessible. Private members are listed in separate tables after public members.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `372353.htm` — SHA-256 `67f7053eee63a426b81597103f8266c71ed2bc1e0959d3832bc2aa629d3a58fe`
  - Instruction Set → PlantPAx instructions → Process Pressure/Temperature Compensated Flow (PPTC)
- `374787.htm` — SHA-256 `a07880fb62357e9bc576dc2f75419ae14bb2e344a8324d53a2acdd02b5f3637f`
  - Instruction Set → PlantPAx instructions → Process Pressure/Temperature Compensated Flow (PPTC)
- `374788.htm` — SHA-256 `a07880fb62357e9bc576dc2f75419ae14bb2e344a8324d53a2acdd02b5f3637f`
  - Instruction Set → PlantPAx instructions → Process Pressure/Temperature Compensated Flow (PPTC)
