# Compute (CPT)

Logix Designer v38 · instruction

When enabled, the CPT instruction evaluates the expression and places the result in the Dest.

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

Language: RLL; form: instruction; instruction: CPT.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Dest | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | tag | Tag to store the result. |
| Expression | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | immediate tag | An expression consisting of tags and/or immediate values separated by operators. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Dest | output | write | derived | not stated | — | — |
| Expression | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Except when specified, structure operands are shared by multiple instructions.
- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- RLL / instruction: For each operator used in an expression, one or two operands (tags or immediate values) must be provided. Use the following table to format operators and operands within an expression.
- RLL / instruction: The instruction performs the operations in the expressions in a prescribed order. Specify the order of operation by grouping terms within parentheses. This forces the instruction to perform an operation within the parentheses ahead of the other operations.
- RLL / instruction: Operations of equal order are performed from left to right.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/compute/compute--cpt-.html` — SHA-256 `6fefd11ed1e7d5294c70d19cf0436fa9cb8c41a931e06d0d06df89502fad346c`
  - Instruction Set → compute → Compute (CPT)
