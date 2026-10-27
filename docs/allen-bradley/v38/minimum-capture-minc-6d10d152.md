# Minimum Capture (MINC)

Logix Designer v38 · instruction

The Minimum Capture (MINC) instruction retains the minimum value of the input over time and allows the user to re-establish a minimum as needed.

This information applies to the CompactLogix 5370, ControlLogix 5570, CompactGuardLogix 5370, GuardLogix 5570, CompactGuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available in ladder diagram. |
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
MINC(MINC_tag);
```

| MINC argument | Position | Matching source fields |
| --- | --- | --- |
| MINC_tag | 1 | table-1 row 1; table-4 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: MINC.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| MINC tag | MINIMUM_CAPTURE | structure | MINC structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| MINC tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### MINIMUM_CAPTURE Structure — members (table-2)

Language: FBD; form: unspecified; instruction: MINC; structure: MINIMUM_CAPTURE.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If cleared, the instruction does not execute and outputs are not updated. Default is set. |
| In | REAL | The analog signal input to the instruction. Valid = any float Default = 0.0 |
| Reset | BOOL | Request to reset control algorithm. The instruction sets Out = ResetValue as long as Reset is set. Default is cleared. |
| ResetValue | REAL | The reset value for the instruction. The instruction sets Out = ResetValue as long as Reset is set. Valid = any float Default = 0.0 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| In | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| Reset | input | read | source-label | not stated | Default is cleared. | — |
| ResetValue | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |

<a id="table-3"></a>

### MINIMUM_CAPTURE Structure — members (table-3)

Language: FBD; form: unspecified; instruction: MINC; structure: MINIMUM_CAPTURE.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Enable output. |
| Out | REAL | The calculated output of the algorithm. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Out | output | write | source-label | not stated | — | — |

<a id="table-4"></a>

### Structured Text — operands (table-4)

Language: ST; form: instruction; instruction: MINC.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| MINC tag | MINIMUM _CAPTURE | structure | MINC structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| MINC tag | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/procdrivesstat/minc_2.html` — SHA-256 `dd5d5cfeb9dbe38b57278fc2ac7299c6a1a5e74a3c42400e292c3044d1f3f6b3`
  - Instruction Set → procdrivesstat → Minimum Capture (MINC)
- `help/clinset/procdrivesstat/minc.html` — SHA-256 `824614c53ed9f578f39fda3864d2bd9ae662cfb7524e12be39e19bee00e26b7a`
  - Instruction Set → procdrivesstat → Minimum Capture (MINC)
