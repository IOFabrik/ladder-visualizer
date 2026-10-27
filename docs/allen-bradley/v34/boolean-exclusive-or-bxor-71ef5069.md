# Boolean Exclusive OR (BXOR)

Logix Designer v34 · instruction

The BXOR instruction performs an exclusive OR on two Boolean inputs.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available in ladder diagram. |
| FBD | documented | Function Block Diagram; FBD Block; FBD Function |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction |  |  |
| FBD | block | table-2 | table-3, table-4 |
| FBD | function | table-5, table-6 |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### FBD Block — operands (table-2)

Language: FBD; form: block; instruction: BXOR.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| BXOR tag | FBD_BOOLEAN_XOR | Structure | BXOR structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| BXOR tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### FBD_BOOLEAN_XOR Structure — members (table-3)

Language: FBD; form: block; instruction: BXOR; structure: FBD_BOOLEAN_XOR.

| Input Members | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If cleared, the instruction does not execute and outputs are not updated. Default is set. |
| In1 | BOOL | First Boolean input. Default is cleared. |
| In2 | BOOL | Second Boolean input. Default is cleared. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| In1 | input | read | source-label | not stated | Default is cleared. | — |
| In2 | input | read | source-label | not stated | Default is cleared. | — |

<a id="table-4"></a>

### FBD_BOOLEAN_XOR Structure — members (table-4)

Language: FBD; form: block; instruction: BXOR; structure: FBD_BOOLEAN_XOR.

| Output Members | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. |
| Out | BOOL | The output of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Out | output | write | source-label | not stated | — | — |

<a id="table-5"></a>

### FBD Function — operands (table-5)

Language: FBD; form: function; instruction: BXOR.

| Input Operands (Left Pins) | Input Operands (Left Pins) | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Description |
| --- | --- | --- | --- |
| In1 | In1 | BOOL | First Boolean input. |
| In2 | In2 | BOOL | Second Boolean input. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| In1 | input | read | source-label | not stated | — | — |
| In2 | input | read | source-label | not stated | — | — |

<a id="table-6"></a>

### FBD Function — operands (table-6)

Language: FBD; form: function; instruction: BXOR.

| Output Operands (Right Pin) | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Description |
| --- | --- | --- |
| Out | BOOL | The output of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Out | output | write | source-label | not stated | — | — |

## Interface notes

- FBD / function: See FBD Functions.

## Related reference topics

- [Bitwise Exclusive Or (XOR)](bitwise-exclusive-or-xor-03d37fd2.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14794.htm` — SHA-256 `f45adf1d070daa814fff3c5c97b758f3096a83df58b36e99b9ffdbbbecc6bc54`
  - Instruction Set → Move/Logical Instructions → Boolean Exclusive OR (BXOR)
- `346308.htm` — SHA-256 `d8dd8545dc9c5d0fc57720fb98a141e71b42001589a1bf0c02c8b48bc6ac7dc8`
  - Instruction Set → Move/Logical Instructions → Boolean Exclusive OR (BXOR)
