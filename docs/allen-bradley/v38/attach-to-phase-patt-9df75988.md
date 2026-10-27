# Attach to Phase (PATT)

Logix Designer v38 · instruction

Prevent another program or FactoryTalk Batch software from commanding an equipment phase.


## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Source syntax

**ST**

```text
PATT(Phase_Name,Result);
```

| PATT argument | Position | Matching source fields |
| --- | --- | --- |
| Phase_Name | 1 | table-1 row 1 |
| Result | 2 | table-1 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: PATT.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Phase Name | PHASE | Name of the equipment phase | Equipment phase to own. |
| Result | DINT | immediate tag | To let the instruction return a code for its success or failure, enter a DINT tag in which to store the result code. Otherwise, enter 0. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Phase Name | unknown | unknown | unknown | not stated | — | — |
| Result | output | write | derived | not stated | — | — |

## Interface notes

- ST / instruction: The operands are the same as those for the Ladder Diagram PATT instruction.
- ST / instruction: If assigning a tag to store the result of a PATT instruction, the instruction returns one of these codes when it executes:

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/equip-phase/attach-to-phase--patt-.html` — SHA-256 `96ac2b7bc4e2fa9f65aaa3560cd3dc78d1e11011b3fc2db1839756382947441e`
  - Instruction Set → equip-phase → Attach to Phase (PATT)
