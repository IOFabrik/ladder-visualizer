# Attach to Equipment Sequence (SATT)

Logix Designer v34 · instruction

Use the Attach to Equipment Sequence (SATT) instruction to take ownership of an Equipment Sequence.

This instruction applies to the Compact GuardLogix 5370 and Compact GuardLogix 5380, CompactLogix 5370, CompactLogix 5380, and CompactLogix 5480, ControlLogix 5570 and ControlLogix 5580, and GuardLogix 5570 and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block Diagram; This instruction is not available in function block. |
| ST | documented | Structured Text:; Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Source syntax

**ST**

```text
SATT(Sequence Name, Result)
```

| SATT argument | Position | Matching source fields |
| --- | --- | --- |
| Sequence Name | 1 | table-1 row 1 |
| Result | 2 | table-1 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: SATT.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Sequence Name | SEQUENCE | name of the Equipment Sequence | Equipment Sequence that you want to change to own (attach) to command. |
| Result | DINT | Tag | For the instruction to return a success or failure code, enter a DINT tag where the result code is to be stored. Otherwise, enter 0. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Sequence Name | unknown | unknown | unknown | not stated | — | — |
| Result | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: The operands are the same as for the Ladder Diagram.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `187923.htm` — SHA-256 `8da0038e6f2de7346679379ad49afa4ab2f704b47812d9283077437b3536c45e`
  - Instruction Set → Equipment Sequence instructions → Attach to Equipment Sequence (SATT)
- `202104.htm` — SHA-256 `e93598ef5c02c658ca81404172a0478c43be20b821c3f4e7a21336a479d5367f`
  - Instruction Set → Equipment Sequence instructions → Attach to Equipment Sequence (SATT)
