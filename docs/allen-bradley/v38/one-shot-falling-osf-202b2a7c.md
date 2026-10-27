# One Shot Falling (OSF)

Logix Designer v38 · instruction

The One Shot Falling (OSF) instruction sets the output bit for one scan when rung-condition-in transitions from true to false.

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

Language: RLL; form: instruction; instruction: OSF.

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

- `help/clinset/bit/One-shot-falling--osf-1.html` — SHA-256 `d4aef1d2d248a10e470b664e6eee8c46275764d9bd92c6c55fae3abdf21ec3be`
  - Instruction Set → bit → One Shot Falling (OSF)
