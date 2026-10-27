# End of Transition (EOT)

Logix Designer v34 · instruction

The EOT instruction is used to set the state of a transition.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified |  |  |
| ST | instruction | table-2 |  |

## Source syntax

**ST**

```text
EOT(StateBit);
```

| EOT argument | Position | Matching source fields |
| --- | --- | --- |
| StateBit | 1 | table-1 row 1; table-2 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: EOT.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| State Bit | BOOL | tag | state of the transition (0=executing, 1=completed) |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| State Bit | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Structured Text — operands (table-2)

Language: ST; form: instruction; instruction: EOT.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| State Bit | BOOL | tag | state of the transition (0=executing, 1=completed) |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| State Bit | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14699.htm` — SHA-256 `d90229f62c8e88752b4b8b64a99fec9d1b617c3c41b85beaefa996f334e64b5e`
  - Instruction Set → Program Control Instructions → End of Transition (EOT)
- `19279.htm` — SHA-256 `bde0118f732469ced63b93cbb0e4e9c2b45d80460a7b2842b43322e814202450`
  - Instruction Set → Program Control Instructions → End of Transition (EOT)
