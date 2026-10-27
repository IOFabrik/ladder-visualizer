# FOR_DO

Logix Designer v34 · language-construct

Use the FOR_DO loop to perform an action a number of times before doing anything else.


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

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| count | SINT INT DINT | Tag | Tag to store count position as the FOR_DO executes |
| initial_ value | SINT INT DINT | Tag expression Immediate | Must evaluate to a number Specifies initial value for count |
| final_ value | SINT INT DINT | Tag expression Immediate | Specifies final value for count, which determines when to exit the loop |
| increment | SINT INT DINT | Tag expression Immediate | (Optional) amount to increment count each time through the loop If you don’t specify an increment, the count increments by 1. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| count | output | write | derived | not stated | — | — |
| initial_ value | unknown | unknown | unknown | not stated | — | — |
| final_ value | unknown | unknown | unknown | not stated | — | — |
| increment | unknown | unknown | unknown | no | — | — |

## Interface notes

- Shared / unspecified: FOR count:= initial_value TO
- Shared / unspecified: final_value BY increment DO
- Shared / unspecified: <statement>;
- Shared / unspecified: END_FOR;

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14762.htm` — SHA-256 `bef57159728fde4e9ac0256cf7b171ce5be08ada85dce1df6420aa4d3f9162a8`
  - Instruction Set → Structured Text Attributes → FOR_DO
