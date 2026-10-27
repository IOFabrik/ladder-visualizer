# Swap Byte (SWPB)

Logix Designer v38 · instruction

The SWPB instruction rearranges the order of the bytes of the Source.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram; Ladder Diagram and Structured Text |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text; Ladder Diagram and Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified |  |  |
| ST | instruction | table-1 |  |

## Source syntax

**ST**

```text
SWPB(Source, Order Mode, Dest);
```

| SWPB argument | Position | Matching source fields |
| --- | --- | --- |
| Source | 1 | table-1 row 1 |
| Order Mode | 2 | table-1 row 2 |
| Dest | 3 | table-1 row 3 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram and Structured Text — operands (table-1)

Language: shared or unspecified; form: instruction; instruction: SWPB.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Source | INT DINT | tag | Tag that contains the bytes to rearrange. |
| Order Mode |  | list item | This operand specifies how to reorder. Refer Order Mode table. |
| Dest | INT DINT | tag | Tag to store the bytes in a new order. Refer Dest table. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | unknown | unknown | unknown | not stated | — | — |
| Order Mode | unknown | unknown | unknown | not stated | — | — |
| Dest | output | write | derived | not stated | — | — |

## Interface notes

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Except when specified, structure operands are shared by multiple instructions.
- Shared / unspecified: There are data conversion rules for mixing numeric data types within an instruction. See Data Conversion.
- Shared / instruction: If selecting the HIGH/LOW order mode, enter it as HIGHLOW (without the slash). See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Source uncertainties and extraction notices

- **missing-source-type** (table-1, Order Mode): The source has no separate data-type value for this field; consult its description and format.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/move-logical/swap-byte--swpb-.html` — SHA-256 `f707971a4f924836c33dd9d9aa534924059af4d91ab6fdba3a2e4cfb07d283d4`
  - Instruction Set → move-logical → Swap Byte (SWPB)
