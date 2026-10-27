# Convert to BCD (TO_BCD)

Logix Designer v38 · instruction

The TO_BCD instruction converts a decimal value (0 Source 99,999,999) to a BCD value and stores the result in the Destination.


## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram; FBD Block |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 |  |
| FBD | block | table-3 | table-4, table-5 |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: TO_BCD.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Source | SINT INT DINT | SINT INT DINT LINT USINT UINT UDINT ULINT | Immediate tag | Value to convert to BCD 0 Source 99,999,999 |
| Destination | SINT INT DINT | SINT INT DINT LINT USINT UINT UDINT ULINT | tag | Tag to store the result |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | input | read | derived | not stated | — | — |
| Destination | output | write | derived | not stated | — | — |

<a id="table-3"></a>

### FBD Block — operands (table-3)

Language: FBD; form: block; instruction: TO_BCD.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| TO_BCD tag | FBD_CONVERT | Structure | TO_BCD structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| TO_BCD tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### FBD_CONVERT Structure — members (table-4)

Language: FBD; form: block; instruction: TO_BCD; structure: FBD_CONVERT.

| Input Member | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If cleared, the instruction does not execute and outputs are not updated. Default is set. |
| Source | DINT | Input to the conversion instruction. Valid = any integer |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| Source | input | read | source-label | not stated | — | Valid = any integer |

<a id="table-5"></a>

### FBD_CONVERT Structure — members (table-5)

Language: FBD; form: block; instruction: TO_BCD; structure: FBD_CONVERT.

| Output Member | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Enable output. |
| Dest | DINT | Result of the conversion instruction. Math status flags are set for this output. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Dest | output | write | source-label | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data conversions.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/math-conversions/convert-to-bcd--to-bcd-.html` — SHA-256 `b1aa2fa2e1a564a2aaadc759b285672f839ffd73c61011a8e75fa81ff13f9c14`
  - Instruction Set → math-conversions → Convert to BCD (TO_BCD)
