# Use arithmetic operators and functions

Logix Designer v38 · language-construct

Combine multiple operators and functions in arithmetic expressions.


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

### Use arithmetic operators and functions (table-1)

| To | Use this operator | Optimal data type |
| --- | --- | --- |
| Add | + | DINT, REAL |
| Subtract/negate | - | DINT, REAL |
| Multiply | * | DINT, REAL |
| Exponent (x to the power of y) | ** | DINT, REAL |
| Divide | / | DINT, REAL |
| Modulo-divide | MOD | DINT, REAL |

### Use arithmetic operators and functions (table-2)

| For | Use this function | Optimal data type |
| --- | --- | --- |
| Absolute value | ABS (numeric_expression) | DINT, REAL |
| Arc cosine | ACOS (numeric_expression) | REAL |
| Arc sine | ASIN (numeric_expression) | REAL |
| Arc tangent | ATAN (numeric_expression) | REAL |
| Cosine | COS (numeric_expression) | REAL |
| Radians to degrees | DEG (numeric_expression) | DINT, REAL |
| Natural log | LN (numeric_expression) | REAL |
| Log base 10 | LOG (numeric_expression) | REAL |
| Degrees to radians | RAD (numeric_expression) | DINT, REAL |
| Sine | SIN (numeric_expression) | REAL |
| Square root | SQRT (numeric_expression) | DINT, REAL |
| Tangent | TAN (numeric_expression) | REAL |
| Truncate | TRUNC (numeric_expression) | DINT, REAL |

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/proc-drives/use-operators-and-functions.html` — SHA-256 `fb201473b663e81f51be2c5eb22f583fd0dbb98925574951c00a495ad1873440`
  - Instruction Set → proc-drives → Use arithmetic operators and functions
  - Instruction Set → Structured Text Attributes → Use arithmetic operators and functions
