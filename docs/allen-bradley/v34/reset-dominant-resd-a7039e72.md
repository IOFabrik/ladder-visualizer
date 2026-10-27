# Reset Dominant (RESD)

Logix Designer v34 · instruction

The RESD instruction uses Set and Reset inputs to control latched outputs.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available for ladder diagram. |
| FBD | documented | Function Block |
| ST | documented | Structured Text; Structured text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction |  |  |
| FBD | unspecified | table-1 | table-2, table-3 |
| ST | instruction |  |  |

## Source syntax

**ST**

```text
RESD(RESD_tag);
```

| RESD argument | Position | Matching source fields |
| --- | --- | --- |
| RESD_tag | 1 | table-1 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: RESD.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| RESD tag | DOMINANT_RESET | structure | RESD structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| RESD tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### DOMINANT_RESET Structure — members (table-2)

Language: FBD; form: unspecified; instruction: RESD; structure: DOMINANT_RESET.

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

<a id="table-3"></a>

### DOMINANT_RESET Structure — members (table-3)

Language: FBD; form: unspecified; instruction: RESD; structure: DOMINANT_RESET.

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

- `14805.htm` — SHA-256 `55d6cf50b2fdabbba1b47680195a780192f717eeb6ad18a9d23d150df9a67356`
  - Instruction Set → Logical and Move Instructions → Reset Dominant (RESD)
- `19494.htm` — SHA-256 `a6dec7f8cbf3a30ec6078a715298a41e978be8f792deba3c4989798d1d5eedc3`
  - Instruction Set → Logical and Move Instructions → Reset Dominant (RESD)
