# Compare (CMP)

Logix Designer v34 · instruction

Define the CMP expression using operators, tags, and immediate values.

This information applies to the Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: CMP.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Expression | SINT INT DINT REAL String type | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL BOOL String type | immediate tag | An expression consisting of tags and/or immediate values separated by operators |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Expression | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: These are the operands for the CMP instruction.
- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- RLL / instruction: The following is the Ladder Diagram operand.
- RLL / instruction: For each operator used in an expression, one or two operands (tags or immediate values) must be provided. Use the following table to format operators and operands within an expression.
- RLL / instruction: The operations in the expression are performed by the instruction in a prescribed order, not necessarily the order they appear. The order of operation can be specified by grouping terms within parentheses, forcing the instruction to perform an operation within the parentheses ahead of their operations.
- RLL / instruction: Operations of equal order are performed from left to right.
- RLL / instruction: To use strings of ASCII characters in an expression, follow these guidelines:

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14592.htm` — SHA-256 `77b23e0ef341707cc66f9e99894a726519ca339cfdcf9799c30195b087cd2d0e`
  - Instruction Set → Compare Instructions → Compare (CMP)
