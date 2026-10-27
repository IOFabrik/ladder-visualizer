# Bit Field Distribute with Target (BTDT)

Logix Designer v34 · instruction

The BTDT instruction first copies the Target to the Destination.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers. Controller differences are noted where applicable.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available in a ladder diagram. |
| FBD | documented | Function Block |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction |  |  |
| FBD | unspecified | table-1 |  |
| ST | instruction |  | table-2, table-3 |

## Source syntax

**ST**

```text
BTDT(BTDT_tag);
```

| BTDT argument | Position | Matching source fields |
| --- | --- | --- |
| BTDT_tag | 1 | table-1 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: BTDT.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| BTDT tag | FBD_BIT_FIELD_DISTRIBUTE | structure | BTDT structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| BTDT tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Structured Text — members (table-2)

Language: ST; form: instruction; instruction: BTDT.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | If cleared, the instruction does not execute and outputs are not updated. If set, the instruction executes. Default is set. |
| Source | DINT | Input value containing the bits to move to Destination. Valid = any integer |
| SourceBit | DINT | The bit position in Source (lowest bit number from where to start the move). Valid = 0-31 |
| Length | DINT | Number of bits to move. Valid = 1-32 |
| DestBit | DINT | The bit position in Dest (lowest bit number to start copying bits into). Valid = 0-31 |
| Target | DINT | Input value to move to Dest prior to moving bits from the Source. Valid = any integer |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| Source | input | read | source-label | not stated | — | Valid = any integer |
| SourceBit | input | read | source-label | not stated | — | Valid = 0-31 |
| Length | input | read | source-label | not stated | — | Valid = 1-32 |
| DestBit | input | read | source-label | not stated | — | Valid = 0-31 |
| Target | input | read | source-label | not stated | — | Valid = any integer |

<a id="table-3"></a>

### Structured Text — members (table-3)

Language: ST; form: instruction; instruction: BTDT.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. |
| Dest | DINT | Result of the bit move operation. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Dest | output | write | source-label | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14684.htm` — SHA-256 `49cf7387fa14946fad8bd9790f80583af71c6857520cf02beb3ee032117fcc8d`
  - Instruction Set → Move/Logical Instructions → Bit Field Distribute with Target (BTDT)
- `19209.htm` — SHA-256 `0c39b6c44ac81bdb9330e08e229f96964d5a3d3f1f363f6e54521d7529968b5b`
  - Instruction Set → Move/Logical Instructions → Bit Field Distribute with Target (BTDT)
