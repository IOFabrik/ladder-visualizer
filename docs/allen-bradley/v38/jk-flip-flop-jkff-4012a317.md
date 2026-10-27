# JK Flip-Flop (JKFF)

Logix Designer v38 · instruction

The JKFF instruction complements the Q and QNot outputs when the Clock input transitions from cleared to set.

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
JKFF(JKFF_tag);
```

| JKFF argument | Position | Matching source fields |
| --- | --- | --- |
| JKFF_tag | 1 | table-1 row 1; table-4 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: JKFF.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| JKFF tag | FLIP_FLOP_JK | Structure | JKFF structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| JKFF tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### FLIP_FLOP_JK Structure — members (table-2)

Language: FBD; form: unspecified; instruction: JKFF; structure: FLIP_FLOP_JK.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If cleared, the instruction does not execute and outputs are not updated. Default is set. |
| Clear | BOOL | Clear input to the instruction. If set, the instruction clears Q and sets QNot. |
| Clock | BOOL | Clock input to the instruction. Default is cleared. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| Clear | input | read | source-label | not stated | — | — |
| Clock | input | read | source-label | not stated | Default is cleared. | — |

<a id="table-3"></a>

### FLIP_FLOP_JK Structure — members (table-3)

Language: FBD; form: unspecified; instruction: JKFF; structure: FLIP_FLOP_JK.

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

Language: ST; form: instruction; instruction: JKFF.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| JKFF tag | FLIP_FLOP_JK | Structure | JKFF structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| JKFF tag | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/processdrives_move_logical/Jk-flip-flop--jkff-_2.html` — SHA-256 `fd80a421e6a6a3bbccb6714388f53fdfc5bf0ee805bed0458c565fef1a976287`
  - Instruction Set → processdrives_move_logical → JK Flip-Flop (JKFF)
- `help/clinset/processdrives_move_logical/Jk-flip-flop--jkff-.html` — SHA-256 `50c992d1f4abef44f3db4486d2b3721c535974b032ef1bbafd91dd23dff38f91`
  - Instruction Set → processdrives_move_logical → JK Flip-Flop (JKFF)
