# Arc Sine (ASIN)

Logix Designer v38 · instruction

When enabled, the Arc Sine (ASIN) instruction takes the arc sine of the Source value and stores the result in the Destination (in radians).


## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram; FBD Block; FBD Function |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 |  |
| FBD | block | table-3 | table-6, table-7 |
| FBD | function | table-4, table-5 | table-6, table-7 |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: ASIN.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Source | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | Immediate tag | Value to convert to arc sine |
| Destination | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | tag | Tag to store result of the instruction |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | input | read | derived | not stated | — | — |
| Destination | output | write | derived | not stated | — | — |

<a id="table-3"></a>

### FBD Block — operands (table-3)

Language: FBD; form: block; instruction: ASIN.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| ASN | FBD_MATH_ADVANCED | tag | ASN structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| ASN | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### FBD Function — operands (table-4)

Language: FBD; form: function; instruction: ASIN.

| Operand | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers | Description |
| --- | --- | --- |
| Source | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | Value to convert to arc sine. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | input | read | derived | not stated | — | — |

<a id="table-5"></a>

### FBD Function — operands (table-5)

Language: FBD; form: function; instruction: ASIN.

| Output Operand (Right Pin) | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers | Description |
| --- | --- | --- |
| Dest | REAL LREAL | Result of the function. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Dest | output | write | source-label | not stated | — | — |

<a id="table-6"></a>

### FBD_MATH_ADVANCED Structure — members (table-6)

Language: FBD; form: function; instruction: ASIN; structure: FBD_MATH_ADVANCED.

| Input Member | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| Source | REAL | Input to the trigonometric instruction |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| Source | input | read | source-label | not stated | — | — |

<a id="table-7"></a>

### FBD_MATH_ADVANCED Structure — members (table-7)

Language: FBD; form: function; instruction: ASIN; structure: FBD_MATH_ADVANCED.

| Output Member | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if the instruction executed without fault when it was enabled. |
| Dest | REAL | Result of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Dest | output | write | source-label | not stated | — | — |

## Interface notes

- FBD / function: See FBD Functions.
- FBD / function: The ASIN operator can be used in various RLL expressions. Similarly, the ASIN function is invoked in Structured Text statements. ASIN returns a floating point result containing the arc sine of the Source. Depending on the context this value may then be type converted if appropriate.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/trigonometric/arc-sine--asin-.html` — SHA-256 `0a8300d177e7b085e39c39b1f535deffe32b299d299b8d63045c750e09724f54`
  - Instruction Set → trigonometric → Arc Sine (ASIN)
