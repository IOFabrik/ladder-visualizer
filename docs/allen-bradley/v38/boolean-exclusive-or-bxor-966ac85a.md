# Boolean Exclusive OR (BXOR)

Logix Designer v38 · instruction

The BXOR instruction performs an exclusive OR on two Boolean inputs.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available in ladder diagram. |
| FBD | documented | Function Block Diagram; FBD Block; FBD Function |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction |  |  |
| FBD | block | table-1 | table-2, table-3 |
| FBD | function | table-4, table-5 |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### FBD Block — operands (table-1)

Language: FBD; form: block; instruction: BXOR.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| BXOR tag | FBD_BOOLEAN_XOR | Structure | BXOR structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| BXOR tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### FBD_BOOLEAN_XOR Structure — members (table-2)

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

<a id="table-3"></a>

### FBD_BOOLEAN_XOR Structure — members (table-3)

Language: FBD; form: block; instruction: BXOR; structure: FBD_BOOLEAN_XOR.

| Output Members | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. |
| Out | BOOL | The output of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Out | output | write | source-label | not stated | — | — |

<a id="table-4"></a>

### FBD Function — operands (table-4)

Language: FBD; form: function; instruction: BXOR.

| Input Operands (Left Pins) | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers | Description |
| --- | --- | --- |
| In1 | BOOL | First Boolean input. |
| In2 | BOOL | Second Boolean input. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| In1 | input | read | source-label | not stated | — | — |
| In2 | input | read | source-label | not stated | — | — |

<a id="table-5"></a>

### FBD Function — operands (table-5)

Language: FBD; form: function; instruction: BXOR.

| Output Operands (Right Pin) | Data Type CompactLogix 5380, ControlLogix 5580, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers | Description |
| --- | --- | --- |
| Out | BOOL | The output of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Out | output | write | source-label | not stated | — | — |

## Interface notes

- FBD / function: SeeFBD FunctionsFBD Functions.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/move-logical/boolean-exclusive-or--bxor-.html` — SHA-256 `144ee76bed73eacc7611cea9af4764c61b94637365e5d38f583becad9f884e59`
  - Instruction Set → move-logical → Boolean Exclusive OR (BXOR)
