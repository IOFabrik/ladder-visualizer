# Greater Than (GT)

Logix Designer v38 · instruction

When enabled, the Greater Than (GT) instruction and the operator > tests whether Source A is greater than Source B.


## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram; FBD Block; FBD Function |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2, table-3 |  |
| FBD | block | table-4 | table-5, table-6 |
| FBD | function | table-7, table-8 |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Numeric Comparison — operands (table-2)

Language: RLL; form: instruction; instruction: GT.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Source A | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL TIME TIME32 LTIME DT LDT | immediate tag | Value to test against Source B |
| Source B | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL TIME TIME32 LTIME DT LDT | immediate tag | Value to test against Source A |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source A | input | read | derived | not stated | — | — |
| Source B | input | read | derived | not stated | — | — |

<a id="table-3"></a>

### String Comparison — operands (table-3)

Language: RLL; form: instruction; instruction: GT.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Source A | String type | immediate literal value tag | String to test against Source B |
| Source B | String type | immediate literal value tag | String to test against Source A |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source A | unknown | unknown | unknown | not stated | — | — |
| Source B | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### FBD Block — operands (table-4)

Language: FBD; form: block; instruction: GT.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| GT | FBD_COMPARE | tag | GT structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| GT | unknown | unknown | unknown | not stated | — | — |

<a id="table-5"></a>

### FBD_COMPARE Structure — members (table-5)

Language: FBD; form: block; instruction: GT; structure: FBD_COMPARE.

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

<a id="table-6"></a>

### FBD_COMPARE Structure — members (table-6)

Language: FBD; form: block; instruction: GT; structure: FBD_COMPARE.

| Output Members | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if the instruction is enabled. |
| Dest | BOOL | Set to true when SourceA is greater than SourceB. Cleared to false when SourceA is not greater than SourceB. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Dest | output | write | source-label | not stated | — | — |

<a id="table-7"></a>

### FBD Function — operands (table-7)

Language: FBD; form: function; instruction: GT.

| Input Operands (Left Pins) | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers | Description |
| --- | --- | --- |
| SourceA (top) | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL TIME TIME32 LTIME DT LDT | Value to test against SourceB |
| SourceB (bottom) | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL TIME TIME32 LTIME DT LDT | Value to test against SourceA |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SourceA (top) | input | read | source-label | not stated | — | — |
| SourceB (bottom) | input | read | source-label | not stated | — | — |

<a id="table-8"></a>

### FBD Function — operands (table-8)

Language: FBD; form: function; instruction: GT.

| Output Operand (Right Pin) | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers | Description |
| --- | --- | --- |
| Dest | BOOL | Set to true when SourceA is greater than SourceB. Cleared to false when SourceA is not greater than SourceB. |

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

- `help/clinset/compare/greater-than--gt-.html` — SHA-256 `60acf74c72ae57e19884cc9329f483afb4b237aabb0532b883f8264c53de3fe1`
  - Instruction Set → compare → Greater Than (GT)
