# Cosine (COS)

Logix Designer v34 · instruction

The COS instruction takes the cosine of the Source value (in radians) and stores the result in the Destination.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers. Controller differences are noted where applicable.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram; FBD Block; FBD Function |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-4 |  |
| FBD | block | table-5 | table-8, table-9 |
| FBD | function | table-6, table-7 | table-8, table-9 |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-4"></a>

### Ladder Diagram — operands (table-4)

Language: RLL; form: instruction; instruction: COS.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Source | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | Immediate tag | Find the cosine of this value. |
| Destination | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | tag | Tag to store the result. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | unknown | unknown | unknown | not stated | — | — |
| Destination | output | write | derived | not stated | — | — |

<a id="table-5"></a>

### FBD Block — operands (table-5)

Language: FBD; form: block; instruction: COS.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| COS tag | FBD_MATH_ADVANCED | tag | COS structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| COS tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-6"></a>

### FBD Function — operands (table-6)

Language: FBD; form: function; instruction: COS.

| Operand | Operand | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Description |
| --- | --- | --- | --- |
| Source | Source | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | Value to convert to cosine. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | input | read | derived | not stated | — | — |

<a id="table-7"></a>

### FBD Function — operands (table-7)

Language: FBD; form: function; instruction: COS.

| Output Operand (Right Pin) | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Description |
| --- | --- | --- |
| Dest | REAL LREAL | Result of the function. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Dest | output | write | source-label | not stated | — | — |

<a id="table-8"></a>

### FBD_MATH_ADVANCED Structure — members (table-8)

Language: shared or unspecified; form: function; instruction: COS; structure: FBD_MATH_ADVANCED.

| Input Members | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is set. |
| Source | REAL | Input to the trigonometric instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| Source | input | read | source-label | not stated | — | — |

<a id="table-9"></a>

### FBD_MATH_ADVANCED Structure — members (table-9)

Language: shared or unspecified; form: function; instruction: COS; structure: FBD_MATH_ADVANCED.

| Output Members | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. |
| Dest | REAL | Result of the math instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Dest | output | write | source-label | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- FBD / function: See FBD Functions.
- FBD / function: The COS operator can be used in various expressions. Similarly, the COS function is invoked in Structured Text statements. Both applications of COS return a floating point result containing the cosine of the Source. Depending on the context this value may then be type converted if appropriate.

## Related reference topics

- [Radian (RAD)](radian-rad-3e5fc189.md)
- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14748.htm` — SHA-256 `969abbd5dfb24460eddf88271163f727028cc0ef38f2961d752409e58349a525`
  - Instruction Set → Trigonometric Instructions → Cosine (COS)
- `19251.htm` — SHA-256 `0c8d0af94bd1ef66df18084ddbffee9781d9943065ea360bfed8bc1472b848fa`
  - Instruction Set → Trigonometric Instructions → Cosine (COS)
- `19252.htm` — SHA-256 `0c8d0af94bd1ef66df18084ddbffee9781d9943065ea360bfed8bc1472b848fa`
  - Instruction Set → Trigonometric Instructions → Cosine (COS)
- `378621.htm` — SHA-256 `e7a9149d55e8e2f9f8c2bfdf3eafabdbb77f157b76fdc30fe92a0451820d01cb`
  - Instruction Set → Trigonometric Instructions → Cosine (COS)
