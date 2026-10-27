# Selected Negate (SNEG)

Logix Designer v34 · instruction

The SNEG instruction uses a digital input to select between the input value and the negative of the input value.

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
SNEG(SNEG_tag);
```

| SNEG argument | Position | Matching source fields |
| --- | --- | --- |
| SNEG_tag | 1 | table-1 row 1; table-4 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: SNEG.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| SNEG tag | SELECTABLE_NEGATE | Structure | SNEG structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SNEG tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### SNEG Structure — members (table-2)

Language: FBD; form: unspecified; instruction: SNEG; structure: SNEG.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If false, the instruction does not execute and outputs are not updated. Default is true. Structured Text: No effect. The instruction executes. |
| In | REAL | The analog signal input to the instruction. Valid = any float Default = 0.0 |
| NegateEnable | BOOL | Negate enable. When NegateEnable is true, the instruction sets Out to the negative value of In. Default is true. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is true. | — |
| In | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| NegateEnable | input | read | source-label | not stated | Default is true. | — |

<a id="table-3"></a>

### SNEG Structure — members (table-3)

Language: FBD; form: unspecified; instruction: SNEG; structure: SNEG.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. Cleared to false if Out overflows. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |

<a id="table-4"></a>

### Structured Text — operands (table-4)

Language: ST; form: instruction; instruction: SNEG.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| SNEG tag | SELECTABLE_NEGATE | Structure | SNEG structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SNEG tag | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14825.htm` — SHA-256 `f7ab235cb395789fe08712ee451874db818766bd730de36711e47be414283d74`
  - Instruction Set → Select/Limit Instructions → Selected Negate (SNEG)
- `19510.htm` — SHA-256 `f688dd085eb545cb98891a3fdd657d783c1ec53148cc6048d928b2cdf97fe81e`
  - Instruction Set → Select/Limit Instructions → Selected Negate (SNEG)
