# Alarm Set Operation (ASO)

Logix Designer v34 · instruction

The Alarm Set Operation instruction issues a specified operation to all alarm conditions of the specified alarm set.

This information applies to the Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block Diagram; This instruction is not available in Function Block Diagram. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-3 |  |
| FBD | unspecified |  |  |
| ST | instruction | table-3 |  |

## Source syntax

**ST**

```text
ASO (Alarm Set, Alarm Set Control, Operation)
```

| ASO argument | Position | Matching source fields |
| --- | --- | --- |
| Alarm Set | 1 | table-3 row 1 |
| Alarm Set Control | 2 | table-3 row 2 |
| Operation | 3 | table-3 row 3 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-3"></a>

### Operands — operands (table-3)

Language: shared or unspecified; form: unspecified; instruction: ASO.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Alarm Set | ALARM_SET | AlarmSet | The ALARM_SET structure represents alarm conditions that are operated on by this instruction. |
| Alarm Set Control | ALARM_SET_CONTROL | tag | This data type contains three BOOL flags: EnableIn EnableOut LastStateThe instruction reacts to the edge (transition of .EnableIn from false to true) instead of the level. EnableOut is always set to .EnableIn. The request to perform the instruction operation have the same priority as ProgXXX flags. |
| Operation |  | immediate | This operand can be selected from the list or entered as an integer value: 0 - Acknowledge 1 - Reset 2 - Enable 3 - Disable 4- Unshelve 5 - Suppress 6 - Unsuppress 7 - ResetAlarmCount |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Alarm Set | unknown | unknown | unknown | not stated | — | — |
| Alarm Set Control | unknown | unknown | unknown | not stated | — | — |
| Operation | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: The following table provides operands used for configuring the instruction.

## Source uncertainties and extraction notices

- **missing-source-type** (table-3, Operation): The source has no separate data-type value for this field; consult its description and format.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `338735.htm` — SHA-256 `21ac2eb4716dd9d465005a649c38d679a5e1d9262959f5ebc5e0fbce0bbf4e16`
  - Instruction Set → Alarm Instructions → Alarm Set Operation (ASO)
- `344769.htm` — SHA-256 `48c08dc752d9119ff4f64e0b17213897e2073cf0c23fe57c3e0191c582e4d55d`
  - Instruction Set → Alarm Instructions → Alarm Set Operation (ASO)
