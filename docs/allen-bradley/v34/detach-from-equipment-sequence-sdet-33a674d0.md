# Detach from Equipment Sequence (SDET)

Logix Designer v34 · instruction

Use the Detach from Equipment Sequence (SDET) instruction to relinquish ownership of an Equipment Sequence.

This instruction applies to the Compact GuardLogix 5370 and Compact GuardLogix 5380, CompactLogix 5370, CompactLogix 5380, and CompactLogix 5480, ControlLogix 5570 and ControlLogix 5580, and GuardLogix 5570 and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder diagram; Ladder Diagram |
| FBD | unavailable | Function Block Diagram; This instruction is not available in Function Block. |
| ST | documented | Structured text; Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Source syntax

**ST**

```text
SDET(Sequence Name)
```

| SDET argument | Position | Matching source fields |
| --- | --- | --- |
| Sequence Name | 1 | table-1 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: SDET.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Sequence Name | SEQUENCE | Name of the Equipment Sequence | Equipment Sequence for which which to detach. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Sequence Name | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: The operands are the same as for the Ladder Diagram.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `187924.htm` — SHA-256 `88d64b9046ffe42adf56f1cc6783f81115ca6eb2bdfd46791c0cbb9175eee587`
  - Instruction Set → Equipment Sequence instructions → Detach from Equipment Sequence (SDET)
- `202106.htm` — SHA-256 `c42c8372bcbee7edb4a427c8fad0cd39a2c147a54d30d6d757ddcbfaad87eb38`
  - Instruction Set → Equipment Sequence instructions → Detach from Equipment Sequence (SDET)
