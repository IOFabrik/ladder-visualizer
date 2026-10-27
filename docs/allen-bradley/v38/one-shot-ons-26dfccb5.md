# One Shot (ONS)

Logix Designer v38 · instruction

The One Shot (ONS) instruction makes the remainder of the rung true each time rung-condition-in transitions from false to true.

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

Language: RLL; form: instruction; instruction: ONS.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Storage bit | BOOL | tag | Internal storage bit. Retains the rung-condition-in from the last time the instruction was executed. There are various operand addressing modes possible for the storage bit, see Bit Addressing for examples. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Storage bit | unknown | unknown | unknown | not stated | — | — |

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/bit/One-shot--ons-1.html` — SHA-256 `9f5f02267eeb60541aeb490e46928844e39879c5e0f9ad4afaa5954393ef59a3`
  - Instruction Set → bit → One Shot (ONS)
