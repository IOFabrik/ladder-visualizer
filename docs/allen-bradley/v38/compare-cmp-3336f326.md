# Compare (CMP)

Logix Designer v38 · instruction

Define the CMP expression using operators, tags, and immediate values.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers. Controller differences are noted where applicable.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: CMP.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Expression | SINT INT DINT REAL String type | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL String type | immediate tag | An expression consisting of tags and/or immediate values separated by operators |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Expression | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: These are the operands for the CMP instruction.
- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Except when specified, structure operands are shared by multiple instructions.
- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- RLL / instruction: The following is the Ladder Diagram operand.
- RLL / instruction: For each operator used in an expression, one or two operands (tags or immediate values) must be provided. Use the following table to format operators and operands within an expression.
- RLL / instruction: The instructions performs operations in the expression are in a prescribed order, not necessarily the order they appear. The order of operation can be specified by grouping terms within parentheses, forcing the instruction to perform an operation within the parentheses ahead of their operations.
- RLL / instruction: Operations of equal order are performed from left to right.
- RLL / instruction: To use strings of ASCII characters in an expression, follow these guidelines:
- RLL / instruction: An expression can compare two string tags.
- RLL / instruction: ASCII characters cannot be entered directly into the expression.
- RLL / instruction: The following operands are permitted:
- RLL / instruction: Strings are equal if their characters match.
- RLL / instruction: ASCII characters are case-sensitive. Uppercase A ($41) is not equal to lowercase a ($61).
- RLL / instruction: The hexadecimal values of the characters determine if one string is less than or greater than another string.
- RLL / instruction: When the two strings are sorted as in a telephone directory, the order of the strings determine which one is greater.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/compare/compare--cmp-.html` — SHA-256 `60b3e73a1392ac986006c06fa19d373b8a4860e68b00c3aea8d1d2ffa56cddf2`
  - Instruction Set → compare → Compare (CMP)
