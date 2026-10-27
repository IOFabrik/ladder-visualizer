# Masked Move with Target (MVMT)

Logix Designer v34 · instruction

The MVMT instruction copies the Source to a Destination and allows portions of the data to be masked.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers. Controller differences are noted where applicable.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available in Ladder Diagram. |
| FBD | documented | Function Block |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction |  |  |
| FBD | unspecified | table-2 | table-3, table-4 |
| ST | instruction |  |  |

## Source syntax

**ST**

```text
MVMT(MVMT_tag);
```

| MVMT argument | Position | Matching source fields |
| --- | --- | --- |
| MVMT_tag | 1 | table-2 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Function Block — operands (table-2)

Language: FBD; form: unspecified; instruction: MVMT.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| MVMT tag | FBD_MASKED_MOVE | Structure | MVMT structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| MVMT tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### FBD_MASKED_MOVE Structure — members (table-3)

Language: FBD; form: unspecified; instruction: MVMT; structure: FBD_MASKED_MOVE.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | If cleared, the instruction does not execute and outputs are not updated. If set, the instruction executes. Default is set. |
| Source | DINT | Input value to move to Destination based on value of Mask. Valid = any integer |
| Mask | DINT | Mask of bits to move from Source to Dest. All bits set to one cause the corresponding bits to move from Source to Dest. All bits that are set to zero cause the corresponding bits not to move from Source to Dest. Valid = any integer |
| Target | DINT | Input value to move to Dest prior to moving Source bits through the Mask. Valid = any integer |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| Source | input | read | source-label | not stated | — | Valid = any integer |
| Mask | input | read | source-label | not stated | — | Valid = any integer |
| Target | input | read | source-label | not stated | — | Valid = any integer |

<a id="table-4"></a>

### FBD_MASKED_MOVE Structure — members (table-4)

Language: FBD; form: unspecified; instruction: MVMT; structure: FBD_MASKED_MOVE.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. |
| Dest | DINT | Result of the masked move operation. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Dest | output | write | source-label | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for information on the syntax of expressions within structured text.

## Related reference topics

- [Masked Move (MVM)](masked-move-mvm-c43a571c.md)
- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14690.htm` — SHA-256 `8beebb1d2b7d868ac0fc930a55732719bd0bb9bf8342ca78e19a50c519a83110`
  - Instruction Set → Move/Logical Instructions → Masked Move with Target (MVMT)
- `19505.htm` — SHA-256 `dd4d49ea55a363d76178fc1e6b152438db77a377f2e3f8a0ade02f8c27b26434`
  - Instruction Set → Move/Logical Instructions → Masked Move with Target (MVMT)
