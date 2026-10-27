# WHILE_DO

Logix Designer v38 · language-construct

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

- `help/clinset/proc-drives/while_do.html` — SHA-256 `9660d8ae7fb214d31d299525dec4b5b2b68e7267c71fd610b7c5bcd2ee71c11c`
  - Instruction Set → proc-drives → WHILE_DO
  - Instruction Set → Structured Text Attributes → WHILE_DO
