# Process Analog Fanout (PFO)

Logix Designer v34 · instruction

The Analog Fanout (PFO) instruction sends one primary analog output signal to multiple secondary users or devices.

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
PFO (PFO tag);
```

| PFO argument | Position | Matching source fields |
| --- | --- | --- |
| PFO tag | 1 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Configuration Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: PFO.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PlantPAx Control | P_ANALOG_FANOUT | tag | Data structure required for proper operation of instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PlantPAx Control | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- Shared / unspecified: Public members are standard, visible tag members that are programmatically accessible. Private, hidden members are used in HMI faceplates and are not programmatically accessible. Private members are listed in separate tables after public members.
- Shared / unspecified: The instruction is normally initialized in the instruction first run. Request re-initialization by setting Inp_InitializeReq = 1. For proper initialization, when adding the instruction while performing an online edit of the code, make sure that Inp_InitializeReq = 1, the default value.
- Shared / unspecified: Configure strings for HMI faceplates (FT View) and for the Logix Designer configuration dialog box. The strings are set to extended properties of tag items. Configure the strings in Logix Designer only.
- Shared / unspecified: Use the operator faceplate from the PlantPAx library of Process objects for monitoring.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `372082.htm` — SHA-256 `799190a21724ad84c40287b832d340f19e79da03f9a0d1f4a7072d15b44358a9`
  - Instruction Set → PlantPAx instructions → Process Analog Fanout (PFO)
- `372185.htm` — SHA-256 `d267367acc5666315a4949a84aee2a417d8b56abbfe1aa9aff876f3debbe700f`
  - Instruction Set → PlantPAx instructions → Process Analog Fanout (PFO)
- `372186.htm` — SHA-256 `d267367acc5666315a4949a84aee2a417d8b56abbfe1aa9aff876f3debbe700f`
  - Instruction Set → PlantPAx instructions → Process Analog Fanout (PFO)
