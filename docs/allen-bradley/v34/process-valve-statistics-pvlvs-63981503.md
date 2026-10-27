# Process Valve Statistics (PVLVS)

Logix Designer v34 · instruction

The Process Valve Statistics Object (PVLVS) instruction monitors a two-state (open and close) valve and records statistics for stroke times and stroke counts to aid in planning maintenance or diagnosing valve and actuator problems.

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
PVLVS (PVLVS_01);
```

| PVLVS argument | Position | Matching source fields |
| --- | --- | --- |
| PVLVS_01 | 1 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Configuration Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: PVLVS.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PlantPAx Control | P_VALVE_STATISTICS | tag | Data structure required for proper operation of the instruction. |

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

- `364259.htm` — SHA-256 `69b2f669b234744577af0a69f58e71eaa630e129b5092dca4c8816fa775eaa9d`
  - Instruction Set → PlantPAx instructions → Process Valve Statistics (PVLVS)
- `374772.htm` — SHA-256 `b4e46bd77194410ddce8bddf715f04d9299088e9371dc51f04f59f098c7d76f5`
  - Instruction Set → PlantPAx instructions → Process Valve Statistics (PVLVS)
- `374773.htm` — SHA-256 `b4e46bd77194410ddce8bddf715f04d9299088e9371dc51f04f59f098c7d76f5`
  - Instruction Set → PlantPAx instructions → Process Valve Statistics (PVLVS)
