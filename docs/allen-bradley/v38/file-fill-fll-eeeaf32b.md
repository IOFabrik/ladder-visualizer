# File Fill (FLL)

Logix Designer v38 · instruction

The FLL instruction fills a block of memory with the provided source value.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers. Controller differences are noted where applicable.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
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

Language: RLL; form: instruction; instruction: FLL.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Source | SINT INT DINT REAL | immediate tag | Element to copy |
| Destination | SINT INT DINT REAL structure | tag | Initial element to be overwritten by the Source. |
| Length | DINT INT SINT | immediate tag | Number of destination elements to fill. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | unknown | unknown | unknown | not stated | — | — |
| Destination | output | write | derived | not stated | — | — |
| Length | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Except when specified, structure operands are shared by multiple instructions.
- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversions.
- RLL / instruction: The number of bytes filled is the smaller of:
- RLL / instruction: Requested amount = Length x (number of bytes in a destination element)
- RLL / instruction: The number of bytes in the destination tag
- RLL / instruction: For best results, the Source and Destination should be the same type. Use FLL to fill a structure with a constant, such as 0s.
- RLL / instruction: If initializing a structure, be sure to have one instance containing the initial values, and use COP to replicate it. FLL can be used, for example, zero out the entire structure.
- RLL / instruction: Conversion from larger integers to smaller integers will result in truncation (the high bits are discarded). Once the source is converted, it is written to the destination N times, where N = byte count. Sign extension results when converting from smaller integers to larger integers. REAL numbers will be rounded when converted to integers.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/arrayfilemisc/file-fill-fll.html` — SHA-256 `37e13a974e8a7c13319b74140bf1f8c58844dd916ffb0fb780e39949c5539618`
  - Instruction Set → arrayfilemisc → File Fill (FLL)
