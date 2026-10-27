# Determine the order of execution

Logix Designer v34 · language-construct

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

## Related reference topics

- [Structured Text Components: Expressions](structured-text-components-expressions-2daaed7f.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `271130.htm` — SHA-256 `908391b248eaa08c6681f3455db168c5e49e1efcc60b0a541272441fc537ff8e`
  - Instruction Set → Structured Text Attributes → Determine the order of execution
