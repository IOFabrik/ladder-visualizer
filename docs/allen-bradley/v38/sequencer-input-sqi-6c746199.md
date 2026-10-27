# Sequencer Input (SQI)

Logix Designer v38 · instruction

The SQI instruction detects when a step is complete in a sequence pair of SQO/SQI instructions.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 | table-2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: SQI.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Array | DINT | array tag | Sequencer array Specify the first element of the sequencer array do not use CONTROL.POS in the subscript |
| Mask | SINT INT DINT | tag immediate | This operand is used to determine which bits to block (0) or pass (1) when applied to the Source and the Array element referenced by .POS. INT and SINT types are zero extended to the size of a DINT type. |
| Source | SINT INT DINT | tag immediate | The input data used to compare with an array element referenced by .POS.. |
| Control | CONTROL | tag | Control structure for the operation The same control tag should be used in the SQO and SQL instructions |
| Length | DINT | immediate | This represents the CONTROL structure .LEN. |
| Position | DINT | immediate | This represents the CONTROL structure .POS. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Array | unknown | unknown | unknown | not stated | — | — |
| Mask | unknown | unknown | unknown | not stated | — | — |
| Source | input | read | derived | not stated | — | — |
| Control | unknown | unknown | unknown | not stated | — | — |
| Length | unknown | unknown | unknown | not stated | — | — |
| Position | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### CONTROL Structure — members (table-2)

Language: shared or unspecified; form: unspecified; instruction: SQI; structure: CONTROL.

| Mnemonic | Data Type | Description |
| --- | --- | --- |
| .ER (Error) | BOOL | The instruction encountered an error. |
| .LEN (Length) | DINT | The length specifies the number of sequencer steps in the sequencer array |
| .POS (Position) | DINT | The position identifies the Array element that the instruction is currently comparing with the Source. The initial value is typically 0 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .ER (Error) | unknown | unknown | unknown | not stated | — | — |
| .LEN (Length) | unknown | unknown | unknown | not stated | — | — |
| .POS (Position) | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: The data conversion rules for mixed data types within an instruction. See Data Conversion.
- Shared / unspecified: When the SQI instruction determines a step is complete, the ADD instruction increments the sequencer array. The GRT determines whether another value is available to check in the sequencer array. The MOV instruction resets the position value after completely stepping through the sequencer array one time.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/sequencer/Sequencer-input--sqi-.html` — SHA-256 `b4a04c5817da50a5cb895d81d7bad6929b79a1ec525bedb8269e58e2ccbf9d27`
  - Instruction Set → sequencer → Sequencer Input (SQI)
