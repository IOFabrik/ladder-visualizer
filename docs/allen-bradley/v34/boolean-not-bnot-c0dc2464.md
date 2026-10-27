# Boolean NOT (BNOT)

Logix Designer v34 · instruction

The BNOT instruction complements a Boolean input.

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

Language: FBD; form: block; instruction: BNOT.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| BNOT tag | FBD_BOOLEAN_NOT | structure | BNOT structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| BNOT tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### FBD_BOOLEAN_NOT Structure — members (table-3)

Language: FBD; form: block; instruction: BNOT; structure: FBD_BOOLEAN_NOT.

| Input Members | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If cleared, the instruction does not execute and outputs are not updated. Default is set. |
| In | BOOL | Input to the instruction. Set to 1 on first download |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| In | input | read | source-label | not stated | — | — |

<a id="table-4"></a>

### FBD_BOOLEAN_NOT Structure — members (table-4)

Language: FBD; form: block; instruction: BNOT; structure: FBD_BOOLEAN_NOT.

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

Language: FBD; form: function; instruction: BNOT.

| Input Operands (Left Pins) | Input Operands (Left Pins) | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Description |
| --- | --- | --- | --- |
| In | In | BOOL | Input to the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| In | input | read | source-label | not stated | — | — |

<a id="table-6"></a>

### FBD Function — operands (table-6)

Language: FBD; form: function; instruction: BNOT.

| Output Operand (Right Pin) | Data Type CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers | Description |
| --- | --- | --- |
| Out | BOOL | The output of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Out | output | write | source-label | not stated | — | — |

## Interface notes

- FBD / function: See FBD Functions.

## Related reference topics

- [Bitwise Not (NOT)](bitwise-not-not-66822b96.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14809.htm` — SHA-256 `3f6fb963a2a6d8e1609606f4e771ae425076fed7073ac2f184462d71baeb4199`
  - Instruction Set → Move/Logical Instructions → Boolean NOT (BNOT)
- `347954.htm` — SHA-256 `d50d4affad99b01eec8465d49080d3b284b06df9334e5bf0293dad91c398bcc4`
  - Instruction Set → Move/Logical Instructions → Boolean NOT (BNOT)
