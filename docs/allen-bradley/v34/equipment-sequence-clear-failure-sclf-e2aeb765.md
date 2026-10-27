# Equipment Sequence Clear Failure (SCLF)

Logix Designer v34 · instruction

Use the Equipment Sequence Clear Failure (SCLF) instruction to clear the failure code of an Equipment Sequence.

This instruction applies to the Compact GuardLogix 5370 and Compact GuardLogix 5380, CompactLogix 5370, CompactLogix 5380, and CompactLogix 5480, ControlLogix 5570 and ControlLogix 5580, and GuardLogix 5570 and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder diagram; Ladder Diagram |
| FBD | unavailable | Function Block Diagram; This instruction is not available in function block. |
| ST | documented | Structured text; Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Source syntax

**ST**

```text
SCLF(Sequence Name, Result)
```

| SCLF argument | Position | Matching source fields |
| --- | --- | --- |
| Sequence Name | 1 | table-1 row 1 |
| Result | 2 | table-1 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: SCLF.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Sequence Name | SEQUENCE | name of the Equipment Sequence | Equipment Sequence to clear failure code. |
| Result | DINT | Tag | For an instruction to return a success or failure code, enter a DINT tag where the result code is to be stored. Otherwise, enter 0. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Sequence Name | unknown | unknown | unknown | not stated | — | — |
| Result | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: The operands are the same as for the Ladder Diagram.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `187926.htm` — SHA-256 `67f962b403b68a5dbd3740d80025734923d60903dacb0315e6e8df7acc4cd4e7`
  - Instruction Set → Equipment Sequence instructions → Equipment Sequence Clear Failure (SCLF)
- `202108.htm` — SHA-256 `ce7d204e4ace707809aca0bc20e1246ac104078c3bffdc76e7a971a8995b082b`
  - Instruction Set → Equipment Sequence instructions → Equipment Sequence Clear Failure (SCLF)
