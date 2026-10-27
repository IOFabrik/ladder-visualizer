# CASE_OF

Logix Designer v34 · language-construct

Use CASE_OF to select what to do based on a numerical value.


## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| ST | instruction | table-1 |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Structured Text — operands (table-1)

Language: ST; form: instruction; instruction: shared or unspecified.

| Operand | Type | Format | Enter |
| --- | --- | --- | --- |
| Numeric_ expression | SINT INT DINT REAL | Tag expression | Tag or expression that evaluates to a number (numeric expression) |
| Selector | SINT INT DINT REAL | Immediate | Same type as numeric_expression |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Numeric_ expression | unknown | unknown | unknown | not stated | — | — |
| Selector | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: CASE numeric_expression OF
- Shared / unspecified: selector1: statement;
- Shared / unspecified: selectorN: statement; ELSE

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14759.htm` — SHA-256 `caefb39601c2ccc526b2557e08c6e7ddb1f877cd697d1a69d67e1000ff3d71fb`
  - Instruction Set → Structured Text Attributes → CASE_OF
