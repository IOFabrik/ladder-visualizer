# Two-Argument Arctangent (ATAN2)

Logix Designer v38 · instruction

The ATAN2 instruction takes the two-argument arc tangent of the Source values and stores the result in the Destination (in radians).

This information applies to the Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram; FBD Function |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | function | table-2, table-3 |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: ATAN2.

| Operand | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Format | Description |
| --- | --- | --- | --- |
| Source Y | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | immediate tag | Source Y of ATAN2 Input |
| Source X | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | immediate tag | Source X of ATAN2 Input |
| Dest | REAL LREAL | tag | Tag to store result of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source Y | unknown | unknown | unknown | not stated | — | — |
| Source X | unknown | unknown | unknown | not stated | — | — |
| Dest | output | write | derived | not stated | — | — |

<a id="table-2"></a>

### FBD Function — operands (table-2)

Language: FBD; form: function; instruction: ATAN2.

| Operand | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Description |
| --- | --- | --- |
| Source Y | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | Source Y of ATAN2 Input |
| Source Y | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | Source X of ATAN2 Input |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source Y | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### FBD Function — operands (table-3)

Language: FBD; form: function; instruction: ATAN2.

| Output Operand (Right Pin) | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Description |
| --- | --- | --- |
| Dest | REAL LREAL | Result of the function. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Dest | output | write | source-label | not stated | — | — |

## Interface notes

- FBD / function: See FBD Functions.
- FBD / function: The ATAN2 operator can be used in various RLL expressions. Similarly, the ATAN2 function is invoked in Structured Text statements. ATAN2 returns a FLOAT result containing the result of two argument arc tangent of the Source Y and Source X. Depending on the context, this value can then be type converted if appropriate.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/trigonometric/two-argument-arctangent--atan2-.html` — SHA-256 `84e03c9de616c2695e521394867480164ccb788a341818508bf0465e464f0259`
  - Instruction Set → trigonometric → Two-Argument Arctangent (ATAN2)
