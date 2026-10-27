# Attach to Equipment Sequence (SATT)

Logix Designer v38 · instruction

When using redundancy with an Equipment Sequence, sequence execution may not be as expected after switchover if the phase and sequence are not scheduled on the same task.

This instruction applies to the Logix Designer 5580P controllers and to ControlLogix 5590P controllers. Logix Designer 5580P controllers and ControlLogix 5590P controllers also support controller redundancy.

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

- `help/clinset/equipment-sequence-instructions/attach-to-equipment-sequence--satt-.html` — SHA-256 `754fba3bbee358abbc6052164ca05883ef57f59eabb2d03b7afaa9b429166cee`
  - Instruction Set → equipment-sequence-instructions → Attach to Equipment Sequence (SATT)
