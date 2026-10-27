# Alarm Set Operation (ASO)

Logix Designer v38 · instruction

The Alarm Set Operation (ASO) instruction issues a specified operation to all alarm conditions of the specified alarm set.

This information applies to the Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block Diagram; This instruction is not available in Function Block Diagram. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified |  |  |
| ST | instruction | table-1 |  |

## Source syntax

**ST**

```text
ASO (Alarm Set, Alarm Set Control, Operation)
```

| ASO argument | Position | Matching source fields |
| --- | --- | --- |
| Alarm Set | 1 | table-1 row 1 |
| Alarm Set Control | 2 | table-1 row 2 |
| Operation | 3 | table-1 row 3 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: ASO.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Alarm Set | ALARM_SET | AlarmSet | The ALARM_SET structure represents alarm conditions that are operated on by this instruction. |
| Alarm Set Control | ALARM_SET_CONTROL | tag | This data type contains three BOOL flags: EnableIn EnableOut LastState The instruction reacts to the edge (transition of .EnableIn from false to true) instead of the level. EnableOut is always set to .EnableIn. The request to perform the instruction operation have the same priority as ProgXXX flags. |
| Operation |  | immediate | This operand can be selected from the list or entered as an integer value: 0 - Acknowledge 1 - Reset 2 - Enable 3 - Disable 4- Unshelve 5 - Suppress 6 - Unsuppress 7 - ResetAlarmCount |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Alarm Set | unknown | unknown | unknown | not stated | — | — |
| Alarm Set Control | unknown | unknown | unknown | not stated | — | — |
| Operation | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: The same tag (ALARM_SET_CONTROL) is used as a parameter for more than one instruction invocation.
- Shared / unspecified: The .LastState structure member is modified by a user application program.
- Shared / unspecified: Acknowledge
- Shared / unspecified: Reset
- Shared / unspecified: Enable
- Shared / unspecified: Disable
- Shared / unspecified: Unshelve
- Shared / unspecified: Suppress
- Shared / unspecified: Unsuppress
- Shared / unspecified: ResetAlarmCount
- Shared / unspecified: Alarm Conditions which are configured not to support alarm operations
- Shared / unspecified: Alarm Conditions which are configured as not used

## Source uncertainties and extraction notices

- **missing-source-type** (table-1, Operation): The source has no separate data-type value for this field; consult its description and format.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/alarm/alarm-set-operation---aso.html` — SHA-256 `65f52e422945929fee77c7dc159177738a6cb9892f2a97230f2adc33e9553aae`
  - Instruction Set → alarm → Alarm Set Operation (ASO)
