# Sequencer Output (SQO)

Logix Designer v34 · instruction

The SQO instruction sets output conditions for the next step of a sequence pair of SQO/SQI instructions.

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

Language: shared or unspecified; form: unspecified; instruction: SQO.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Array | DINT | array tag | sequencer array specify the first element of the sequencer array do not use CONTROL.POS in the subscript |
| Mask | SINT INT DINT | tag immediate | Used to determine which bits to block (0) or pass (1) and applied during the output masking operation. |
| Destination | DINT | tag | Output data from the sequencer array. This value is used in the output masking operation. |
| Control | CONTROL | tag | control structure for the operation The same control tag should be used in the SQI and SQL instructions |
| Length | DINT | immediate | Number of elements in the Array (sequencer table) to the output |
| Position | DINT | immediate | Current position in the array Initial value is typically 0. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Array | unknown | unknown | unknown | not stated | — | — |
| Mask | unknown | unknown | unknown | not stated | — | — |
| Destination | unknown | unknown | unknown | not stated | — | — |
| Control | unknown | unknown | unknown | not stated | — | — |
| Length | unknown | unknown | unknown | not stated | — | — |
| Position | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### CONTROL Structure — members (table-2)

Language: shared or unspecified; form: unspecified; instruction: SQO; structure: CONTROL.

| Mnemonic | Data Type | Description |
| --- | --- | --- |
| .EN (Enable) | BOOL | The enable bit indicates the SQO instruction is enabled. |
| .DN (Done) | BOOL | The done bit is set when .POS = .LEN |
| .ER (Error) | BOOL | Indicates the instruction encountered an error. |
| .LEN (Length) | DINT | The length specifies the number of sequencer steps in the sequencer array. |
| .POS (Position) | DINT | The position identifies the Array element that the instruction is currently using in the output masking operation. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN (Enable) | unknown | unknown | unknown | not stated | — | — |
| .DN (Done) | unknown | unknown | unknown | not stated | — | — |
| .ER (Error) | unknown | unknown | unknown | not stated | — | — |
| .LEN (Length) | unknown | unknown | unknown | not stated | — | — |
| .POS (Position) | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: The data conversion rules for mixed data types within an instruction. See Data Conversion.

## Related reference topics

- [Sequencer Input (SQI)](sequencer-input-sqi-616b3849.md)
- [Sequencer Load (SQL)](sequencer-load-sql-227a00e8.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14704.htm` — SHA-256 `c3233bd55969aa65467cd84c713614121834bc2dbdf07b73b4779a59654d1305`
  - Instruction Set → Sequencer Instructions → Sequencer Output (SQO)
