# FIFO Unload (FFU)

Logix Designer v38 · instruction

The FFU instruction unloads the value from position 0 (first position) of the FIFO and stores that value in the Destination.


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

Language: RLL; form: instruction; instruction: FFU.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| FIFO | SINT INT DINT REAL String type structure | array tag | FIFO to modify Specify the first element of the FIFO Do Not use CONTROL.POS in the subscript |
| Destination | SINT INT DINT REAL String type structure | tag | Value unloaded from the FIFO. |
| Control | CONTROL | tag | Control structure for the operation typically use the same CONTROL as the associated FFL |
| Length | DINT | immediate | Maximum number of elements the FIFO can hold at one time |
| Position | DINT | immediate | Next location in the FIFO where the instruction loads data initial value is typically 0 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| FIFO | unknown | unknown | unknown | not stated | — | — |
| Destination | unknown | unknown | unknown | not stated | — | — |
| Control | unknown | unknown | unknown | not stated | — | — |
| Length | unknown | unknown | unknown | not stated | — | — |
| Position | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### CONTROL Structure — members (table-3)

Language: RLL; form: instruction; instruction: FFU; structure: CONTROL.

| Mnemonic | Data Type | Description |
| --- | --- | --- |
| .EU | BOOL | The enable unload bit indicates the FFU instruction is enabled. The .EU bit is set to prevent a false unload when the prescan begins. |
| .DN | BOOL | The done bit is set to indicate that the FIFO is full (.POS = .LEN). |
| .EM | BOOL | The empty bit indicates the FIFO is empty. If .LEN is , or = to 0 or .POS &lt; 0, the .EM bit and .DN bits are set. |
| .LEN | DINT | The length specifies the maximum number of elements in the FIFO. |
| .POS | DINT | The position identifies the end of the data that has been loaded into the FIFO. |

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

- `help/clinset/arrayfileshift/Fifo-unload--ffu-.html` — SHA-256 `9925e9e50af16dc5b3af788441a33777b2e220a988c1412e7d76c7155464bb48`
  - Instruction Set → arrayfileshift → FIFO Unload (FFU)
