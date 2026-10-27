# Process Permissives (PPERM)

Logix Designer v34 · instruction

The Process Permissives (PPERM) instruction collects, or sums up, the permissive conditions that allow a piece of equipment to energize.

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
PPERM (PPERM tag);
```

| PPERM argument | Position | Matching source fields |
| --- | --- | --- |
| PPERM tag | 1 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Configuration Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: PPERM.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PlantPAx Control | P_PERMISSIVE | tag | Data structure required for proper operation of instruction. |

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

- `374682.htm` — SHA-256 `b24cba61da454bd2d041accc9924314aa44d488e0a35dbee25d8d1b9e7079acc`
  - Instruction Set → PlantPAx instructions → Process Permissives (PPERM)
- `374774.htm` — SHA-256 `45cfe0769c90dcaf0a1a313074ee921bbbff59fa117e9ce79a911d68c22b7272`
  - Instruction Set → PlantPAx instructions → Process Permissives (PPERM)
- `374775.htm` — SHA-256 `45cfe0769c90dcaf0a1a313074ee921bbbff59fa117e9ce79a911d68c22b7272`
  - Instruction Set → PlantPAx instructions → Process Permissives (PPERM)
