# Select (SEL)

Logix Designer v34 · instruction

The SEL instruction uses a digital input to select one of two inputs.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available in ladder diagram logic. |
| FBD | documented | Function Block |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction |  |  |
| FBD | unspecified | table-1 | table-2, table-3 |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: SEL.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| SEL tag | SELECT | structure | SEL structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SEL tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### SELECT Structure — members (table-2)

Language: FBD; form: unspecified; instruction: SEL; structure: SELECT.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If cleared, the instruction does not execute and outputs are not updated. Default is set. |
| In1 | REAL | The first analog signal input to the instruction. Valid = any float Default = 0.0 |
| In2 | REAL | The second analog signal input to the instruction. Valid = any float Default = 0.0 |
| SelectorIn | BOOL | The input that selects between In1 and In2. Default is cleared. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| In1 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| In2 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| SelectorIn | input | read | source-label | not stated | Default is cleared. | — |

<a id="table-3"></a>

### SELECT Structure — members (table-3)

Language: FBD; form: unspecified; instruction: SEL; structure: SELECT.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. Cleared on overflow. |
| Out | REAL | The calculated output of the algorithm. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Out | output | write | source-label | not stated | — | — |

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14826.htm` — SHA-256 `1433b0c03ad08fd0cb4d97d36a501327fcc97e7ea30d6454984117c37e4766b4`
  - Instruction Set → Select/Limit Instructions → Select (SEL)
