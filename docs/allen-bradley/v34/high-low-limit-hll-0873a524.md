# High/Low Limit (HLL)

Logix Designer v34 · instruction

The HLL instruction limits an analog input between two values.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available in ladder diagram logic. |
| FBD | documented | Function Block |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction |  |  |
| FBD | unspecified | table-1 | table-2, table-3 |
| ST | instruction | table-4 | table-2, table-3 |

## Source syntax

**ST**

```text
HLL(HLL_tag);
```

| HLL argument | Position | Matching source fields |
| --- | --- | --- |
| HLL_tag | 1 | table-1 row 1; table-4 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: HLL.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| HLL tag | HL_LIMIT | structure | HLL structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| HLL tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### HL_LIMIT Structure — members (table-2)

Language: FBD; form: unspecified; instruction: HLL; structure: HL_LIMIT.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| In | REAL | The analog signal input to the instruction. Valid = any float Default = 0.0 |
| HighLimit | REAL | The high limit for the Input. If SelectLimit = 0 and HighLimit LowLimit, the instruction sets the appropriate bit in Status and sets Out = LowLimit. Valid = HighLimit &gt; LowLimit Default = 0.0 |
| LowLimit | REAL | The low limit for the Input. If SelectLimit = 0 and LowLimit HighLimit, the instruction sets the appropriate bit in Status and sets Out = LowLimit. Valid = LowLimit &lt; HighLimit Default = 0.0 |
| SelectLimit | DINT | Select limit input. This input has three settings: 0 = Use both limits 1= Use high limit 2 = Use low limit If SelectLimit is invalid, the instruction assumes SelectLimit = 0 and sets the appropriate bit in Status. Valid = 0 to 2 Default = 0 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| In | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| HighLimit | input | read | source-label | not stated | Default = 0.0 | Valid = HighLimit &gt; LowLimit Default = 0.0 |
| LowLimit | input | read | source-label | not stated | Default = 0.0 | Valid = LowLimit &lt; HighLimit Default = 0.0 |
| SelectLimit | input | read | source-label | not stated | Default = 0 | Valid = 0 to 2 Default = 0 |

<a id="table-3"></a>

### HL_LIMIT Structure — members (table-3)

Language: FBD; form: unspecified; instruction: HLL; structure: HL_LIMIT.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. Cleared to false if Out overflows. |
| Out | REAL | The calculated output of the algorithm. |
| HighAlarm | BOOL | The high alarm indicator. Set to true when In HighLimit. The HighAlarm is disabled when SelectLimit is set to 2. |
| LowAlarm | BOOL | The low alarm indicator. Set to true when In LowLimit. The LowAlarm is disabled when SelectLimit is set to 1. |
| Status | DINT | Status of the function block. |
| InstructFault (Status.0) | BOOL | The instruction detected one of the following execution errors. This is not a minor or major controller error. Check the remaining status bits to determine what occurred. |
| LimitsInv (Status.1) | BOOL | HighLimit LowLimit. |
| SelectLimitInv (Status.2) | BOOL | The value of SelectLimit is not a 0, 1, or 2. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Out | output | write | source-label | not stated | — | — |
| HighAlarm | output | write | source-label | not stated | — | — |
| LowAlarm | output | write | source-label | not stated | — | — |
| Status | output | write | source-label | not stated | — | — |
| InstructFault (Status.0) | output | write | source-label | not stated | — | — |
| LimitsInv (Status.1) | output | write | source-label | not stated | — | — |
| SelectLimitInv (Status.2) | output | write | source-label | not stated | — | — |

<a id="table-4"></a>

### Structured Text — operands (table-4)

Language: ST; form: instruction; instruction: HLL.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| HLL tag | HL_LIMIT | structure | HLL structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| HLL tag | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14820.htm` — SHA-256 `be517a12548a532ea99170c8feed73b0994bff375cbc99d1d129987f56f73022`
  - Instruction Set → Select/Limit Instructions → High/Low Limit (HLL)
- `19330.htm` — SHA-256 `60c3b5aad354391e22c6d2dace54b8ed4c1267bdafb9c7396b0d65448f288ff2`
  - Instruction Set → Select/Limit Instructions → High/Low Limit (HLL)
