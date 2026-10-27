# Is Infinity (IsINF)

Logix Designer v34 · instruction

When enabled, the Is Infinity (IsINF) instruction tests whether the Source is infinity.

This information applies to the Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block Diagram; This instruction is not available in Function Block Diagram. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: IsINF.

| Operand | CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers Data Type | Format | Description |
| --- | --- | --- | --- |
| Source | REAL LREAL | tag | Value to test against Infinity. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | input | read | derived | not stated | — | — |

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `377439.htm` — SHA-256 `a5f94452821fd53007f5bab766da050085b9a551079befb9a2f3b82c1ea39881`
  - Instruction Set → Compare Instructions → Is Infinity (IsINF)
