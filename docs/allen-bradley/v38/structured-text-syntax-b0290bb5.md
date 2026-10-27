# Structured Text Syntax

Logix Designer v38 · language-construct

Structured text is a textual programming language that uses statements to define what to execute.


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

### Structured Text Syntax (table-1)

| Term | Definition | Examples |
| --- | --- | --- |
| Assignment | Use an assignment statement to assign values to tags. The := operator is the assignment operator. Terminate the assignment with a semi colon ‘;.’ | tag := expression; |
| Expression | An expression is part of a complete assignment or construct statement. An expression evaluates to a number (numerical expression), a String (string expression), or to a true or false state (BOOL expression) |  |
| Tag Expression | A named area of the memory where data is stored (BOOL, SINT, INT, DINT, REAL, String). | value1 |
| Immediate Expression | A constant value | 4 |
| Operators Expression | A symbol or mnemonic that specifies an operation within an expression. | tag1 + tag2 tag1 &gt;= value1 |
| Function Expression | When executed, a function yields one value. Use parentheses to contain the operand of a function. Even though their syntax is similar, functions differ from instructions in that functions can be used only in expressions. Instructions cannot be used in expressions. | function(tag1) |
| Instruction | An instruction is a standalone statement. An instruction uses parentheses to contain its operands. Depending on the instruction, there can be zero, one, or multiple operands. When executed, an instruction yields one or more values that are part of a data structure. Terminate the instruction with a semi colon(;). Even though their syntax is similar, instructions differ from functions in that instructions cannot be used in expressions. Functions can be used only in expressions. | instruction(); instruction(operand); instruction(operand1, operand2,operand3); |
| Construct | A conditional statement used to trigger structured text code (that is, other statements). Terminate the construct with a semi colon (;). | IF...THEN CASE FOR...DO WHILE...DO REPEAT...UNTIL EXIT |
| Comment | Text that explains or clarifies what a section of structured text does. Use comments to make it easier to interpret the structured text. Comments do not affect the execution of the structured text. Comments can appear anywhere in structured text. | //comment (*start of comment . . . end of comment*) /*start of comment . . . end of comment*/ |

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `common-content/comm-attributes/structured-text-syntax.html` — SHA-256 `1fb6de95dc7d7e0436e95b8a4875965580db2b56e52614537f9a3a69414ea758`
  - Instruction Set → Structured Text Attributes → Structured Text Syntax
- `help/clinset/proc-drives/structured-text-syntax.html` — SHA-256 `aa79bd35f0dec9f3b4b57f13d4e91ee3b45b3fc4996e1b05a4f895f2881ea66f`
  - Instruction Set → proc-drives → Structured Text Syntax
  - Instruction Set → Structured Text Attributes → Structured Text Syntax
