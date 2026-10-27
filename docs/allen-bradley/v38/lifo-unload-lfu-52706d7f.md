# LIFO Unload (LFU)

Logix Designer v38 · instruction

The LFU instruction unloads the value at .POS of the LIFO and stores 0 in that location.


## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 | table-3 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: LFU.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| LIFO | SINT INT DINT REAL String type structure | array tag | LIFO to modify Specify the first element of the LIFO Not use CONTROL.POS in the subscript |
| Destination | SINT INT DINT REAL String type structure | tag | Value unloaded from the LIFO. |
| Control | CONTROL | tag | Control structure for the operation Typically use the same CONTROL as the associated LFL. |
| Length | DINT | immediate | Maximum number of elements the LIFO can hold at one time |
| Position | DINT | immediate | Next location in the LIFO where the instruction unloads data Initial value is typically 0 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| LIFO | unknown | unknown | unknown | not stated | — | — |
| Destination | unknown | unknown | unknown | not stated | — | — |
| Control | unknown | unknown | unknown | not stated | — | — |
| Length | unknown | unknown | unknown | not stated | — | — |
| Position | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### CONTROL Structure — members (table-3)

Language: RLL; form: instruction; instruction: LFU; structure: CONTROL.

| Mnemonic | Data Type | Description |
| --- | --- | --- |
| .EU | BOOL | The enable bit indicates the LFU instruction is enabled. |
| .DN | BOOL | The done bit is set to indicate that the LIFO is full (.POS = .LEN). |
| .EM | BOOL | The empty bit indicates the LIFO is empty. If .LEN &lt; or = to 0 or .POS &lt; 0, both the .EM bit and .DN bit are set. |
| .LEN | DINT | The length specifies the maximum number of elements the LIFO can hold at one time. |
| .POS | DINT | The position identifies the end of the data that has been loaded into the LIFO. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EU | unknown | unknown | unknown | not stated | — | — |
| .DN | unknown | unknown | unknown | not stated | — | — |
| .EM | unknown | unknown | unknown | not stated | — | — |
| .LEN | unknown | unknown | unknown | not stated | — | — |
| .POS | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/arrayfileshift/Lifo-unload--lfu-.html` — SHA-256 `c1d3925abbf72c442b039b4e962792be0af791e4de7151f27ef9a4f2f1a4cf9c`
  - Instruction Set → arrayfileshift → LIFO Unload (LFU)
