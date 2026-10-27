# IF_THEN

Logix Designer v38 · language-construct

Use IF_THEN to complete an action when specific conditions occur.


## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| ST | documented | Structured Text topic in the source index |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| ST | construct | table-1 |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: shared or unspecified.

| Operand | Type | Format | Enter |
| --- | --- | --- | --- |
| Bool_ expression | BOOL | Tag expression | BOOL tag or expression that evaluates to a BOOL value (BOOL expression) |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Bool_ expression | unknown | unknown | unknown | not stated | — | — |

## Operators, constructs and qualifiers

### Description (table-2)

| If | And | Use this construct |
| --- | --- | --- |
| Doing something if or when conditions are true | Do nothing if conditions are false | IF_THEN |
| Doing something if or when conditions are true | Do something else if conditions are false | IF_THEN_ELSE |
| Selecting alternative statements or groups of statements based on input conditions | Do nothing if conditions are false | IF_THEN_ELSIF |
| Selecting alternative statements or groups of statements based on input conditions | Assign default statements if all conditions are false | IF_THEN_ELSIF_ELSE |

## Interface notes

- Shared / unspecified: IF bool_expression THEN
- Shared / unspecified: <statement>;

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/proc-drives/if_then.html` — SHA-256 `39c5149afc1e504b7850a67644b1473c908dbad397d55e6a0cc12878a9f37e34`
  - Instruction Set → proc-drives → IF_THEN
  - Instruction Set → Structured Text Attributes → IF_THEN
