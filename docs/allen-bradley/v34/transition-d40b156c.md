# Transition

Logix Designer v34 · language-construct

The Transition determines if the controller goes on to execute the next step.


## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; Not Available |
| FBD | unavailable | Function Block; Not Available |
| SFC | documented | Sequential Function Chart |
| ST | unavailable | Structured Text; Not Available |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | construct |  |  |
| FBD | unspecified |  |  |
| SFC | element | table-2 |  |
| ST | construct |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Sequential Function Chart — operands (table-2)

Language: SFC; form: element; instruction: shared or unspecified.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Transition | BOOL | tag | a transition is the true or false condition that tells the controller when to go to the next step |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Transition | unknown | unknown | unknown | not stated | — | — |

## Related reference topics

- [Step + Transition](step-transition-faa7f1f2.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `136794.htm` — SHA-256 `9fe317a52d9e36c89363994d7aac93f68d49831cb483abfd2132d98e147a91d1`
  - Instruction Set → Sequential Function Chart (SFC) Instructions → Transition
