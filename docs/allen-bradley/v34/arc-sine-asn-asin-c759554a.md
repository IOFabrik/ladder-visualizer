# Arc Sine (ASN, ASIN)

Logix Designer v34 · instruction

When enabled, the ASN instruction takes the arc sine of the Source value and stores the result in the Destination (in radians).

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

This source topic documents `ASN`, `ASIN`. Instruction-specific tables retain their labels.

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-4"></a>

### Ladder Diagram — operands (table-4)

Language: RLL; form: instruction; instruction: shared or unspecified.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Source | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | Immediate tag | Value to convert to arc sine |
| Destination | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | tag | Tag to store result of the instruction |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | input | read | derived | not stated | — | — |
| Destination | output | write | derived | not stated | — | — |

<a id="table-5"></a>

### FBD Block — operands (table-5)

Language: FBD; form: block; instruction: shared or unspecified.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| ASN | FBD_MATH_ADVANCED | tag | ASN structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| ASN | unknown | unknown | unknown | not stated | — | — |

<a id="table-6"></a>

### FBD Function — operands (table-6)

Language: FBD; form: function; instruction: shared or unspecified.

| Operand | Operand | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Description |
| --- | --- | --- | --- |
| Source | Source | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | Value to convert to arc sine. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | input | read | derived | not stated | — | — |

<a id="table-7"></a>

### FBD Function — operands (table-7)

Language: FBD; form: function; instruction: shared or unspecified.

| Output Operand (Right Pin) | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Description |
| --- | --- | --- |
| Dest | REAL LREAL | Result of the function. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Dest | output | write | source-label | not stated | — | — |

<a id="table-8"></a>

### FBD_MATH_ADVANCED Structure — members (table-8)

Language: FBD; form: function; instruction: shared or unspecified; structure: FBD_MATH_ADVANCED.

| Input Member | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| Source | REAL | Input to the trigonometric instruction |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| Source | input | read | source-label | not stated | — | — |

<a id="table-9"></a>

### FBD_MATH_ADVANCED Structure — members (table-9)

Language: FBD; form: function; instruction: shared or unspecified; structure: FBD_MATH_ADVANCED.

| Output Member | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if the instruction executed without fault when it was enabled. |
| Dest | REAL | Result of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Dest | output | write | source-label | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- FBD / function: See FBD Functions.
- FBD / function: The ASN operator can be used in various RLL expressions. Similarly, the ASIN function is invoked in Structured Text statements. Both ASN/ASIN return a floating point result containing the arc sine of the Source. Depending on the context this value may then be type converted if appropriate.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14750.htm` — SHA-256 `ce65c580cb1d6f03a15667a061fe40e177d2469331f8db41b831856d30b3ab3d`
  - Instruction Set → Trigonometric Instructions → Arc Sine (ASN, ASIN)
- `19155.htm` — SHA-256 `6dbbbcf6ddaaf921d02f604665ddec8b15d713e074b4d630a6ba45a646cc776f`
  - Instruction Set → Trigonometric Instructions → Arc Sine (ASN, ASIN)
- `19156.htm` — SHA-256 `6dbbbcf6ddaaf921d02f604665ddec8b15d713e074b4d630a6ba45a646cc776f`
  - Instruction Set → Trigonometric Instructions → Arc Sine (ASN, ASIN)
- `378619.htm` — SHA-256 `9ec0376c6f3780d6c98277f98bdae537e884f660aae2c093ba06062ce9cad755`
  - Instruction Set → Trigonometric Instructions → Arc Sine (ASN, ASIN)
