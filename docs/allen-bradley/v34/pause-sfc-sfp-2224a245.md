# Pause SFC (SFP)

Logix Designer v34 · instruction

The SFP instruction pauses an SFC routine.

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
SFP(SFCRoutineName,TargetState);
```

| SFP argument | Position | Matching source fields |
| --- | --- | --- |
| SFCRoutineName | 1 | table-1 row 1; table-2 row 1 |
| TargetState | 2 | table-1 row 2; table-2 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: SFP.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| SFCRoutineName | ROUTINE | name | SFC routine to pause |
| TargetState | DINT | immediate | Select one: Executing (or enter 0) Paused (or enter 1) |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SFCRoutineName | unknown | unknown | unknown | not stated | — | — |
| TargetState | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Structured Text — operands (table-2)

Language: ST; form: instruction; instruction: SFP.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| SFCRoutineName | ROUTINE | name | SFC routine to pause |
| TargetState | DINT | immediate | Select one: Executing (or enter 0) Paused (or enter 1) |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SFCRoutineName | unknown | unknown | unknown | not stated | — | — |
| TargetState | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14695.htm` — SHA-256 `159a4a2ece41ac24a6ebcd23141a4687a5bd952bb03c78ccffbee26f6d00fd50`
  - Instruction Set → Program Control Instructions → Pause SFC (SFP)
- `19485.htm` — SHA-256 `c72759a757f936070f123679131fdcf94e2865ac2423fcec446d2aef3a631133`
  - Instruction Set → Program Control Instructions → Pause SFC (SFP)
