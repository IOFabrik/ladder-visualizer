# Sequencer Load (SQL)

Logix Designer v34 · instruction

The SQL instruction loads the source operand value into the sequencer array.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 | table-2 |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: SQL.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Array | DINT | array tag | Sequencer array specify the first element of the sequencer array do not use CONTROL.POS in the subscript |
| Source | SINT INT DINT | tag immediate | Data to load into the sequencer array at a location specified by .POS. |
| Control | CONTROL | tag | control structure for the operation The same control tag should be used in the SQI and SQO instructions |
| Length | DINT | immediate | This represents the CONTROL structure .LEN. |
| Position | DINT | immediate | This represents the CONTROL structure .POS. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Array | unknown | unknown | unknown | not stated | — | — |
| Source | unknown | unknown | unknown | not stated | — | — |
| Control | unknown | unknown | unknown | not stated | — | — |
| Length | unknown | unknown | unknown | not stated | — | — |
| Position | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### CONTROL Structure — members (table-2)

Language: shared or unspecified; form: unspecified; instruction: SQL; structure: CONTROL.

| Mnemonic | Data Type | Description |
| --- | --- | --- |
| .EN (Enable) | BOOL | The enable bit indicates the SQL instruction is enabled. |
| .DN (Done) | BOOL | The done bit is set when all the specified elements have been loaded into Array. |
| .ER (Error) | BOOL | The error bit is set when .LEN &lt; or = to 0, .POS &lt; 0, or .POS &gt; .LEN. |
| .LEN (Length) | DINT | The length specifies the number of sequencer steps in the sequencer array. |
| .POS (Position) | DINT | The position identifies where in the Array the Source value will be stored. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN (Enable) | unknown | unknown | unknown | not stated | — | — |
| .DN (Done) | unknown | unknown | unknown | not stated | — | — |
| .ER (Error) | unknown | unknown | unknown | not stated | — | — |
| .LEN (Length) | unknown | unknown | unknown | not stated | — | — |
| .POS (Position) | input | read | derived | not stated | — | — |

## Interface notes

- Shared / unspecified: The data conversion rules for mixed data types within an instruction. See Data Conversion.

## Related reference topics

- [Sequencer Output (SQO)](sequencer-output-sqo-3b872335.md)
- [Sequencer Input (SQI)](sequencer-input-sqi-616b3849.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14706.htm` — SHA-256 `0418969237c30ee3e73c381c555147ec057ab95b725cf180c361b5d0266e0542`
  - Instruction Set → Sequencer Instructions → Sequencer Load (SQL)
