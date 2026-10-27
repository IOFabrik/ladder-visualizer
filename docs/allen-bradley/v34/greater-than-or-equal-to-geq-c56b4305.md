# Greater Than or Equal To (GEQ)

Logix Designer v34 · instruction

When enabled, the GEQ instruction and the operator test whether Source A is greater than or equal to Source B.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers. Controller differences are noted where applicable.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram; FBD Block; FBD Function |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-3, table-6 |  |
| FBD | block | table-7 | table-8, table-9 |
| FBD | function | table-11, table-12 |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-3"></a>

### Numeric Comparison — operands (table-3)

Language: RLL; form: instruction; instruction: GEQ.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Source A | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL TIME TIME32 LTIME DT LDT | immediate tag | Value to test against Source B |
| Source B | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL TIME TIME32 LTIME DT LDT | immediate tag | Value to test against Source A |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source A | input | read | derived | not stated | — | — |
| Source B | input | read | derived | not stated | — | — |

<a id="table-6"></a>

### String Comparison — operands (table-6)

Language: RLL; form: instruction; instruction: GEQ.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Source A | String type | immediate literal value tag | String to test against Source B |
| Source B | String type | immediate literal value tag | String to test against Source A |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source A | unknown | unknown | unknown | not stated | — | — |
| Source B | unknown | unknown | unknown | not stated | — | — |

<a id="table-7"></a>

### FBD Block — operands (table-7)

Language: FBD; form: block; instruction: GEQ.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| GEQ | FBD_COMPARE | tag | GEQ structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| GEQ | unknown | unknown | unknown | not stated | — | — |

<a id="table-8"></a>

### FBD_COMPARE Structure — members (table-8)

Language: FBD; form: block; instruction: GEQ; structure: FBD_COMPARE.

| Input Members | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| SourceA | REAL | Value to test against SourceB |
| SourceB | REAL | Value to test against SourceA |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| SourceA | input | read | source-label | not stated | — | — |
| SourceB | input | read | source-label | not stated | — | — |

<a id="table-9"></a>

### FBD_COMPARE Structure — members (table-9)

Language: FBD; form: block; instruction: GEQ; structure: FBD_COMPARE.

| Output Members | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if the instruction is enabled. |
| Dest | BOOL | Set to true when SourceA is greater than or equal to SourceB. Cleared to false when SourceA is less than SourceB. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Dest | output | write | source-label | not stated | — | — |

<a id="table-11"></a>

### FBD Function — operands (table-11)

Language: FBD; form: function; instruction: GEQ.

| Input Operands (Left Pins) | Data Type | Description |
| --- | --- | --- |
| SourceA (top) | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | Value to test against SourceB. |
| SourceB (bottom) | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | Value to test against SourceA. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SourceA (top) | input | read | source-label | not stated | — | — |
| SourceB (bottom) | input | read | source-label | not stated | — | — |

<a id="table-12"></a>

### FBD Function — operands (table-12)

Language: FBD; form: function; instruction: GEQ.

| Output Operand (Right Pin) | Data Type | Description |
| --- | --- | --- |
| Dest | BOOL | Set to true when SourceA is greater than or equal to SourceB. Cleared to false when SourceA is less than SourceB. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Dest | output | write | source-label | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- FBD / function: See FBD Functions.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14588.htm` — SHA-256 `3075d7e5e62919acdb70c0bff770c9bde9386be232be211c7c65c0f6d74187de`
  - Instruction Set → Compare Instructions → Greater Than or Equal To (GEQ)
- `19558.htm` — SHA-256 `206eda2c6f5c0afac625f3c322e0c9fac7f4bae1877a8350d74caa31b4842c4b`
  - Instruction Set → Compare Instructions → Greater Than or Equal To (GEQ)
- `346314.htm` — SHA-256 `0b40958bc14a1566d1b8cc0975f178b28f508d7041b1e94ed59c201e037853ca`
  - Instruction Set → Compare Instructions → Greater Than or Equal To (GEQ)
