# Determine the order of execution

Logix Designer v38 · language-construct

The operations written into an expression perform in a prescribed order.


## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| ST | documented | Structured Text topic in the source index |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| ST | construct |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

## Operators, constructs and qualifiers

### Determine the order of execution (table-1)

| Order | Operation |
| --- | --- |
| 1 | () |
| 2 | function (...) |
| 3 | ** |
| 4 | - (negate) |
| 5 | NOT |
| 6 | *,/,MOD |
| 7 | +,- (subtract) |
| 8 | &lt;,&lt;=,&gt;,&gt;= |
| 9 | =,&lt;&gt; |
| 10 | &,AND |
| 11 | XOR |
| 12 | OR |

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/proc-drives/determine-the-order-of-execution.html` — SHA-256 `6109e365e5e1f2b957df30ae3693497713a68d637f00585e2ad8b23f6a618ba7`
  - Instruction Set → proc-drives → Determine the order of execution
  - Instruction Set → Structured Text Attributes → Determine the order of execution
