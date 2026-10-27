# Data Transition (DTR)

Logix Designer v38 · instruction

TheDTRinstruction passes the Source value through a Mask and compares the result with the Reference value.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: DTR.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Source | DINT | immediate tag | array to compare to the reference |
| Mask | DINT | immediate tag | which bits to block or pass |
| Reference | DINT | tag | array to compare to the source |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | unknown | unknown | unknown | not stated | — | — |
| Mask | unknown | unknown | unknown | not stated | — | — |
| Reference | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- RLL / instruction: When you enter a mask, the programming software defaults to decimal values. If you want to enter a mask using another format, precede the value with the correct prefix.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/special/Data-transition--dtr-.html` — SHA-256 `9be7b6b145c50d0e44dda40596086ce180639638d3e16e0ff2f98e14f5d34aae`
  - Instruction Set → special → Data Transition (DTR)
