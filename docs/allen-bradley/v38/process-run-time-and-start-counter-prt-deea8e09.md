# Process Run Time and Start Counter (PRT)

Logix Designer v38 · instruction

The Process Run Time and Start Counter (PRT) instruction records the total run time and number of instances the motor or other equipment starts.

This information applies to CompactLogix 5380P, ControlLogix 5580P, and ControlLogix 5590P controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified | table-1 |  |
| ST | instruction | table-1 |  |

## Source syntax

**ST**

```text
PRT(PRT_01);
```

| PRT argument | Position | Matching source fields |
| --- | --- | --- |
| PRT_01 | 1 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Configuration Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: PRT.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PRT | P_RUN_TIME | tag | PRT structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PRT | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Except when specified, structure operands are shared by multiple instructions.
- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data conversions.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/plantpax/prt.html` — SHA-256 `3b033cb7cbf06bceadb7bd6c8962e23be1ab10e5f41f0e776e124897bf59d7ee`
  - Instruction Set → plantpax → Process Run Time and Start Counter (PRT)
