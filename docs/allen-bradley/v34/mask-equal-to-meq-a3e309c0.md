# Mask Equal To (MEQ)

Logix Designer v34 · instruction

The MEQ instruction passes the Source and Compare values through a Mask and compares the results.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram; FBD Block; FBD Function |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 |  |
| FBD | block | table-3 | table-4, table-5 |
| FBD | function | table-7, table-8 |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: MEQ.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Source | SINT INT DINT | SINT INT DINT LINT USINT UINT UDINT ULINT | immediate tag | Value to test against Compare. |
| Mask | SINT INT DINT | SINT INT DINT LINT USINT UINT UDINT ULINT | immediate tag | Which bits to block or pass. |
| Compare | SINT INT DINT | SINT INT DINT LINT USINT UINT UDINT ULINT | immediate tag | Value to test against Source. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | input | read | derived | not stated | — | — |
| Mask | unknown | unknown | unknown | not stated | — | — |
| Compare | input | read | derived | not stated | — | — |

<a id="table-3"></a>

### FBD Block — operands (table-3)

Language: FBD; form: block; instruction: MEQ.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| MEQ | FBD_MASK_EQUAL | tag | MEQ structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| MEQ | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### FBD_MASK_EQUAL Structure — members (table-4)

Language: FBD; form: block; instruction: MEQ; structure: FBD_MASK_EQUAL.

| Input Members | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| Source | DINT | Value to test against Compare. |
| Mask | DINT | Defines which bits to block, such as mask. |
| Compare | DINT | Value to test against Source. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| Source | input | read | source-label | not stated | — | — |
| Mask | input | read | source-label | not stated | — | — |
| Compare | input | read | source-label | not stated | — | — |

<a id="table-5"></a>

### FBD_MASK_EQUAL Structure — members (table-5)

Language: FBD; form: block; instruction: MEQ; structure: FBD_MASK_EQUAL.

| Output Members | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if the instruction executed without fault when it was enabled. |
| Dest | BOOL | Set to true when result is true. Cleared to false when result is false. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Dest | output | write | source-label | not stated | — | — |

<a id="table-7"></a>

### FBD Function — operands (table-7)

Language: FBD; form: function; instruction: MEQ.

| Input Operands (Left Pins) | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Description |
| --- | --- | --- |
| Source | SINT INT DINT LINT USINT UINT UDINT ULINT | Value to test against Compare. |
| Mask | SINT INT DINT LINT USINT UINT UDINT ULINT | Which bits to block or pass. |
| Compare | SINT INT DINT LINT USINT UINT UDINT ULINT | Value to test against Source. |
|  | A SINT or INT tag is converted to a DINT value by zero-fill. | A SINT or INT tag is converted to a DINT value by zero-fill. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | input | read | source-label | not stated | — | — |
| Mask | input | read | source-label | not stated | — | — |
| Compare | input | read | source-label | not stated | — | — |

<a id="table-8"></a>

### FBD Function — operands (table-8)

Language: FBD; form: function; instruction: MEQ.

| Output Operand (Right Pin) | Data Type | Description |
| --- | --- | --- |
| Dest | BOOL | Set to true when result is true. Cleared to false when result is false. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Dest | output | write | source-label | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- FBD / function: See FBD Functions.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14602.htm` — SHA-256 `6b8f530d030e0afa2fdaa053e50fe075138ac58e49bb7b45b705fc036e05446a`
  - Instruction Set → Compare Instructions → Mask Equal To (MEQ)
- `19501.htm` — SHA-256 `34916e10c142d4e45a36995147170fe5245282d18051b549802245f82f7c73cd`
  - Instruction Set → Compare Instructions → Mask Equal To (MEQ)
- `346323.htm` — SHA-256 `34916e10c142d4e45a36995147170fe5245282d18051b549802245f82f7c73cd`
  - Instruction Set → Compare Instructions → Mask Equal To (MEQ)
