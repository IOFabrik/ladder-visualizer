# Process Boolean Logic with Snapshot (PBL)

Logix Designer v38 · instruction

The Process Boolean Logic with Snapshot (PBL) instruction executes up to eight gates of configurable Boolean logic.

This information applies to CompactLogix 5380P, ControlLogix 5580P, and ControlLogix 5590P controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified | table-1 |  |
| ST | instruction | table-1 |  |

## Source syntax

**ST**

```text
PBL(PBL tag);
```

| PBL argument | Position | Matching source fields |
| --- | --- | --- |
| PBL tag | 1 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Configuration Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: PBL.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PBL | P_BOOLEAN_LOGIC | tag | Data structure required for proper operation of instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PBL | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Except when specified, structure operands are shared by multiple instructions.
- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data conversions.
- Shared / unspecified: Public members are standard, visible tag members that are programmatically accessible. Private, hidden members are used in HMI faceplates and are not programmatically accessible. Private members are in separate tables after public members.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/plantpax/pbl.html` — SHA-256 `ac5f5a7a9343645dc8586f9ad8af2f932a8e89a4c2927c2f4aba26e559ea7af5`
  - Instruction Set → plantpax → Process Boolean Logic with Snapshot (PBL)
