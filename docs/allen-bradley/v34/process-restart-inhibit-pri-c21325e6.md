# Process Restart Inhibit (PRI)

Logix Designer v34 · instruction

Use the Process Restart Inhibit instruction for Large Motor (PRI) instruction to prevent large motors from starting repeatedly.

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
PRI (PRI tag);
```

| PRI argument | Position | Matching source fields |
| --- | --- | --- |
| PRI tag | 1 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Configuration Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: PRI.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PlantPAx Control | P_RESTART_INHIBIT | tag | PRI structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PlantPAx Control | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Public members are standard (visible) Tag members that are programmatically accessible. Private (hidden) members are used in HMI faceplates and are not programmatically accessible. Private members are listed in separate tables after public members.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `368125.htm` — SHA-256 `f9b2702c6b004d37cc43d9a30d7e0c5586276e315dfa54a295e5109531abc0d5`
  - Instruction Set → PlantPAx instructions → Process Restart Inhibit (PRI)
- `372187.htm` — SHA-256 `fb8a0a93ea1a7f29dde3adad0bb4be1bcd5f4f55027223800a38bb5020fa4eca`
  - Instruction Set → PlantPAx instructions → Process Restart Inhibit (PRI)
- `372188.htm` — SHA-256 `fb8a0a93ea1a7f29dde3adad0bb4be1bcd5f4f55027223800a38bb5020fa4eca`
  - Instruction Set → PlantPAx instructions → Process Restart Inhibit (PRI)
