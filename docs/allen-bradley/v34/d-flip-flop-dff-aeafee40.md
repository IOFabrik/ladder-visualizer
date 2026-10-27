# D Flip-Flop (DFF)

Logix Designer v34 · instruction

The DFF instruction sets the Q output to the state of the D input on a cleared to set transition of the Clock input.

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
DFF(DFF_tag);
```

| DFF argument | Position | Matching source fields |
| --- | --- | --- |
| DFF_tag | 1 | table-1 row 1; table-4 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: DFF.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| DFF tag | FLIP_FLOP_D | structure | DFF structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| DFF tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### FLIP_FLOP_D Structure — members (table-2)

Language: FBD; form: unspecified; instruction: DFF; structure: FLIP_FLOP_D.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If cleared, the instruction does not execute and outputs are not updated. Default is set. |
| D | BOOL | The input to the instruction. Default is cleared. |
| Clear | BOOL | Clear input to the instruction. If set, the instruction clears Q and sets QNot. |
| Clock | BOOL | Clock input to the instruction. Default is cleared. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| D | input | read | source-label | not stated | Default is cleared. | — |
| Clear | input | read | source-label | not stated | — | — |
| Clock | input | read | source-label | not stated | Default is cleared. | — |

<a id="table-3"></a>

### FLIP_FLOP_D Structure — members (table-3)

Language: FBD; form: unspecified; instruction: DFF; structure: FLIP_FLOP_D.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. |
| Q | BOOL | The output of the instruction. |
| QNot | BOOL | The complement of the Q output. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Q | output | write | source-label | not stated | — | — |
| QNot | output | write | source-label | not stated | — | — |

<a id="table-4"></a>

### Structured Text — operands (table-4)

Language: ST; form: instruction; instruction: DFF.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| DFF tag | FLIP_FLOP_D | structure | DFF structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| DFF tag | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14806.htm` — SHA-256 `7c913cc63164dfb0a57e08f0c8b944b31fc61446c6bd60fb8d9d090e49ae7785`
  - Instruction Set → Logical and Move Instructions → D Flip-Flop (DFF)
- `19260.htm` — SHA-256 `f7f3920a5b71d39d4b3583f5d853e74c3129532bb089a601bf61a7f153561530`
  - Instruction Set → Logical and Move Instructions → D Flip-Flop (DFF)
