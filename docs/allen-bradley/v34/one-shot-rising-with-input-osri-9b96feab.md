# One Shot Rising with Input (OSRI)

Logix Designer v34 · instruction

The OSRI instruction sets the output bit for one execution cycle when the input bit toggles from cleared to set.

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
OSRI(OSRI_tag);
```

| OSRI argument | Position | Matching source fields |
| --- | --- | --- |
| OSRI_tag | 1 | table-1 row 1; table-2 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Structured Text — operands (table-1)

Language: ST; form: instruction; instruction: OSRI.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| OSRI tag | FBD_ONESHOT | Structure | OSRI structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| OSRI tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Function Block — operands (table-2)

Language: FBD; form: unspecified; instruction: OSRI.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| OSRI tag | FBD_ONESHOT | Structure | OSRI structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| OSRI tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### FBD_ONESHOT Structure — members (table-3)

Language: FBD; form: unspecified; instruction: OSRI; structure: FBD_ONESHOT.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | If cleared, the instruction does not execute and outputs are not updated. If set, the instruction executes. Default is set. |
| InputBit | BOOL | Input bit. Default is cleared. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| InputBit | input | read | source-label | not stated | Default is cleared. | — |

<a id="table-4"></a>

### FBD_ONESHOT Structure — members (table-4)

Language: FBD; form: unspecified; instruction: OSRI; structure: FBD_ONESHOT.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. |
| OutputBit | BOOL | Output bit |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| OutputBit | output | write | source-label | not stated | — | — |

## Related reference topics

- [One Shot Falling (OSF)](one-shot-falling-osf-4a2c0e1e.md)
- [One Shot (ONS)](one-shot-ons-065a0434.md)
- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14581.htm` — SHA-256 `b01c36cea9a97ade09952f4d6250def4aab9ee636e70078635ca30cccc1ba0e8`
  - Instruction Set → Bit Instructions → One Shot Rising with Input (OSRI)
- `19474.htm` — SHA-256 `ed5fe842c41a1db462dbbb61c42ced2151a6235fc761a3daf3f47f5d26ca27b4`
  - Instruction Set → Bit Instructions → One Shot Rising with Input (OSRI)
