# Up/Down Accumulator (UPDN)

Logix Designer v34 · instruction

The UPDN instruction adds and subtracts two inputs into an accumulated value.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available for ladder diagram diagram. |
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
UPDN(UPDN_tag)
```

| UPDN argument | Position | Matching source fields |
| --- | --- | --- |
| UPDN_tag | 1 | table-1 row 1; table-4 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: UPDN.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| UPDN tag | UP_DOWN_ACCUM | Structure | UPDN structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| UPDN tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### UPDN Structure — members (table-2)

Language: FBD; form: unspecified; instruction: UPDN; structure: UPDN.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If cleared, the instruction does not execute and outputs are not updated. Default is set. |
| Initialize | BOOL | The initialize input request for the instruction. When Initialize is set, the instruction sets Out and the internal accumulator to InitialValue. Default is cleared. |
| InitialValue | REAL | The initialize value of the instruction. Valid = any float Default = 0.0 |
| InPlus | REAL | The input added to the accumulator. Valid = any float Default = 0.0 |
| InMinus | REAL | The input subtracted from the accumulator. Valid = any float Default = 0.0 |
| Hold | BOOL | The hold input request for the instruction. When Hold is set and Initialize is cleared, Out is held. Default is cleared. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| Initialize | input | read | source-label | not stated | Default is cleared. | — |
| InitialValue | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| InPlus | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| InMinus | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| Hold | input | read | source-label | not stated | Default is cleared. | — |

<a id="table-3"></a>

### UPDN Structure — members (table-3)

Language: FBD; form: unspecified; instruction: UPDN; structure: UPDN.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. Cleared to false if Out overflows. |
| Out | REAL | The output of the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Out | output | write | source-label | not stated | — | — |

<a id="table-4"></a>

### Structured Text — operands (table-4)

Language: ST; form: instruction; instruction: UPDN.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| UPDN tag | UP_DOWN_ACCUM | Structure | UPDN structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| UPDN tag | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information of the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14789.htm` — SHA-256 `08d920996a59d0d2b0ab696201ac768a465cd183abe606df3ee870b5c8397a27`
  - Instruction Set → Drives Instructions → Up/Down Accumulator (UPDN)
- `19552.htm` — SHA-256 `419dd4323dd31bc03ab6f84665f88162ba0ccfbe9539d2ceb373ee21b95ccf1d`
  - Instruction Set → Drives Instructions → Up/Down Accumulator (UPDN)
