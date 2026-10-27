# WHILE_DO

Logix Designer v34 · language-construct

Use the WHILE_DO loop to continue performing an action while certain conditions are true.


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

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| bool_expression | BOOL | tag expression | BOOL tag or expression that evaluates to a BOOL value |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| bool_expression | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: WHILE bool_expression DO
- Shared / unspecified: <statement>;

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14754.htm` — SHA-256 `affc8420e2be9b8246d9b8b703bdc49b95e80239c06881e64bd8b7489f9d40b7`
  - Instruction Set → Structured Text Attributes → WHILE_DO
