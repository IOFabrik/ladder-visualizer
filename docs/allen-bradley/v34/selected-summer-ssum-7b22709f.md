# Selected Summer (SSUM)

Logix Designer v34 · instruction

The SSUM instruction uses Boolean inputs to select real inputs to be algebraically summed.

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
| ST | instruction | table-4 |  |

## Source syntax

**ST**

```text
SSUM(SSUM_tag);
```

| SSUM argument | Position | Matching source fields |
| --- | --- | --- |
| SSUM_tag | 1 | table-1 row 1; table-4 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: SSUM.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| SSUM tag | SELECTED_SUMMER | Structure | SSUM structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SSUM tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### SELECTABLE_SUMMER Structure — members (table-2)

Language: FBD; form: unspecified; instruction: SSUM; structure: SELECTABLE_SUMMER.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. |
| In1 | REAL | The first input to be summed. Valid = any float Default = 0.0 |
| Gain1 | REAL | Gain for the first input. Valid = any float Default = 1.0 |
| Select1 | BOOL | Selector signal for the first input. Default is false. |
| In2 | REAL | The second input to be summed. Valid = any float Default = 0.0 |
| Gain2 | REAL | Gain for the second input. Valid = any float Default = 1.0 |
| Select2 | BOOL | Selector signal for the second input. Default is false. |
| In3 | REAL | The third input to be summed. Valid = any float Default = 0.0 |
| Gain3 | REAL | Gain for the third input. Valid = any float Default = 1.0 |
| Select3 | BOOL | Selector signal for the third input. Default is false. |
| In4 | REAL | The fourth input to be summed. Valid = any float Default = 0.0 |
| Gain4 | REAL | Gain for the fourth input. Valid = any float Default = 1.0 |
| Select4 | BOOL | Selector signal for the fourth input. Default is false. |
| In5 | REAL | The fifth input to be summed. Valid = any float Default = 0.0 |
| Gain5 | REAL | Gain for the fifth input. Valid = any float Default = 1.0 |
| Select5 | BOOL | Selector signal for the fifth input. Default is false. |
| In6 | REAL | The sixth input to be summed. Valid = any float Default = 0.0 |
| Gain6 | REAL | Gain for the sixth input. Valid = any float Default = 1.0 |
| Select6 | BOOL | Selector signal for the sixth input. Default is false. |
| In7 | REAL | The seventh input to be summed. Valid = any float Default = 0.0 |
| Gain7 | REAL | Gain for the seventh input. Valid = any float Default = 1.0 |
| Select7 | BOOL | Selector signal for the seventh input. Default is false. |
| In8 | REAL | The eighth input to be summed. Valid = any float Default = 0.0 |
| Gain8 | REAL | Gain for the eighth input. Valid = any float Default = 1.0 |
| Select8 | BOOL | Selector signal for the eighth input. Default is false. |
| Bias | REAL | Bias signal input. The instruction adds the Bias to the sum of the inputs. Valid = any float Default = 0.0 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| In1 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| Gain1 | input | read | source-label | not stated | Default = 1.0 | Valid = any float Default = 1.0 |
| Select1 | input | read | source-label | not stated | Default is false. | — |
| In2 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| Gain2 | input | read | source-label | not stated | Default = 1.0 | Valid = any float Default = 1.0 |
| Select2 | input | read | source-label | not stated | Default is false. | — |
| In3 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| Gain3 | input | read | source-label | not stated | Default = 1.0 | Valid = any float Default = 1.0 |
| Select3 | input | read | source-label | not stated | Default is false. | — |
| In4 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| Gain4 | input | read | source-label | not stated | Default = 1.0 | Valid = any float Default = 1.0 |
| Select4 | input | read | source-label | not stated | Default is false. | — |
| In5 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| Gain5 | input | read | source-label | not stated | Default = 1.0 | Valid = any float Default = 1.0 |
| Select5 | input | read | source-label | not stated | Default is false. | — |
| In6 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| Gain6 | input | read | source-label | not stated | Default = 1.0 | Valid = any float Default = 1.0 |
| Select6 | input | read | source-label | not stated | Default is false. | — |
| In7 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| Gain7 | input | read | source-label | not stated | Default = 1.0 | Valid = any float Default = 1.0 |
| Select7 | input | read | source-label | not stated | Default is false. | — |
| In8 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| Gain8 | input | read | source-label | not stated | Default = 1.0 | Valid = any float Default = 1.0 |
| Select8 | input | read | source-label | not stated | Default is false. | — |
| Bias | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |

<a id="table-3"></a>

### SELECTABLE_SUMMER Structure — members (table-3)

Language: FBD; form: unspecified; instruction: SSUM; structure: SELECTABLE_SUMMER.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. Cleared to false if Out overflows. |
| Out | REAL | The calculated output of the algorithm. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Out | output | write | source-label | not stated | — | — |

<a id="table-4"></a>

### Structured Text — operands (table-4)

Language: ST; form: instruction; instruction: SSUM.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| SSUM tag | SELECTED_SUMMER | Structure | SSUM structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SSUM tag | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14824.htm` — SHA-256 `c9022acaace823ca1734bbef0866c005cbc6c1974296986979acb5f626bb1636`
  - Instruction Set → Select/Limit Instructions → Selected Summer (SSUM)
- `19511.htm` — SHA-256 `9404b4a1ccdb76272251a3ffc633e718444d9cb88ac27fae5daa42e9ba28caf2`
  - Instruction Set → Select/Limit Instructions → Selected Summer (SSUM)
