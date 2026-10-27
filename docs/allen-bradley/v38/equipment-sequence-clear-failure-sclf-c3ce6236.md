# Equipment Sequence Clear Failure (SCLF)

Logix Designer v38 · instruction

When using redundancy with an Equipment Sequence, sequence execution may not be as expected after switchover if the phase and sequence are not scheduled on the same task.

This instruction applies to the Logix Designer 5580P controllers and to ControlLogix 5590P controllers. Logix Designer 5580P controllers and ControlLogix 5590P controllers also support controller redundancy.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder diagram |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| ST | instruction | table-1 |  |

## Source syntax

**ST**

```text
SCLF(SequenceName)
```

| SCLF argument | Position | Matching source fields |
| --- | --- | --- |
| SequenceName | 1 | table-1 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Supported Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: SCLF.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Sequence Name | Sequence | name of the Equipment Sequence | Equipment Sequence for which you want to clear a failure code. |
| Result | DINT | Immediate tag | For an instruction to return a success or failure code, enter a DINT tag where the result code is stored. Otherwise, enter 0. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Sequence Name | unknown | unknown | unknown | not stated | — | — |
| Result | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: The SCLF instruction uses these operands.
- Shared / unspecified: Arithmetic status flags are not affected by the SCLF instruction. The SCLF instruction cannot trigger a fault, so there are no fault conditions for this instruction.
- Shared / unspecified: The table describes the execution steps for SCLF instructions.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/equipment-sequence-instructions/equipment-sequence-clear-failure--sclf-.html` — SHA-256 `7142342e487183e50ee1d5bdf514e489e6c1d7d7df3348d66c37f2824022339e`
  - Instruction Set → equipment-sequence-instructions → Equipment Sequence Clear Failure (SCLF)
