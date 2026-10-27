# Truncate (TRUNC)

Logix Designer v38 · instruction

When enabled, the TRUNC instruction removes (truncates) the fractional part of the Source and stores the result in the Destination.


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

Language: RLL; form: instruction; instruction: TRUNC.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Source | REAL | REAL LREAL | immediate tag | Value to truncate. |
| Destination | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | tag | Tag to store the result of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | input | read | derived | not stated | — | — |
| Destination | output | write | derived | not stated | — | — |

<a id="table-3"></a>

### FBD Block — operands (table-3)

Language: FBD; form: block; instruction: TRUNC.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| TRUNC | FBD_TRUNCATE | tag | TRN structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| TRUNC | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### FBD Function — operands (table-4)

Language: FBD; form: function; instruction: TRUNC.

| Input Operands (Left Pins) | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers | Description |
| --- | --- | --- |
| Source | REAL LREAL | Value to truncate |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | input | read | source-label | not stated | — | — |

<a id="table-5"></a>

### FBD Function — operands (table-5)

Language: FBD; form: function; instruction: TRUNC.

| Output Operand (Right Pin) | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers | Description |
| --- | --- | --- |
| Dest | LINT | Result of the function. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Dest | output | write | source-label | not stated | — | — |

<a id="table-6"></a>

### FBD_TRUNCATE Structure — members (table-6)

Language: FBD; form: function; instruction: TRUNC; structure: FBD_TRUNCATE.

| Input Member | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| Source | REAL | Input to the conversion instruction. Input also takes SINT, INT, DINT, LINT, USINT, UINT, UDINT, ULINT and LREAL through input tag. But the integer type will be converted to REAL type first. Converting SINT or INT or USINT or UINT to REAL, there is no data precision lost. Converting 32-bit types (DINT, UDINT) to REAL, data precision could be lost. Both data types store data in 32 bits, but the REAL type uses some of its 32 bits to store the exponent value. If precision is lost, the controller takes it from the least-significant portion of the 32 bit types (DINT, UDINT). Converting 64 bit types (LINT, ULINT and LREAL) to REAL, data precision could be lost. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| Source | input | read | source-label | not stated | — | — |

<a id="table-7"></a>

### FBD_TRUNCATE Structure — members (table-7)

Language: FBD; form: function; instruction: TRUNC; structure: FBD_TRUNCATE.

| Output Member | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if the instruction executed without fault when it was enabled. |
| Dest | DINT | Result of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Dest | output | write | source-label | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data conversions.
- FBD / function: See FBD Functions.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/math-conversions/truncate--trn-.html` — SHA-256 `c4c888af3b7cd924f4df48447486d9d70835775a8c6879c360be878587d9cd3b`
  - Instruction Set → math-conversions → Truncate (TRUNC)
