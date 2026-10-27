# Process Boolean Logic (PBL)

Logix Designer v34 · instruction

The Process Boolean Logic with Snapshot (PBL) instruction executes up to eight gates of configurable Boolean logic.

This information applies to the ControlLogix 5380P and 5580P controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | documented | Function Block Diagram |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 |  |
| FBD | unspecified | table-2 |  |
| ST | instruction | table-2 |  |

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

<a id="table-2"></a>

### Configuration Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: PBL.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PBL | P_BOOLEAN_LOGIC | tag | Data structure required for proper operation of instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PBL | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- Shared / unspecified: Public members are standard, visible tag members that are programmatically accessible. Private, hidden members are used in HMI faceplates and are not programmatically accessible. Private members are in separate tables after public members.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `374491.htm` — SHA-256 `40892e5870e6d6291a465b2f6aab61e2c2067a148f91057c1f2e870a68f560ef`
  - Instruction Set → PlantPAx instructions → Process Boolean Logic (PBL)
- `374668.htm` — SHA-256 `3ca28e8b10c8bfc2a80766ac11567badc0c3fa5b869a20f0715d89b570f4d846`
  - Instruction Set → PlantPAx instructions → Process Boolean Logic (PBL)
- `374669.htm` — SHA-256 `3ca28e8b10c8bfc2a80766ac11567badc0c3fa5b869a20f0715d89b570f4d846`
  - Instruction Set → PlantPAx instructions → Process Boolean Logic (PBL)
