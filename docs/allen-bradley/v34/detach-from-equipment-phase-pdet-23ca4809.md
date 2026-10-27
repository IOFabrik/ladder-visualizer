# Detach from Equipment Phase (PDET)

Logix Designer v34 · instruction

Use the PDET instruction to relinquish ownership of an equipment phase.

This instruction applies to the Compact GuardLogix 5370 and Compact GuardLogix 5380, CompactLogix 5370, CompactLogix 5380, and CompactLogix 5480, ControlLogix 5570 and ControlLogix 5580, and GuardLogix 5570 and GuardLogix 5580 controllers.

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
| ST | instruction |  |  |

## Source syntax

**ST**

```text
PDET(Phase_Name);
```

| PDET argument | Position | Matching source fields |
| --- | --- | --- |
| Phase_Name | 1 | table-1 row 1 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: PDET.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Phase Name | PHASE | Name of the equipment phase | Equipment phase no longer to own. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Phase Name | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: The operands are the same as those for the Ladder Diagram PDET instruction.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14474.htm` — SHA-256 `71338b34a8b9c481b8b9c7399edfb68ae78db3c0711073c18b0ad67a30162e02`
  - Instruction Set → Equipment Phase Instructions → Detach from Equipment Phase (PDET)
- `19264.htm` — SHA-256 `243e8a75ff949a163835db0d161659695576e1368e0ae2865bd24b1760f060a6`
  - Instruction Set → Equipment Phase Instructions → Detach from Equipment Phase (PDET)
