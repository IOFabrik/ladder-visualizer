# Equipment Sequence Override (SOVR)

Logix Designer v34 · instruction

Use the Equipment Sequence Override (SOVR) instruction to send a HOLD, STOP, or ABORT command to an Equipment Sequence, regardless of ownership.

This instruction applies to the Compact GuardLogix 5370 and Compact GuardLogix 5380, CompactLogix 5370, CompactLogix 5380, and CompactLogix 5480, ControlLogix 5570 and ControlLogix 5580, and GuardLogix 5570 and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Source syntax

**ST**

```text
SOVR(SequenceName, Sequence Command, Result)
```

| SOVR argument | Position | Matching source fields |
| --- | --- | --- |
| SequenceName | 1 | table-2 row 1 |
| Sequence Command | 2 | No documented matching type/role |
| Result | 3 | table-2 row 3 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: SOVR.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Sequence Name | SEQUENCE | Name of the Equipment Sequence | Equipment Sequence to perform the command. |
| Command | Command Enum | Name of the command | Command to send to the Equipment Sequence. Send one of these commands: HOLD, STOP, or ABORT |
| Result | DINT | Tag | For an instruction to return a success or failure code, enter a DINT tag whhere the result code is to be stored. Otherwise, enter 0. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Sequence Name | unknown | unknown | unknown | not stated | — | — |
| Command | unknown | unknown | unknown | not stated | — | — |
| Result | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: The operands are the same as the Ladder Diagram.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `187925.htm` — SHA-256 `25aeeeb9dec068a31ec69ddf9c518efe7b01059d106ee4a5db6e2399a805b779`
  - Instruction Set → Equipment Sequence instructions → Equipment Sequence Override (SOVR)
- `202117.htm` — SHA-256 `f7af216a993b6010de2f0a49d2c1ef9b41220cac2ae883768340e3a3a9ce2aec`
  - Instruction Set → Equipment Sequence instructions → Equipment Sequence Override (SOVR)
