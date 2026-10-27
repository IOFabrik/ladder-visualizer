# Truncate (TRN)

Logix Designer v34 · instruction

When enabled, the TRN instruction removes (truncates) the fractional part of the Source and stores the result in the Destination.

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

Language: RLL; form: instruction; instruction: TRN.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Source | SINT INT DINT REAL | REAL LREAL | immediate tag | Value to truncate. |
| Destination | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | tag | Tag to store the result of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | input | read | derived | not stated | — | — |
| Destination | output | write | derived | not stated | — | — |

<a id="table-5"></a>

### FBD Block — operands (table-5)

Language: FBD; form: block; instruction: TRN.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| TRN | FBD_TRUNCATE | tag | TRN structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| TRN | unknown | unknown | unknown | not stated | — | — |

<a id="table-6"></a>

### FBD Function — operands (table-6)

Language: FBD; form: function; instruction: TRN.

| Input Operands (Left Pins) | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Description |
| --- | --- | --- |
| Source | REAL LREAL | Value to truncate |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | input | read | source-label | not stated | — | — |

<a id="table-7"></a>

### FBD Function — operands (table-7)

Language: FBD; form: function; instruction: TRN.

| Output Operand (Right Pin) | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Description |
| --- | --- | --- |
| Dest | LINT | Result of the function. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Dest | output | write | source-label | not stated | — | — |

<a id="table-8"></a>

### FBD_TRUNCATE Structure — members (table-8)

Language: FBD; form: function; instruction: TRN; structure: FBD_TRUNCATE.

| Input Member | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| Source | REAL | Input to the conversion instruction. Input also takes SINT, INT, DINT, LINT, USINT, UINT, UDINT, ULINT and LREAL through input tag. But the integer type will be converted to REAL type first. Converting SINT or INT or USINT or UINT to REAL, there is no data precision lost. Converting 32-bit types (DINT, UDINT) to REAL, data precision could be lost. Both data types store data in 32 bits, but the REAL type uses some of its 32 bits to store the exponent value. If precision is lost, the controller takes it from the least-significant portion of the 32 bit types (DINT, UDINT). Converting 64 bit types (LINT, ULINT and LREAL) to REAL, data precision could be lost. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| Source | input | read | source-label | not stated | — | — |

<a id="table-9"></a>

### FBD_TRUNCATE Structure — members (table-9)

Language: FBD; form: function; instruction: TRN; structure: FBD_TRUNCATE.

| Output Member | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if the instruction executed without fault when it was enabled. |
| Dest | DINT | Result of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Dest | output | write | source-label | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- FBD / function: See FBD Functions.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14671.htm` — SHA-256 `d27354bfb32cb2e50c826e6a22cd255df1a8e4cce0eaac0aff845192a2e6d5ed`
  - Instruction Set → Math Conversion Instructions → Truncate (TRN)
- `19550.htm` — SHA-256 `123693095ca011c87f5750d9fe6abbd149e033051fb938ae396d56324b9dfe47`
  - Instruction Set → Math Conversion Instructions → Truncate (TRN)
- `19551.htm` — SHA-256 `123693095ca011c87f5750d9fe6abbd149e033051fb938ae396d56324b9dfe47`
  - Instruction Set → Math Conversion Instructions → Truncate (TRN)
- `378649.htm` — SHA-256 `08141a3b8f33876ae20c7acc7bb0bc285d1f158e4418faf2ae45fe9720e12cc0`
  - Instruction Set → Math Conversion Instructions → Truncate (TRN)
