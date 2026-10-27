# Set Dominant (SETD)

Logix Designer v34 · instruction

The SETD instruction uses Set and Reset inputs to control latched outputs.

This instruction applies to the CompactLogix 5370, ControlLogix 5570, and ControlLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available in ladder diagram logic. |
| FBD | documented | Function Block |
| ST | documented | Structured Text; Structured text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction |  |  |
| FBD | unspecified | table-1 | table-3, table-4 |
| ST | instruction | table-2 | table-3, table-4 |

## Source syntax

**ST**

```text
SETD(SETD_tag);
```

| SETD argument | Position | Matching source fields |
| --- | --- | --- |
| SETD_tag | 1 | table-1 row 1; table-2 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: SETD.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| SETD tag | DOMINANT_SET | structure | SETD structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SETD tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Structured text — operands (table-2)

Language: ST; form: instruction; instruction: SETD.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| SETD tag | DOMINANT_SET | structure | SETD structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SETD tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### DOMINANT_SET Structure — members (table-3)

Language: ST; form: instruction; instruction: SETD; structure: DOMINANT_SET.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If cleared, the instruction does not execute and outputs are not updated. Default is set. |
| Set | BOOL | Set input to the instruction. Default is cleared. |
| Reset | BOOL | Reset input to the instruction. Default is cleared. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| Set | input | read | source-label | not stated | Default is cleared. | — |
| Reset | input | read | source-label | not stated | Default is cleared. | — |

<a id="table-4"></a>

### DOMINANT_SET Structure — members (table-4)

Language: ST; form: instruction; instruction: SETD; structure: DOMINANT_SET.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. |
| Out | BOOL | The output of the instruction. |
| OutNot | BOOL | The inverted output of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Out | output | write | source-label | not stated | — | — |
| OutNot | output | write | source-label | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14804.htm` — SHA-256 `1a4935cb2b8383642d44365133f1e03f855aee180a1401ccf07e0649443854db`
  - Instruction Set → Logical and Move Instructions → Set Dominant (SETD)
- `19512.htm` — SHA-256 `af1f13a4f4f0518f9f8ee71ecdb1a3e01d572397cbce3b3a24786f467101cd15`
  - Instruction Set → Logical and Move Instructions → Set Dominant (SETD)
