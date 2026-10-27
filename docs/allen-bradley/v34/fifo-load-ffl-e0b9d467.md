# FIFO Load (FFL)

Logix Designer v34 · instruction

The FFL instruction copies the Source value to the FIFO.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers. Controller differences are noted where applicable.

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

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: FFL.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Source | SINT INT DINT REAL String type structure | immediate tag | Data to be stored in the FIFO |
| FIFO | SINT INT DINT REAL String type structure | array tag | FIFO to modify Specify the first element of the FIFO |
| Control | CONTROL | tag | Control structure for the operation Typically use the same CONTROL as the associated FFU |
| Length | DINT | immediate | Maximum number of elements the FIFO can hold at one time |
| Position | DINT | immediate | Next location in the FIFO where the instruction loads data initial value is typically 0 |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | unknown | unknown | unknown | not stated | — | — |
| FIFO | unknown | unknown | unknown | not stated | — | — |
| Control | unknown | unknown | unknown | not stated | — | — |
| Length | unknown | unknown | unknown | not stated | — | — |
| Position | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### CONTROL Structure — members (table-2)

Language: RLL; form: instruction; instruction: FFL; structure: CONTROL.

| Mnemonic | Data Type | Description |
| --- | --- | --- |
| .EN | BOOL | The enable bit indicates the FFL instruction is enabled. |
| .DN | BOOL | The done bit is set to indicate that the FIFO is full. The .DN bit inhibits loading the FIFO until .POS &lt; .LEN. |
| .EM | BOOL | The empty bit indicates the FIFO is empty. If .LEN is &lt; or = to 0 or .POS &lt; 0, the .EM bit and .DN bits are set. |
| .LEN | DINT | The length word specifies the maximum number of elements in the FIFO. |
| .POS | DINT | The position word identifies the location in the FIFO where the instruction loads the next value. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| .EN | unknown | unknown | unknown | not stated | — | — |
| .DN | unknown | unknown | unknown | not stated | — | — |
| .EM | unknown | unknown | unknown | not stated | — | — |
| .LEN | unknown | unknown | unknown | not stated | — | — |
| .POS | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Conversion only occurs if the type of the source operand does not match the type of the FIFO.

## Related reference topics

- [FIFO Unload (FFU)](fifo-unload-ffu-04f54073.md)
- [LIFO Load (LFL)](lifo-load-lfl-75405cc7.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14529.htm` — SHA-256 `7de4e1d37f650a269592a270660aa94c618060bd4c39ae9372461ba2d27db103`
  - Instruction Set → Array (File)/Shift Instructions → FIFO Load (FFL)
