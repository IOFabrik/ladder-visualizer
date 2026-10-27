# Set Dominant (SETD)

Logix Designer v38 · instruction

The SETD instruction uses Set and Reset inputs to control latched outputs.

This instruction applies to the CompactLogix 5370, ControlLogix 5570, ControlLogix 5580, and ControlLogix 5590 controllers.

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

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/processdrives_move_logical/Set-dominant--setd-_2.html` — SHA-256 `2dc55e36f1d341690832425556fdf8c96d40803c817ba5af523126c035426572`
  - Instruction Set → processdrives_move_logical → Set Dominant (SETD)
- `help/clinset/processdrives_move_logical/Set-dominant--setd-.html` — SHA-256 `0fd824f835c50be469eabec187b3277f596aba2fa48be0707902636ec61fea0c`
  - Instruction Set → processdrives_move_logical → Set Dominant (SETD)
