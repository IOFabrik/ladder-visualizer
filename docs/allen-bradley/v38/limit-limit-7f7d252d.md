# Limit (LIMIT)

Logix Designer v38 · instruction

The LIMIT instruction tests if the Test value is within the range of the Low and High Limits as indicated in the LIMIT Flow Chart (True).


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
| FBD | function | table-6, table-7 |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: LIMIT.

| Operand | Data Type CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers | Format | Description |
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

Language: FBD; form: block; instruction: LIMIT.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| LIMIT | FBD_LIMIT | tag | LIMIT structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| LIMIT | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### FBD_LIMIT Structure — members (table-4)

Language: FBD; form: block; instruction: LIMIT; structure: FBD_LIMIT.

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

Language: FBD; form: block; instruction: LIMIT; structure: FBD_LIMIT.

| Output Members | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if the instruction is enabled. |
| Dest | BOOL | Set to true if Limit test is true. Cleared to false if Limit test is false. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Dest | output | write | source-label | not stated | — | — |

<a id="table-6"></a>

### FBD Function — operands (table-6)

Language: FBD; form: function; instruction: LIMIT.

| Input Operands (Left Pins) | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers | Description |
| --- | --- | --- |
| Low Limit | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | Value of lower limit |
| Test | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | Value to test against limits. |
| High Limit | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL | Value of upper limit. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Low Limit | input | read | source-label | not stated | — | — |
| Test | input | read | source-label | not stated | — | — |
| High Limit | input | read | source-label | not stated | — | — |

<a id="table-7"></a>

### FBD Function — operands (table-7)

Language: FBD; form: function; instruction: LIMIT.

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

- `help/clinset/compare/limit--limit-.html` — SHA-256 `d746b6a2f2b72570f6615253674adb8bc6e617a6405ee00efeff6a5c1caac23e`
  - Instruction Set → compare → Limit (LIMIT)
