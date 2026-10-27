# Equipment Sequence Assign Sequence Identifier (SASI)

Logix Designer v34 · instruction

Use the Assign Sequence Identifier (SASI) instruction to assign a sequence ID to the Equipment Sequence.

This instruction applies to the Compact GuardLogix 5370 and Compact GuardLogix 5380, CompactLogix 5370, CompactLogix 5380, and CompactLogix 5480, ControlLogix 5570 and ControlLogix 5580, and GuardLogix 5570 and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block Diagram; This instruction is not available in Function Block. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Source syntax

**ST**

```text
SASI(Sequence Name, Sequence Id, Result)
```

| SASI argument | Position | Matching source fields |
| --- | --- | --- |
| Sequence Name | 1 | table-1 row 1 |
| Sequence Id | 2 | table-1 row 2 |
| Result | 3 | table-1 row 3 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: SASI.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Sequence Name | SEQUENCE | name of the Equipment Sequence | Equipment Sequence to which you want to assign an identifier. |
| Sequence Id | STRING | Tag | Enter a STRING tag in which the identifier is stored, or a quoted string containing up to 82 characters. |
| Result | DINT | Tag | For an instruction to return a success or failure code, enter a DINT tag where the result code is to be stored. Otherwise, enter 0. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Sequence Name | unknown | unknown | unknown | not stated | — | — |
| Sequence Id | unknown | unknown | unknown | not stated | — | — |
| Result | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: The operands are the same as for the Ladder Diagram.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `187927.htm` — SHA-256 `7ce20e8973be19c21822e334ff3f80327592310619796d3f8ee9ee932d50d33a`
  - Instruction Set → Equipment Sequence instructions → Equipment Sequence Assign Sequence Identifier (SASI)
- `202107.htm` — SHA-256 `e6bb3fad59cc4a0af2067346d8e9e0fd9c7f175e09a8b7a352c0d064a2789a66`
  - Instruction Set → Equipment Sequence instructions → Equipment Sequence Assign Sequence Identifier (SASI)
