# Process Restart Inhibit (PRI)

Logix Designer v38 · instruction

Use the Process Restart Inhibit (PRI) instruction for Large Motor (PRI) instruction to prevent large motors from starting repeatedly.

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
PRI (PRI tag);
```

| PRI argument | Position | Matching source fields |
| --- | --- | --- |
| PRI tag | 1 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Configuration Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: PRI.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| PlantPAx Control | P_RESTART_INHIBIT | tag | PRI structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| PlantPAx Control | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Public members are standard (visible) Tag members that are programmatically accessible. Private (hidden) members are used in HMI faceplates and are not programmatically accessible. Private members are listed in separate tables after public members.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/plantpax/pri.html` — SHA-256 `bbf83b6ef1a410d58d6483864c0d4b0e817195c22e3ac5cde4fcabf0eb6e6f53`
  - Instruction Set → plantpax → Process Restart Inhibit (PRI)
