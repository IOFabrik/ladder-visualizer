# Limit (LIM)

Logix Designer v34 · instruction

The LIM instruction tests if the Test value is within the range of the Low and High Limits as indicated in the LIM Flow Chart (True).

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

Language: RLL; form: instruction; instruction: LIM.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Format | Description |
| --- | --- | --- | --- | --- |
| Low Limit | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | immediate tag | Value of lower limit. |
| Test | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | immediate tag | Value to test against limits. |
| High Limit | SINT INT DINT REAL | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | immediate tag | Value of upper limit. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Low Limit | unknown | unknown | unknown | not stated | — | — |
| Test | input | read | derived | not stated | — | — |
| High Limit | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### FBD Block — operands (table-3)

Language: FBD; form: block; instruction: LIM.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| LIM | FBD_LIMIT | tag | LIM structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| LIM | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### FBD_LIMIT Structure — members (table-4)

Language: FBD; form: block; instruction: LIM; structure: FBD_LIMIT.

| Input Members | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| LowLimit | REAL | Value of lower limit. |
| Test | REAL | Value to test against limits. |
| HighLimit | REAL | Value of upper limit. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| LowLimit | input | read | source-label | not stated | — | — |
| Test | input | read | source-label | not stated | — | — |
| HighLimit | input | read | source-label | not stated | — | — |

<a id="table-5"></a>

### FBD_LIMIT Structure — members (table-5)

Language: FBD; form: block; instruction: LIM; structure: FBD_LIMIT.

| Output Members | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if the instruction is enabled. |
| Dest | BOOL | Set to true if Limit test is true. Cleared to false if Limit test is false. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Dest | output | write | source-label | not stated | — | — |

<a id="table-7"></a>

### FBD Function — operands (table-7)

Language: FBD; form: function; instruction: LIM.

| Input Operands (Left Pins) | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Description |
| --- | --- | --- |
| Low Limit | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | Value of lower limit |
| Test | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | Value to test against limits. |
| High Limit | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | Value of upper limit. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Low Limit | input | read | source-label | not stated | — | — |
| Test | input | read | source-label | not stated | — | — |
| High Limit | input | read | source-label | not stated | — | — |

<a id="table-8"></a>

### FBD Function — operands (table-8)

Language: FBD; form: function; instruction: LIM.

| Output Operand (Right Pin) | Data Type | Description |
| --- | --- | --- |
| Dest | BOOL | Set to true if Limit test is true. Cleared to false if Limit test is false. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Dest | output | write | source-label | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- FBD / function: See FBD Functions.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14610.htm` — SHA-256 `08e24998daa784d29ed7a8913c2203c7def489440e1d36fc0125b567245eaaab`
  - Instruction Set → Compare Instructions → Limit (LIM)
- `19407.htm` — SHA-256 `92d7db2f9953fab846962f07a3bc00d512bcb4cca32cba47540adc9d4b6fce79`
  - Instruction Set → Compare Instructions → Limit (LIM)
- `346322.htm` — SHA-256 `442b28d854e2677bb0bc28b0ea3f7844cac3cfd46da58ca1613943fe26691b92`
  - Instruction Set → Compare Instructions → Limit (LIM)
