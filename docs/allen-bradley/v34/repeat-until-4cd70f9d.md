# REPEAT_UNTIL

Logix Designer v34 · language-construct

Use the REPEAT_UNTIL loop to continue performing an action until conditions are true.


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
| bool_ expression | BOOL | Tag expression | BOOL tag or expression that evaluates to a BOOL value (BOOL expression) |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| bool_ expression | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: REPEAT
- Shared / unspecified: <statement>;

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14755.htm` — SHA-256 `f39dacb01e6b055a37183e0824407aca415667ae4a0fdd1c83b1bebcf6ddd94d`
  - Instruction Set → Structured Text Attributes → REPEAT_UNTIL
