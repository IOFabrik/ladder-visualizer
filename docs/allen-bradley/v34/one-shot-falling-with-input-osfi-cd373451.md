# One Shot Falling with Input (OSFI)

Logix Designer v34 · instruction

The OSFI instruction sets the OutputBit for one execution cycle when the InputBit toggles from false to true.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available in ladder diagram. |
| FBD | documented | Function Block |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction |  |  |
| FBD | unspecified | table-2 | table-3, table-4 |
| ST | instruction | table-1 | table-3, table-4 |

## Source syntax

**ST**

```text
OSFI(OSFI_tag)
```

| OSFI argument | Position | Matching source fields |
| --- | --- | --- |
| OSFI_tag | 1 | table-1 row 1; table-2 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Structured Text — operands (table-1)

Language: ST; form: instruction; instruction: OSFI.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| OSFI tag | FBD_ONESHOT | Structure | OSFI structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| OSFI tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Function Block — operands (table-2)

Language: FBD; form: unspecified; instruction: OSFI.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| OSFI tag | FBD_ONESHOT | Structure | OSFI structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| OSFI tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### FBD_ONESHOT Structure — members (table-3)

Language: FBD; form: unspecified; instruction: OSFI; structure: FBD_ONESHOT.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If cleared, the instruction does not execute and outputs are not updated. Default is set. |
| InputBit | BOOL | Input bit. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| InputBit | input | read | source-label | not stated | — | — |

<a id="table-4"></a>

### FBD_ONESHOT Structure — members (table-4)

Language: FBD; form: unspecified; instruction: OSFI; structure: FBD_ONESHOT.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. |
| OutputBit | BOOL | Output bit |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| OutputBit | output | write | source-label | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for operand-related faults

## Related reference topics

- [One Shot Falling (OSF)](one-shot-falling-osf-4a2c0e1e.md)
- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14582.htm` — SHA-256 `db8ae56f3d8a4d7acd23330ed03af5b40386ed609cca5e9d109ae152467aa4bb`
  - Instruction Set → Bit Instructions → One Shot Falling with Input (OSFI)
- `19440.htm` — SHA-256 `3f757fd5e89512135352b8ce91d68d6cc9d255cb19ffa2fb28805321822ba8cb`
  - Instruction Set → Bit Instructions → One Shot Falling with Input (OSFI)
