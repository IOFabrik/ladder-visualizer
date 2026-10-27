# One Shot Rising (OSR)

Logix Designer v38 · instruction

The One Shot Rising (OSR) instruction sets the output bit for one scan when rung-condition-in transitions from false to true.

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

Language: RLL; form: instruction; instruction: OSR.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Storage Bit | BOOL | tag | Stores the rung-condition-in from when the instruction was last executed. There are various operand addressing modes possible for the storage bit, see Bit Addressing for examples. |
| Output Bit | BOOL | tag | Bit to be modified. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Storage Bit | unknown | unknown | unknown | not stated | — | — |
| Output Bit | unknown | unknown | unknown | not stated | — | — |

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/bit/One-shot-rising--osr-1.html` — SHA-256 `04492414b8d20da1fa6190ad1ea64900ef025e69d9948a9ebd3f4fa3cf649c97`
  - Instruction Set → bit → One Shot Rising (OSR)
