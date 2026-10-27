# Step plus transition

Logix Designer v38 · language-construct

The Step + Transition represents a language construct consisting of a step wired to a transition.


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
| Step | SFC_STEP | tag | a major function of your process containing events done during a particular time, phase, or station. |
| Transition | BOOL | tag | a transition is the true or false condition that tells the controller when to go to the next step |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Step | unknown | unknown | unknown | not stated | — | — |
| Transition | unknown | unknown | unknown | not stated | — | — |

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/sfc/step-plus-transition.html` — SHA-256 `51be4d379412972fd7ceafcc97f208efee18875875e2eae171405235802b990a`
  - Instruction Set → sfc → Step plus transition
