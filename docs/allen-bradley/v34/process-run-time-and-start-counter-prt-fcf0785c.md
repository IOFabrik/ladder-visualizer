# Process Run Time and Start Counter (PRT)

Logix Designer v34 · instruction

The Process Run Time and Start Counter (PRT) instruction records the total run time and number of instances the motor or other equipment starts.

This information applies to the ControlLogix 5380P and 5580P controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 |  |
| FBD | unspecified | table-2 |  |
| ST | instruction | table-2 |  |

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

<a id="table-2"></a>

### Configuration Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: PRT.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PRT | P_RUN_TIME | tag | PRT structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PRT | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `364185.htm` — SHA-256 `87603aab064843ef3f242da6e941f5e86d9f759b9fced70c7655be226d7c0e40`
  - Instruction Set → PlantPAx instructions → Process Run Time and Start Counter (PRT)
- `374770.htm` — SHA-256 `d75909f71b00ba3b65cf185eab199a004b2927078759b7d50c8408b5e248fb9f`
  - Instruction Set → PlantPAx instructions → Process Run Time and Start Counter (PRT)
- `374771.htm` — SHA-256 `d75909f71b00ba3b65cf185eab199a004b2927078759b7d50c8408b5e248fb9f`
  - Instruction Set → PlantPAx instructions → Process Run Time and Start Counter (PRT)
