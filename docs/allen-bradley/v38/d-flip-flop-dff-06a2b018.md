# D Flip-Flop (DFF)

Logix Designer v38 · instruction

See Structured Text Syntax for more information on the syntax of expressions within structured text.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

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

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/processdrives_move_logical/D-flip-flop--dff-_2.html` — SHA-256 `a15354dbb657dfd2d06f8f6f55d1566ffa7d3a909fcc239c56d3835f570452d2`
  - Instruction Set → processdrives_move_logical → D Flip-Flop (DFF)
- `help/clinset/processdrives_move_logical/D-flip-flop--dff-.html` — SHA-256 `e1b6c695123ec48cc6b7e0eb8e213389ecdfe4363a7f97fd181cd3fe1068fd0a`
  - Instruction Set → processdrives_move_logical → D Flip-Flop (DFF)
