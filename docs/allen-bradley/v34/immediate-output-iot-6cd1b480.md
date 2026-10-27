# Immediate Output (IOT)

Logix Designer v34 · instruction

The IOT instruction immediately updates the specified output data (output tag of an I/O module or produced tag).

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
| ST | instruction |  |  |

## Source syntax

**ST**

```text
IOT (output_tag)
```

| IOT argument | Position | Matching source fields |
| --- | --- | --- |
| output_tag | 1 | No documented matching type/role |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: IOT.

| Operand | TYPE | FORMAT | DESCRIPTION |
| --- | --- | --- | --- |
| Update Tag |  | Tag | Tag that contains data you want to copy to the attribute tag that you want to update; either: Output tag of an I/O module or Produced tag |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Update Tag | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: The operands are the same as those for the ladder diagram IOT instruction.
- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Source uncertainties and extraction notices

- **missing-source-type** (table-1, Update Tag): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14661.htm` — SHA-256 `4927de9187a8ef5c2968e3a28254a6e1be8ac74d6c1e99f44528bdc5d2d5b02c`
  - Instruction Set → Input/Output Instructions → Immediate Output (IOT)
- `19331.htm` — SHA-256 `2816d1fcd8897a12e98b8e3a3829b1e19a9198908eaa46a27b86f571d638d90f`
  - Instruction Set → Input/Output Instructions → Immediate Output (IOT)
